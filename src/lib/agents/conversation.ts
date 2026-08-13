import { type CanvasPatch, type NodePayload } from '@/lib/canvas-protocol';

export interface ChatMessage {
  role: 'user' | 'agent';
  content: string;
}

export interface ConversationContext {
  board_id: string;
  topic: string;
  history: ChatMessage[];
  existing_nodes: string[];
  file_context?: string;
  user_message: string;
  selected_node?: { id: string; title: string; type: string }; // 当前选中节点
}

/**
 * 对话式 Agent — 处理多轮对话请求
 * 读取画布上下文 + 对话历史，生成新的 CanvasPatch
 */
export async function conversationAgent(ctx: ConversationContext): Promise<{
  patch: CanvasPatch;
  agentReply: string;
}> {
  try {
    return await llmConversationAgent(ctx);
  } catch (err) {
    console.error('[conversationAgent] LLM error:', err);
    return {
      patch: { type: 'canvas.patch', agent_status: 'failed', actions: [] },
      agentReply: `生成失败：${err instanceof Error ? err.message : '未知错误'}。请重试。`,
    };
  }
}

async function llmConversationAgent(ctx: ConversationContext): Promise<{
  patch: CanvasPatch;
  agentReply: string;
}> {
  const systemPrompt = buildConversationSystemPrompt(ctx);
  const userTurn = buildUserTurn(ctx);

  const messages: Array<{ role: string; content: string }> = [
    { role: 'system', content: systemPrompt },
    // 注入历史对话（最近 6 条）
    ...ctx.history.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
    })),
    { role: 'user', content: userTurn },
  ];

  const raw = await callSiliconFlow(messages, 5000);
  return parseConversationResponse(raw, ctx.board_id, ctx.selected_node?.id);
}

function buildConversationSystemPrompt(ctx: ConversationContext): string {
  const existingList = ctx.existing_nodes.length > 0
    ? `画布上已有节点（请勿重复生成相同内容）：\n${ctx.existing_nodes.map((t, i) => `${i + 1}. ${t}`).join('\n')}`
    : '画布当前为空。';

  return `你是一个学习画布 AI Agent，帮助用户在无限画布上构建知识图谱。
你在和用户进行多轮对话，每一轮你需要：
1. 理解用户的意图（深入某个方向/追问某个概念/分析上传文件/补充内容）
2. 在画布上生成相应的新节点
3. 给用户一个简短的文字回复说明你做了什么

===当前学习主题===
${ctx.topic}

===画布当前状态===
${existingList}

===你的输出格式===
你必须输出严格的 JSON，格式如下（不含任何 markdown 代码块）：
{
  "reply": "给用户的自然语言回复（1-2句话，说明你生成了什么、为什么）",
  "patch": {
    "type": "canvas.patch",
    "agent_status": "done",
    "triggered_by": "触发此次生成的节点ID（如有）或null",
    "actions": [
      // 一个或多个 create_node / connect 操作
    ]
  }
}

===节点类型说明===
- concept: 核心概念（通常已有，不要重复创建）
- module: 学习模块（新方向/子话题）
- explanation: 详细解释（针对某个 module 的深入讲解）
- visual: Mermaid 图表（流程图/时序图/类图）
- quiz: 练习题（3道题，包含答案）
- resource: 参考资料列表

===位置规则===
- 新 module 节点：在现有节点群外围，距中心 500-800px
- explanation/quiz/visual 节点：紧靠父节点，偏移 400-450px
- 如果用户没有指定目标节点，根据上下文判断位置
- position.x 和 position.y 用数字，不要用字符串

===质量要求===
- 所有内容使用中文
- 不重复画布上已有的节点内容
- explanation 节点要有 examples 和 misconceptions
- quiz 节点 exercises 数组要有3道题，type 只能是 conceptual/application/debugging
- visual 节点的 mermaid 语法必须合法，节点 ID 只用字母数字下划线，文字用方括号`;
}

function buildUserTurn(ctx: ConversationContext): string {
  let turn = ctx.user_message;

  // 注入选中节点信息
  if (ctx.selected_node) {
    turn = `[当前画布中已选中节点: "${ctx.selected_node.title}"（类型: ${ctx.selected_node.type}，ID: ${ctx.selected_node.id}）]\n\n${turn}`;
  }

  if (ctx.file_context) {
    turn += `\n\n===上传文件内容===\n${ctx.file_context}`;
  }

  return turn;
}

function parseConversationResponse(
  raw: string,
  boardId: string,
  selectedNodeId?: string
): { patch: CanvasPatch; agentReply: string } {
  try {
    const cleaned = raw.replace(/```json\n?|```\n?/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No JSON found');

    const parsed = JSON.parse(match[0]);
    const patch = parsed.patch as CanvasPatch;
    const reply = (parsed.reply as string) ?? 'Agent 已完成生成。';

    if (!patch || patch.type !== 'canvas.patch') {
      throw new Error('Invalid patch');
    }

    // 如果用户选中了节点，把 triggered_by 设为该节点，让前端 applyPatch 能定位子节点位置
    if (selectedNodeId && !patch.triggered_by) {
      patch.triggered_by = selectedNodeId;
    }

    return { patch, agentReply: reply };
  } catch (err) {
    console.error('[parseConversationResponse] Parse error:', err, '\nRaw:', raw.slice(0, 400));
    return {
      patch: { type: 'canvas.patch', agent_status: 'failed', actions: [] },
      agentReply: '内容生成完成，但结构化输出解析失败。请重试。',
    };
  }
}

// ============================
// 通用 LLM 调用
// ============================
async function callSiliconFlow(
  messages: Array<{ role: string; content: string }>,
  maxTokens = 4000
): Promise<string> {
  const apiKey = process.env.SILICONFLOW_API_KEY;
  const baseURL = process.env.SILICONFLOW_BASE_URL ?? 'https://api.siliconflow.cn/v1';
  if (!apiKey) throw new Error('Missing SILICONFLOW_API_KEY');

  const response = await fetch(`${baseURL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'Pro/deepseek-ai/DeepSeek-V3',
      messages,
      temperature: 0.7,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    throw new Error(`SiliconFlow API error: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? '{}';
}
