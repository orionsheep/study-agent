/**
 * Multi-Agent Orchestrator
 * ─────────────────────────────────────────────────
 * 执行流程：
 *   1. Planner Agent      → 生成模块骨架（1次 LLM 调用）
 *   2. Explainer Agents   → 每模块独立并发调用（N次并发 LLM 调用）
 *   3. 每个结果 → 转为 CanvasPatch → 写 DB + 通过 onPatch 回调推给前端
 *
 * 这样用户能看到节点逐步出现，而不是等全部完成后一次性渲染
 */
import { runPlanner, plannerOutputToPatch, type PlannerOutput } from './planner';
import { runExplainer } from './explainer';
import { llmConcurrent } from './llm';
import { upsertNode, upsertEdge } from '@/lib/db/queries/boards';
import { type CanvasPatch, type CanvasAction, type NodePayload } from '@/lib/canvas-protocol';
import { computeRadialLayout } from './layout';

export interface OrchestratorOptions {
  boardId:    string;
  topic:      string;
  /** 每次有新 patch 时回调（用于 SSE 或积累后返回） */
  onPatch:    (patch: CanvasPatch) => void;
  onStep?:    (step: string, status: 'running' | 'done' | 'failed') => void;
}

export interface OrchestratorResult {
  patches: CanvasPatch[];
  error?:  string;
}

export async function runOrchestrator(opts: OrchestratorOptions): Promise<OrchestratorResult> {
  const { boardId, topic, onPatch, onStep } = opts;
  const allPatches: CanvasPatch[] = [];

  const emit = (patch: CanvasPatch) => {
    allPatches.push(patch);
    onPatch(patch);
  };

  // ── Step 1: Planner ───────────────────────────
  onStep?.('Planner Agent 规划学习路径', 'running');
  let planOutput: PlannerOutput;
  try {
    planOutput = await runPlanner(topic);
    onStep?.(`规划完成：${planOutput.modules.length} 个学习模块`, 'done');
  } catch (err) {
    onStep?.('规划失败', 'failed');
    return { patches: [], error: String(err) };
  }

  // ── Step 2: 发出骨架 patch（立即渲染中心节点 + 模块占位）──
  const skeletonPatch = plannerOutputToPatch(planOutput);
  await applyPatchToDB(boardId, skeletonPatch);
  emit(skeletonPatch);

  // ── Step 3: 并发调用各模块的 Explainer Agent ──
  onStep?.(`并发启动 ${planOutput.modules.length} 个 Explainer Agent`, 'running');

  const positions = computeRadialLayout(planOutput.modules.length);

  const explainerTasks = planOutput.modules.map((mod, i) => async () => {
    onStep?.(`Explainer [${mod.title}] 生成中`, 'running');
    const result = await runExplainer({
      topic,
      module: mod,
      depth: mod.difficulty === 'advanced' ? 'deep' : 'surface',
    });

    // 用 update_node 操作将详细内容填充到已有的骨架节点
    const fillPatch: CanvasPatch = {
      type:         'canvas.patch',
      agent_status: 'done',
      triggered_by: planOutput.conceptId,
      actions: [{
        op:      'update_node',
        id:      mod.id,
        payload: result.payload,
      }],
    };

    await applyPatchToDB(boardId, fillPatch);
    emit(fillPatch);
    onStep?.(`Explainer [${mod.title}] 完成`, 'done');
    return result;
  });

  // 最多 3 个并发，避免速率限制
  await llmConcurrent(explainerTasks, 3);

  onStep?.('所有 Agent 执行完毕', 'done');
  return { patches: allPatches };
}

// ── DB 工具 ────────────────────────────────────────
async function applyPatchToDB(boardId: string, patch: CanvasPatch) {
  for (const action of patch.actions) {
    if (action.op === 'create_node') {
      await upsertNode(
        boardId, action.id, action.node_type, action.title,
        action.position.x, action.position.y,
        action.payload as NodePayload,
        patch.agent_status
      );
    } else if (action.op === 'connect') {
      await upsertEdge(
        boardId,
        action.id ?? `edge-${action.from}-${action.to}`,
        action.from, action.to, action.label
      );
    } else if (action.op === 'update_node') {
      // update_node：合并 payload，不改变位置
      const { updateNodePayload } = await import('@/lib/db/queries/boards');
      await updateNodePayload(action.id, action.payload as NodePayload);
    }
  }
}
