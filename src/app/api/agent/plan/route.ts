import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { ensureGuestUser } from '@/lib/auth/guest';
import { createBoard } from '@/lib/db/queries/boards';
import { runOrchestrator } from '@/lib/agents/orchestrator';
import { type CanvasPatch } from '@/lib/canvas-protocol';

export const maxDuration = 120; // Planner(30s) + 6×Explainer(45s) 并发 ≈ 90s

/**
 * POST /api/agent/plan
 * Body: { topic: string }
 *
 * 执行 Multi-Agent 流程：
 *   1. Planner Agent     → 模块骨架（立即返回部分）
 *   2. Explainer Agents  → 每模块并发生成详细内容
 * 所有 patches 合并后一次性返回（非 SSE 版本）
 */
export async function POST(request: NextRequest) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;

  if (process.env.ALLOW_GUEST === 'true') await ensureGuestUser();

  try {
    const body = await request.json() as { topic?: string };
    const topic = (body.topic ?? '').trim();
    if (!topic) return NextResponse.json({ error: 'Missing topic' }, { status: 400 });

    // 创建画布
    const board = await createBoard(userId, topic, topic);

    // 收集所有 patches
    const patches: CanvasPatch[] = [];
    const steps: Array<{ label: string; status: string }> = [];

    await runOrchestrator({
      boardId: board.id,
      topic,
      onPatch: (p) => patches.push(p),
      onStep:  (label, status) => {
        steps.push({ label, status });
        console.log(`[Orchestrator] ${status.toUpperCase()} ${label}`);
      },
    });

    // 合并所有 create_node / update_node 操作，生成最终的合并 patch
    const merged = mergePatchesForClient(patches);

    return NextResponse.json({
      board_id: board.id,
      patch:    merged,
      steps,
    }, { status: 201 });

  } catch (err) {
    console.error('[/api/agent/plan]', err);
    return NextResponse.json(
      { error: 'Failed to plan topic', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

/**
 * 合并多个 patches 为单个 patch 供前端一次性 applyPatch
 * update_node 会覆盖对应 create_node 的 payload
 */
function mergePatchesForClient(patches: CanvasPatch[]): CanvasPatch {
  const nodeMap = new Map<string, CanvasPatch['actions'][number]>();
  const edges:    CanvasPatch['actions'] = [];

  for (const patch of patches) {
    for (const action of patch.actions) {
      if (action.op === 'create_node') {
        nodeMap.set(action.id, action);
      } else if (action.op === 'update_node') {
        const existing = nodeMap.get(action.id);
        if (existing && existing.op === 'create_node') {
          // 合并 payload
          nodeMap.set(action.id, {
            ...existing,
            payload: { ...(existing.payload ?? {}), ...(action.payload ?? {}) },
          });
        }
      } else if (action.op === 'connect') {
        edges.push(action);
      }
    }
  }

  return {
    type:         'canvas.patch',
    agent_status: 'done',
    actions:      [...nodeMap.values(), ...edges],
  };
}
