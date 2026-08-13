import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { getBoardById, updateBoardTitle, deleteBoardById, syncBoardCanvas } from '@/lib/db/queries/boards';
import { type CanvasSyncPayload } from '@/lib/db/queries/boards';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/boards/:id — 获取画布完整数据（含所有节点和边）
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;
  const { id: boardId } = await context.params;

  const board = await getBoardById(boardId, userId);
  if (!board) {
    return NextResponse.json({ error: 'Board not found' }, { status: 404 });
  }

  return NextResponse.json({ board });
}

/**
 * PATCH /api/boards/:id — 更新画布元数据或批量同步节点/边
 * Body: { title?: string, nodes?: [...], edges?: [...] }
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;
  const { id: boardId } = await context.params;

  try {
    const body = await request.json() as { title?: string } & Partial<CanvasSyncPayload>;

    if (body.title) {
      await updateBoardTitle(boardId, userId, body.title);
    }

    if (body.nodes && body.edges) {
      await syncBoardCanvas(boardId, userId, {
        nodes: body.nodes,
        edges: body.edges,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[PATCH /api/boards/:id] Error:', err);
    return NextResponse.json({ error: 'Failed to update board' }, { status: 500 });
  }
}

/**
 * DELETE /api/boards/:id — 删除画布（级联删除所有节点和边）
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;
  const { id: boardId } = await context.params;

  try {
    await deleteBoardById(boardId, userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to delete board' }, { status: 500 });
  }
}
