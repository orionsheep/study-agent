/**
 * Explainer Agent — 每个模块独立调用
 * 职责：为单个模块生成深度学习内容（解释 + 示例 + 误区）
 * 由 orchestrator 并发调用，每个模块有独立的 LLM 上下文
 */
import { llmJSON } from './llm';
import { type ModuleBlueprint } from './planner';
import { type NodePayload } from '@/lib/canvas-protocol';

export interface ExplainerInput {
  topic:  string;
  module: ModuleBlueprint;
  depth:  'surface' | 'deep';
}

export interface ExplainerOutput {
  moduleId: string;
  payload:  NodePayload;
}

export async function runExplainer(input: ExplainerInput): Promise<ExplainerOutput> {
  try {
    return await llmExplainer(input);
  } catch (err) {
    console.error(`[Explainer:${input.module.id}] failed:`, err);
    return mockExplainer(input);
  }
}

async function llmExplainer(input: ExplainerInput): Promise<ExplainerOutput> {
  const { topic, module: mod } = input;

  interface RawExplanation {
    explanation: string;
    examples: string[];
    misconceptions: string[];
  }

  const raw = await llmJSON<RawExplanation>([
    {
      role: 'system',
      content: `你是资深教育专家，擅长用清晰语言解释复杂概念，帮助学习者真正理解而非死记硬背。输出严格 JSON，不含 markdown 或额外文字。`,
    },
    {
      role: 'user',
      content: `为以下学习模块生成教学内容：

主题背景：${topic}
模块名称：${mod.title}
关键点：${mod.key_points.join('、')}
难度：${mod.difficulty}

输出 JSON：
{
  "explanation": "详细解释，3-4段，200-350字，用类比和例子帮助理解",
  "examples": ["具体示例1（80字内）", "类比示例2（80字内）", "实际问题示例3（80字内）"],
  "misconceptions": ["误区1：[错误] → 正确：[纠正]", "误区2：[错误] → 正确：[纠正]"]
}`,
    },
  ], { maxTokens: 1000, timeoutMs: 40_000 });

  return {
    moduleId: mod.id,
    payload: {
      explanation:    raw.explanation    ?? '',
      examples:       raw.examples       ?? [],
      misconceptions: raw.misconceptions ?? [],
      key_points:     mod.key_points,
      difficulty:     mod.difficulty,
      summary:        (raw.explanation ?? '').split('\n')[0]?.slice(0, 80) ?? '',
    },
  };
}

function mockExplainer(input: ExplainerInput): ExplainerOutput {
  const { module: mod, topic } = input;
  return {
    moduleId: mod.id,
    payload: {
      explanation:    `${mod.title} 是 ${topic} 中的核心模块。\n\n${mod.key_points.map(p => `• ${p}`).join('\n')}`,
      examples:       mod.key_points.map((p, i) => `示例 ${i + 1}：${p} 的实际应用场景`),
      misconceptions: [`误区：${mod.title} 只适用于特定场景 → 实际上它有广泛的适用性`],
      key_points:     mod.key_points,
      difficulty:     mod.difficulty,
    },
  };
}
