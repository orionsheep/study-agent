/**
 * ReAct Agent Engine
 * 架构：Plan → Tool Call → Observe → Reflect → Loop（最多 N 轮）
 *
 * 参考：
 *  - ReAct: Synergizing Reasoning and Acting (Yao et al.)
 *  - OpenAI Function Calling pattern
 *  - Claude Tool Use loop
 *
 * Agent 不是一次性 prompt，而是：
 *  1. 收到任务 → 思考需要用哪些工具
 *  2. 调用工具 → 得到结果
 *  3. 观察结果 → 决定下一步
 *  4. 循环直到任务完成或达到最大轮数
 */

import { type CanvasPatch } from '@/lib/canvas-protocol';

// ─────────────────────────────────────────────────────────
// 工具定义
// ─────────────────────────────────────────────────────────
interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, { type: string; description: string; required?: boolean }>;
}

const TOOLS: ToolDefinition[] = [
  {
    name: 'create_concept_node',
    description: '在画布上创建核心概念节点。当需要引入一个新的顶级主题或核心概念时使用。',
    parameters: {
      title: { type: 'string', description: '概念标题', required: true },
      summary: { type: 'string', description: '两句话概述', required: true },
      position_hint: { type: 'string', description: '位置提示：center/top/bottom/left/right' },
    },
  },
  {
    name: 'create_module_node',
    description: '在画布上创建学习模块节点。每个模块是一个可独立学习的知识单元。',
    parameters: {
      title: { type: 'string', description: '模块标题', required: true },
      key_points: { type: 'string', description: '3-5个关键点，用|||分隔', required: true },
      difficulty: { type: 'string', description: 'beginner|intermediate|advanced', required: true },
      parent_id: { type: 'string', description: '父节点ID（概念节点ID）', required: true },
    },
  },
  {
    name: 'create_explanation_node',
    description: '为某个模块创建详细解释节点，包含原理、示例、常见误区。',
    parameters: {
      parent_id: { type: 'string', description: '父模块节点ID', required: true },
      parent_title: { type: 'string', description: '父模块标题', required: true },
      explanation: { type: 'string', description: '详细解释文字（支持换行）', required: true },
      examples: { type: 'string', description: '2-3个具体示例，用|||分隔', required: true },
      misconceptions: { type: 'string', description: '常见误区，用|||分隔', required: true },
    },
  },
  {
    name: 'create_quiz_node',
    description: '为某个模块生成练习题节点，包含3道不同类型的题目。',
    parameters: {
      parent_id: { type: 'string', description: '父模块节点ID', required: true },
      parent_title: { type: 'string', description: '父模块标题', required: true },
      questions_json: { type: 'string', description: 'JSON数组，每项含question/type/answer/hint字段', required: true },
    },
  },
  {
    name: 'create_visual_node',
    description: '为某个模块生成Mermaid图表节点，可视化展示结构或流程。',
    parameters: {
      parent_id: { type: 'string', description: '父模块节点ID', required: true },
      parent_title: { type: 'string', description: '父模块标题', required: true },
      mermaid_code: { type: 'string', description: '合法的Mermaid语法代码', required: true },
      diagram_type: { type: 'string', description: 'flowchart|sequenceDiagram|classDiagram|mindmap' },
    },
  },
  {
    name: 'create_connection',
    description: '在两个节点之间建立连接关系。',
    parameters: {
      from_id: { type: 'string', description: '源节点ID', required: true },
      to_id: { type: 'string', description: '目标节点ID', required: true },
      label: { type: 'string', description: '连线标签（可选）' },
    },
  },
  {
    name: 'search_existing_nodes',
    description: '查询画布上已有的节点，避免重复生成。返回节点ID和标题列表。',
    parameters: {
      query: { type: 'string', description: '搜索关键词' },
    },
  },
  {
    name: 'finish',
    description: '完成任务，输出最终的用户回复。当所有工作完成后调用。',
    parameters: {
      reply: { type: 'string', description: '给用户的自然语言回复（1-3句话）', required: true },
      summary: { type: 'string', description: '本次生成的节点摘要' },
    },
  },
];

// ─────────────────────────────────────────────────────────
// Agent 上下文
// ─────────────────────────────────────────────────────────
export interface ReActContext {
  topic: string;
  user_message: string;
  existing_nodes: Array<{ id: string; title: string; type: string }>;
  history: Array<{ role: 'user' | 'agent'; content: string }>;
  file_context?: string;
  selected_node?: { id: string; title: string; type: string };
}

export interface ReActResult {
  patch: CanvasPatch;
  reply: string;
  steps: Array<{ tool: string; args: Record<string, string>; result: string }>;
}

// ─────────────────────────────────────────────────────────
// ReAct 主循环
// ─────────────────────────────────────────────────────────
const MAX_ITERATIONS = 5; // 每轮最多 30s，5 轮 = 150s < chat 路由 maxDuration=120 预留空间

export async function runReActAgent(ctx: ReActContext): Promise<ReActResult> {
  const generatedNodes: CanvasPatch['actions'] = [];
  const agentSteps: ReActResult['steps'] = [];

  // 节点 ID 注册表（tool call → 真实 ID）
  const nodeRegistry: Record<string, string> = {};
  // 已有节点快速查找
  const existingSet = new Set(ctx.existing_nodes.map((n) => n.title.toLowerCase()));

  // 构建 system prompt
  const systemPrompt = buildSystemPrompt(ctx);

  // 对话历史（包含 tool call/result）
  const messages: Array<{ role: string; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...ctx.history.slice(-4).map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content,
    })),
    { role: 'user', content: buildUserTurn(ctx) },
  ];

  let finalReply = '';
  let iteration = 0;

  while (iteration < MAX_ITERATIONS) {
    iteration++;

    // 调用 LLM（带工具定义）
    const raw = await callLLMWithTools(messages, TOOLS);
    messages.push({ role: 'assistant', content: raw });

    // 解析工具调用
    const toolCall = parseToolCall(raw);

    if (!toolCall) {
      // 没有工具调用，把整个回复当作 finish
      finalReply = raw.trim();
      break;
    }

    // 执行工具，获得结果
    const toolResult = await executeTool(
      toolCall,
      generatedNodes,
      nodeRegistry,
      existingSet,
      ctx
    );

    agentSteps.push({ tool: toolCall.name, args: toolCall.args, result: toolResult.summary });

    // 把 tool result 注入消息历史
    messages.push({
      role: 'user',
      content: `[Tool Result: ${toolCall.name}]\n${toolResult.detail}`,
    });

    // 如果是 finish 工具，结束循环
    if (toolCall.name === 'finish') {
      finalReply = toolCall.args.reply ?? '完成';
      break;
    }
  }

  return {
    patch: {
      type: 'canvas.patch',
      agent_status: 'done',
      triggered_by: ctx.selected_node?.id,
      actions: generatedNodes,
    },
    reply: finalReply || '我已完成画布更新。',
    steps: agentSteps,
  };
}

// ─────────────────────────────────────────────────────────
// System Prompt
// ─────────────────────────────────────────────────────────
function buildSystemPrompt(ctx: ReActContext): string {
  const nodeList = ctx.existing_nodes.length > 0
    ? ctx.existing_nodes.map((n, i) => `  ${i + 1}. [${n.type}] "${n.title}" (id: ${n.id})`).join('\n')
    : '  （画布为空）';

  return `你是一个强大的学习画布 AI Agent，帮助用户在无限画布上构建知识图谱。
你有工具调用能力，必须通过工具来操作画布——不能直接输出节点内容。

===工作原则===
1. 先思考用户意图，再决定调用哪些工具
2. 每次只调用一个工具，等待结果后再决定下一步
3. 不重复创建已有节点（查看"当前画布状态"）
4. 内容必须实质性，不能空洞。解释要有深度，例子要具体
5. 所有内容使用中文
6. 任务完成后必须调用 finish 工具

===工具调用格式===
你的回复必须且只能包含一个工具调用，格式如下（不含其他文字）：
<tool_call>
{
  "tool": "工具名称",
  "args": {
    "参数名": "参数值"
  }
}
</tool_call>

===当前学习主题===
${ctx.topic}

===当前画布状态（已有节点）===
${nodeList}
${ctx.selected_node ? `\n===用户当前选中节点===\n  [${ctx.selected_node.type}] "${ctx.selected_node.title}" (id: ${ctx.selected_node.id})` : ''}`;
}

function buildUserTurn(ctx: ReActContext): string {
  let turn = ctx.user_message;
  if (ctx.selected_node) {
    turn = `[操作目标节点: "${ctx.selected_node.title}" (${ctx.selected_node.type}, id: ${ctx.selected_node.id})]\n\n${turn}`;
  }
  if (ctx.file_context) {
    turn += `\n\n===上传文件内容===\n${ctx.file_context.slice(0, 6000)}`;
  }
  return turn;
}

// ─────────────────────────────────────────────────────────
// 解析工具调用
// ─────────────────────────────────────────────────────────
interface ToolCall {
  name: string;
  args: Record<string, string>;
}

function parseToolCall(raw: string): ToolCall | null {
  const match = raw.match(/<tool_call>([\s\S]*?)<\/tool_call>/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1].trim());
    return { name: parsed.tool, args: parsed.args ?? {} };
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────
// 工具执行器
// ─────────────────────────────────────────────────────────
interface ToolResult { summary: string; detail: string }

let _nodeCounter = 0;
function genId(prefix: string): string {
  return `${prefix}-${Date.now()}-${++_nodeCounter}`;
}

// 根据位置提示或已有节点位置计算布局
function computePosition(
  hint: string | undefined,
  parentId: string | undefined,
  nodes: CanvasPatch['actions'],
  index: number
): { x: number; y: number } {
  if (hint === 'center') return { x: 0, y: 0 };

  // 找父节点位置
  const parentAction = nodes.find(
    (a) => a.op === 'create_node' && a.id === parentId
  );
  const px = parentAction?.op === 'create_node' ? parentAction.position.x : 0;
  const py = parentAction?.op === 'create_node' ? parentAction.position.y : 0;

  // 根据模块数量环形分布
  const moduleNodes = nodes.filter((a) => a.op === 'create_node' && a.node_type === 'module');
  const modCount = Math.max(moduleNodes.length, 1);
  const angle = (index / modCount) * 2 * Math.PI - Math.PI / 2;
  const radius = 400;

  if (hint === 'module' || !parentId || parentId === 'concept') {
    return {
      x: Math.round(Math.cos(angle) * radius),
      y: Math.round(Math.sin(angle) * radius),
    };
  }

  // 子节点：偏移父节点
  const dirMap: Record<string, { dx: number; dy: number }> = {
    explanation: { dx: 420, dy: index * 60 },
    quiz:        { dx: index * 60, dy: 350 },
    visual:      { dx: -420, dy: index * 60 },
  };
  const dir = dirMap[hint ?? 'explanation'] ?? { dx: 420, dy: index * 60 };
  return { x: px + dir.dx, y: py + dir.dy };
}

async function executeTool(
  call: ToolCall,
  nodes: CanvasPatch['actions'],
  registry: Record<string, string>,
  existingSet: Set<string>,
  ctx: ReActContext
): Promise<ToolResult> {
  const { name, args } = call;
  const moduleNodes = nodes.filter((a) => a.op === 'create_node' && a.node_type === 'module');

  switch (name) {
    case 'create_concept_node': {
      if (existingSet.has(args.title?.toLowerCase())) {
        return { summary: `节点已存在：${args.title}`, detail: `画布上已有"${args.title}"节点，跳过创建。` };
      }
      const id = genId('concept');
      registry['concept'] = id;
      const pos = computePosition(args.position_hint ?? 'center', undefined, nodes, 0);
      nodes.push({
        op: 'create_node', id, node_type: 'concept',
        title: args.title,
        position: pos,
        payload: { summary: args.summary },
      });
      existingSet.add(args.title.toLowerCase());
      return { summary: `创建概念节点: ${args.title}`, detail: `已创建概念节点"${args.title}"，ID: ${id}` };
    }

    case 'create_module_node': {
      if (existingSet.has(args.title?.toLowerCase())) {
        return { summary: `模块已存在：${args.title}`, detail: `"${args.title}"已在画布上，跳过。` };
      }
      const id = genId('module');
      registry[`module:${args.title}`] = id;
      const parentId = args.parent_id || registry['concept'] || 'concept';
      const pos = computePosition('module', parentId, nodes, moduleNodes.length);
      const keyPoints = (args.key_points ?? '').split('|||').map((s: string) => s.trim()).filter(Boolean);
      nodes.push({
        op: 'create_node', id, node_type: 'module',
        title: args.title,
        position: pos,
        payload: { key_points: keyPoints, difficulty: (args.difficulty ?? 'intermediate') as import('@/lib/canvas-protocol').Difficulty },
      });
      // 自动连线到父节点
      nodes.push({ op: 'connect', id: `edge-${parentId}-${id}`, from: parentId, to: id });
      existingSet.add(args.title.toLowerCase());
      return { summary: `创建模块: ${args.title}`, detail: `已创建模块节点"${args.title}"，ID: ${id}，父节点: ${parentId}` };
    }

    case 'create_explanation_node': {
      const id = genId('explanation');
      const parentId = args.parent_id || ctx.selected_node?.id || '';
      const pos = computePosition('explanation', parentId, nodes, 0);
      const examples = (args.examples ?? '').split('|||').map((s: string) => s.trim()).filter(Boolean);
      const misconceptions = (args.misconceptions ?? '').split('|||').map((s: string) => s.trim()).filter(Boolean);
      nodes.push({
        op: 'create_node', id, node_type: 'explanation',
        title: `解释：${args.parent_title}`,
        position: pos,
        payload: {
          explanation: args.explanation,
          examples,
          misconceptions,
          parent_id: parentId,
        },
      });
      nodes.push({ op: 'connect', id: `edge-${parentId}-${id}`, from: parentId, to: id, label: '解释' });
      return { summary: `创建解释节点: ${args.parent_title}`, detail: `已为"${args.parent_title}"创建解释节点，ID: ${id}` };
    }

    case 'create_quiz_node': {
      const id = genId('quiz');
      const parentId = args.parent_id || ctx.selected_node?.id || '';
      const pos = computePosition('quiz', parentId, nodes, 0);
      let exercises = [];
      try { exercises = JSON.parse(args.questions_json); } catch { exercises = []; }
      nodes.push({
        op: 'create_node', id, node_type: 'quiz',
        title: `练习：${args.parent_title}`,
        position: pos,
        payload: { exercises, parent_id: parentId },
      });
      nodes.push({ op: 'connect', id: `edge-${parentId}-${id}`, from: parentId, to: id, label: '练习' });
      return { summary: `创建练习节点: ${args.parent_title}`, detail: `已为"${args.parent_title}"创建练习节点，${exercises.length} 道题，ID: ${id}` };
    }

    case 'create_visual_node': {
      const id = genId('visual');
      const parentId = args.parent_id || ctx.selected_node?.id || '';
      const pos = computePosition('visual', parentId, nodes, 0);
      nodes.push({
        op: 'create_node', id, node_type: 'visual',
        title: `图示：${args.parent_title}`,
        position: pos,
        payload: {
          mermaid: args.mermaid_code,
          diagram_type: (args.diagram_type ?? 'flowchart') as import('@/lib/canvas-protocol').DiagramType,
          parent_id: parentId,
        },
      });
      nodes.push({ op: 'connect', id: `edge-${parentId}-${id}`, from: parentId, to: id, label: '图示' });
      return { summary: `创建图示节点: ${args.parent_title}`, detail: `已为"${args.parent_title}"创建图示节点，ID: ${id}` };
    }

    case 'create_connection': {
      const edgeId = `edge-${args.from_id}-${args.to_id}-${Date.now()}`;
      nodes.push({ op: 'connect', id: edgeId, from: args.from_id, to: args.to_id, label: args.label });
      return { summary: `连接 ${args.from_id} → ${args.to_id}`, detail: `已创建连线。` };
    }

    case 'search_existing_nodes': {
      const q = (args.query ?? '').toLowerCase();
      const matches = ctx.existing_nodes.filter(
        (n) => n.title.toLowerCase().includes(q) || n.type.includes(q)
      );
      const result = matches.length > 0
        ? matches.map((n) => `  - [${n.type}] "${n.title}" (id: ${n.id})`).join('\n')
        : '未找到匹配节点';
      return { summary: `搜索"${args.query}": ${matches.length} 个结果`, detail: result };
    }

    case 'finish':
      return { summary: args.reply ?? '完成', detail: args.reply ?? '任务完成。' };

    default:
      return { summary: `未知工具: ${name}`, detail: `工具"${name}"不存在。` };
  }
}

// ─────────────────────────────────────────────────────────
// LLM 调用（工具感知版，硅基流动）
// ─────────────────────────────────────────────────────────
async function callLLMWithTools(
  messages: Array<{ role: string; content: string }>,
  tools: ToolDefinition[]
): Promise<string> {
  const apiKey = process.env.SILICONFLOW_API_KEY;
  const baseURL = process.env.SILICONFLOW_BASE_URL ?? 'https://api.siliconflow.cn/v1';
  if (!apiKey) throw new Error('Missing SILICONFLOW_API_KEY');

  // 把工具定义作为 system 追加内容注入（硅基流动兼容 function calling 接口）
  const toolsDescription = tools.map((t) => {
    const params = Object.entries(t.parameters)
      .map(([k, v]) => `    ${k} (${v.type}${v.required ? ', 必填' : ''}): ${v.description}`)
      .join('\n');
    return `工具: ${t.name}\n描述: ${t.description}\n参数:\n${params}`;
  }).join('\n\n---\n\n');

  const systemWithTools = messages[0].content + `\n\n===可用工具列表===\n${toolsDescription}`;
  const augmented = [
    { role: 'system', content: systemWithTools },
    ...messages.slice(1),
  ];

  const res = await fetch(`${baseURL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'Pro/deepseek-ai/DeepSeek-V3',
      messages: augmented,
      temperature: 0.6,
      max_tokens: 1500,  // 每轮工具调用只需要一个 tool_call block，不需要大量 token
    }),
    signal: AbortSignal.timeout(30000), // 每轮 30s 超时
  });

  if (!res.ok) throw new Error(`SiliconFlow API error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}
