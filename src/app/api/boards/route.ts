import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { createBoard, getUserBoards } from '@/lib/db/queries/boards';

/**
 * GET /api/boards — 获取当前用户的所有画布列表
 * POST /api/boards — 创建新画布（纯元数据，不生成节点）
 */

export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;

  const boards = await getUserBoards(userId);
  return NextResponse.json({ boards });
}

export async function POST(request: NextRequest) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;

  try {
    const body = await request.json() as { title: string; topic?: string };
    const board = await createBoard(userId, body.title ?? '新画布', body.topic);
    return NextResponse.json({ board }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to create board' }, { status: 500 });
  }
}
