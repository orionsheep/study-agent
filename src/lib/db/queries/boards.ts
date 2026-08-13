import { db } from '@/lib/db/client';
import { boards, canvasNodes, canvasEdges, chatMessages, type Board, type CanvasNode, type CanvasEdge, type NewBoard, type ChatMessage, type NewChatMessage } from '@/lib/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { type NodePayload, type AgentStatus } from '@/lib/canvas-protocol';

// ===========================
// Board 操作
// ===========================

export async function createBoard(userId: string, title: string, topic?: string): Promise<Board> {
  const [board] = await db.insert(boards).values({ userId, title, topic }).returning();
  return board;
}

export async function getUserBoards(userId: string): Promise<Board[]> {
  return db.select().from(boards).where(eq(boards.userId, userId));
}

export async function getBoardById(boardId: string, userId: string) {
  const [board] = await db
    .select()
    .from(boards)
    .where(and(eq(boards.id, boardId), eq(boards.userId, userId)));

  if (!board) return null;

  const nodes = await db.select().from(canvasNodes).where(eq(canvasNodes.boardId, boardId));
  const edges = await db.select().from(canvasEdges).where(eq(canvasEdges.boardId, boardId));

  return { ...board, nodes, edges };
}

export async function updateBoardTitle(boardId: string, userId: string, title: string) {
  await db
    .update(boards)
    .set({ title, updatedAt: new Date() })
    .where(and(eq(boards.id, boardId), eq(boards.userId, userId)));
}

export async function deleteBoardById(boardId: string, userId: string) {
  await db.delete(boards).where(and(eq(boards.id, boardId), eq(boards.userId, userId)));
}

// ===========================
// Node 操作
// ===========================

export async function upsertNode(
  boardId: string,
  nodeId: string,
  nodeType: string,
  title: string,
  positionX: number,
  positionY: number,
  payload: NodePayload,
  agentStatus?: AgentStatus
) {
  await db
    .insert(canvasNodes)
    .values({
      id: nodeId,
      boardId,
      nodeType,
      title,
      positionX,
      positionY,
      payload: payload as object,
      agentStatus,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: canvasNodes.id,
      set: {
        title,
        positionX,
        positionY,
        payload: payload as object,
        agentStatus,
        updatedAt: new Date(),
      },
    });
}

export async function updateNodeStatus(nodeId: string, status: AgentStatus) {
  await db
    .update(canvasNodes)
    .set({ agentStatus: status, updatedAt: new Date() })
    .where(eq(canvasNodes.id, nodeId));
}

export async function updateNodePayload(nodeId: string, payload: Partial<NodePayload>) {
  const [existing] = await db.select().from(canvasNodes).where(eq(canvasNodes.id, nodeId));
  if (!existing) return;
  const merged = { ...(existing.payload as object ?? {}), ...payload };
  await db
    .update(canvasNodes)
    .set({ payload: merged, updatedAt: new Date() })
    .where(eq(canvasNodes.id, nodeId));
}

export async function deleteNode(nodeId: string) {
  await db.delete(canvasNodes).where(eq(canvasNodes.id, nodeId));
}

export async function getBoardNodes(boardId: string): Promise<CanvasNode[]> {
  return db.select().from(canvasNodes).where(eq(canvasNodes.boardId, boardId));
}

// ===========================
// Edge 操作
// ===========================

export async function upsertEdge(
  boardId: string,
  edgeId: string,
  sourceId: string,
  targetId: string,
  label?: string
) {
  await db
    .insert(canvasEdges)
    .values({ id: edgeId, boardId, sourceId, targetId, label })
    .onConflictDoNothing();
}

export async function deleteEdge(edgeId: string) {
  await db.delete(canvasEdges).where(eq(canvasEdges.id, edgeId));
}

// ===========================
// 批量同步（前端完整画布状态 → DB）
// ===========================

export interface CanvasSyncPayload {
  nodes: Array<{
    id: string;
    nodeType: string;
    title: string;
    positionX: number;
    positionY: number;
    payload: NodePayload;
    agentStatus?: AgentStatus;
  }>;
  edges: Array<{
    id: string;
    sourceId: string;
    targetId: string;
    label?: string;
  }>;
}

export async function syncBoardCanvas(boardId: string, userId: string, data: CanvasSyncPayload) {
  // 验证 board 属于当前用户
  const [board] = await db
    .select({ id: boards.id })
    .from(boards)
    .where(and(eq(boards.id, boardId), eq(boards.userId, userId)));
  if (!board) throw new Error('Board not found or unauthorized');

  // 删除旧数据
  await db.delete(canvasNodes).where(eq(canvasNodes.boardId, boardId));
  await db.delete(canvasEdges).where(eq(canvasEdges.boardId, boardId));

  // 插入新节点
  if (data.nodes.length > 0) {
    await db.insert(canvasNodes).values(
      data.nodes.map((n) => ({
        id: n.id,
        boardId,
        nodeType: n.nodeType,
        title: n.title,
        positionX: n.positionX,
        positionY: n.positionY,
        payload: n.payload as object,
        agentStatus: n.agentStatus,
      }))
    );
  }

  // 插入新连线
  if (data.edges.length > 0) {
    await db.insert(canvasEdges).values(
      data.edges.map((e) => ({
        id: e.id,
        boardId,
        sourceId: e.sourceId,
        targetId: e.targetId,
        label: e.label,
      }))
    );
  }

  // 更新 board 的 updatedAt
  await db.update(boards).set({ updatedAt: new Date() }).where(eq(boards.id, boardId));
}

// ===========================
// 对话消息操作
// ===========================

export async function addChatMessage(data: Omit<NewChatMessage, 'id' | 'createdAt'>): Promise<ChatMessage> {
  const [msg] = await db.insert(chatMessages).values(data).returning();
  return msg;
}

export async function getBoardMessages(boardId: string): Promise<ChatMessage[]> {
  return db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.boardId, boardId))
    .orderBy(chatMessages.createdAt);
}

export async function getRecentMessages(boardId: string, limit = 10): Promise<ChatMessage[]> {
  const rows = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.boardId, boardId))
    .orderBy(desc(chatMessages.createdAt))
    .limit(limit);
  return rows.reverse(); // 返回时间正序
}
