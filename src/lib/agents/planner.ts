/**
 * Planner Agent — 第一步
 * 职责：将学习主题拆解成 5-8 个模块骨架（只含标题和 key_points）
 * 不负责生成详细内容——由后续各 Explainer Agent 并发填充
 */
import { llmJSON } from './llm';
import { computeRadialLayout } from './layout';
import { type CanvasPatch, type NodePayload } from '@/lib/canvas-protocol';

export interface ModuleBlueprint {
  id:         string;
  title:      string;
  key_points: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface PlannerOutput {
  topic:      string;
  summary:    string;
  slug:       string;
  conceptId:  string;
  modules:    ModuleBlueprint[];
}

/**
 * 调用 Planner Agent，返回结构化的规划骨架
 */
export async function runPlanner(topic: string): Promise<PlannerOutput> {
  const slug      = slugify(topic);
  const conceptId = `concept-${slug}`;

  let result: PlannerOutput;
  try {
    result = await llmPlanner(topic, slug, conceptId);
  } catch (err) {
    console.error('[Planner] LLM failed, using mock:', err);
    result = mockPlanner(topic, slug, conceptId);
  }
  return result;
}

/**
 * 将 PlannerOutput 转换为初始 CanvasPatch（只含 concept + module 骨架节点）
 * 详细内容由 Explainer Agent 填充后通过 applyPatch 追加
 */
export function plannerOutputToPatch(output: PlannerOutput): CanvasPatch {
  const positions = computeRadialLayout(output.modules.length);
  const actions:  CanvasPatch['actions'] = [];

  // Concept 节点
  actions.push({
    op:        'create_node',
    id:        output.conceptId,
    node_type: 'concept',
    title:     output.topic,
    position:  { x: 0, y: 0 },
    payload:   { summary: output.summary, difficulty: 'beginner' } as NodePayload,
  });

  // Module 骨架节点
  output.modules.forEach((mod, i) => {
    actions.push({
      op:        'create_node',
      id:        mod.id,
      node_type: 'module',
      title:     mod.title,
      position:  positions[i] ?? { x: 450, y: 0 },
      payload: {
        key_points: mod.key_points,
        difficulty: mod.difficulty,
        summary:    `正在由 Explainer Agent 生成详细内容…`,
      } as NodePayload,
    });
    actions.push({
      op:   'connect',
      id:   `edge-${output.conceptId}-${mod.id}`,
      from: output.conceptId,
      to:   mod.id,
    });
  });

  return { type: 'canvas.patch', agent_status: 'done', actions };
}

// ── LLM 实现 ──────────────────────────────────────
async function llmPlanner(
  topic: string,
  slug: string,
  conceptId: string
): Promise<PlannerOutput> {
  interface RawPlan {
    summary: string;
    modules: Array<{ title: string; key_points: string[]; difficulty: string }>;
  }

  const plan = await llmJSON<RawPlan>([
    {
      role: 'system',
      content: `你是资深课程设计师，擅长将复杂主题拆解为清晰的学习模块。
输出严格 JSON，不含任何 markdown 或解释文字。`,
    },
    {
      role: 'user',
      content: `请将学习主题「${topic}」拆解为 5-7 个学习模块。

输出 JSON 格式：
{
  "summary": "2句话概述这个主题的核心价值",
  "modules": [
    {
      "title": "模块名称（简短，5字以内）",
      "key_points": ["关键点1", "关键点2", "关键点3"],
      "difficulty": "beginner|intermediate|advanced"
    }
  ]
}

要求：
- 模块之间要有逻辑递进关系（从基础到深入）
- 每个模块有 3 个 key_points
- 难度要有梯度`,
    },
  ], { maxTokens: 1000, timeoutMs: 30_000 });

  const modules: ModuleBlueprint[] = (plan.modules ?? []).map((m, i) => ({
    id:         `module-${slug}-${i + 1}`,
    title:      m.title,
    key_points: m.key_points ?? [],
    difficulty: (['beginner', 'intermediate', 'advanced'].includes(m.difficulty)
      ? m.difficulty
      : 'beginner') as ModuleBlueprint['difficulty'],
  }));

  return { topic, summary: plan.summary ?? '', slug, conceptId, modules };
}

// ── Mock ─────────────────────────────────────────
function mockPlanner(topic: string, slug: string, conceptId: string): PlannerOutput {
  return {
    topic, slug, conceptId,
    summary: `${topic} 是一个核心学习主题，掌握它对理解相关领域至关重要。`,
    modules: [
      { id: `module-${slug}-1`, title: '基础原理',  key_points: ['核心概念', '历史背景', '适用场景'], difficulty: 'beginner' },
      { id: `module-${slug}-2`, title: '核心机制',  key_points: ['工作流程', '关键组件', '数据流向'], difficulty: 'beginner' },
      { id: `module-${slug}-3`, title: '变种与扩展', key_points: ['变体对比', '选型建议', '演进路径'], difficulty: 'intermediate' },
      { id: `module-${slug}-4`, title: '实际应用',  key_points: ['工业案例', '开源实现', '性能基准'], difficulty: 'intermediate' },
      { id: `module-${slug}-5`, title: '常见误区',  key_points: ['误区一', '误区二', '正确理解'],    difficulty: 'advanced' },
      { id: `module-${slug}-6`, title: '前沿进展',  key_points: ['最新研究', '未来方向', '挑战瓶颈'], difficulty: 'advanced' },
    ],
  };
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u4e00-\u9fa5]+/g, (m) => m.split('').join('-'))
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 24)
    .replace(/^-|-$/g, '');
}
