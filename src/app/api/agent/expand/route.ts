import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { runExplainer } from '@/lib/agents/explainer';
import { upsertNode, upsertEdge, updateNodePayload } from '@/lib/db/queries/boards';
import { type ExpandRequest, type CanvasPatch, type NodePayload } from '@/lib/canvas-protocol';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;

  try {
    const body = await request.json() as ExpandRequest;
    const { board_id, node_id, title, expand_type } = body;
    if (!board_id || !node_id || !title || !expand_type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // 只有 explanation 类型走 Explainer Agent
    if (expand_type === 'explanation') {
      const result = await runExplainer({
        topic: title,
        module: { id: node_id, title, key_points: [], difficulty: 'intermediate' },
        depth: 'deep',
      });
      const patch: CanvasPatch = {
        type: 'canvas.patch',
        agent_status: 'done',
        triggered_by: node_id,
        actions: [{ op: 'update_node', id: node_id, payload: result.payload }],
      };
      await updateNodePayload(node_id, result.payload as NodePayload);
      return NextResponse.json({ patch });
    }

    // quiz / visual 暂用 mock
    const mockPatch = mockExpand(node_id, title, expand_type, board_id);
    for (const action of mockPatch.actions) {
      if (action.op === 'create_node') {
        await upsertNode(board_id, action.id, action.node_type, action.title, action.position.x, action.position.y, action.payload as NodePayload);
      } else if (action.op === 'connect') {
        await upsertEdge(board_id, action.id ?? `edge-${action.from}-${action.to}`, action.from, action.to, action.label);
      }
    }
    return NextResponse.json({ patch: mockPatch });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

function mockExpand(nodeId: string, title: string, expandType: string, _boardId: string): CanvasPatch {
  const childId = `${expandType}-${nodeId}-${Date.now()}`;
  const mermaid = expandType === 'visual' ? `flowchart TD\n  A[${title}] --> B[核心机制]\n  B --> C[输出结果]` : undefined;
  return {
    type: 'canvas.patch', agent_status: 'done', triggered_by: nodeId,
    actions: [
      { op: 'create_node', id: childId, node_type: expandType as 'quiz' | 'visual',
        title: `${expandType === 'quiz' ? '练习' : '图示'}：${title}`,
        position: { x: 0, y: 0 },
        payload: expandType === 'quiz'
          ? { exercises: [{ question: `请解释 ${title} 的核心原理？`, type: 'conceptual', answer: '答案...', hint: '考虑其工作机制' }] } as NodePayload
          : { mermaid, summary: `${title} 流程图` } as NodePayload,
      },
      { op: 'connect', id: `edge-${nodeId}-${childId}`, from: nodeId, to: childId },
    ],
  };
}
