import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth';
import { ensureGuestUser } from '@/lib/auth/guest';
import {
  getBoardById,
  getBoardMessages,
  addChatMessage,
  upsertNode,
  upsertEdge,
} from '@/lib/db/queries/boards';
import { runReActAgent } from '@/lib/agents/react-agent';
import { fileToContext } from '@/lib/file-parser';
import { type CanvasPatch } from '@/lib/canvas-protocol';

// ReAct Agent 最多 5 轮，给足时间
export const maxDuration = 120;

/**
 * POST /api/agent/chat
 * Content-Type: multipart/form-data
 * Fields:
 *   board_id, message, file?,
 *   selected_node_id?, selected_node_title?, selected_node_type?
 */
export async function POST(request: NextRequest) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;
  if (process.env.ALLOW_GUEST === 'true') await ensureGuestUser();

  try {
    const formData = await request.formData();
    const boardId        = formData.get('board_id')           as string;
    const userMessage    = (formData.get('message') as string) ?? '';
    const file           = formData.get('file')               as File | null;
    const selNodeId      = formData.get('selected_node_id')    as string | null;
    const selNodeTitle   = formData.get('selected_node_title') as string | null;
    const selNodeType    = formData.get('selected_node_type')  as string | null;

    if (!boardId) {
      return NextResponse.json({ error: 'Missing board_id' }, { status: 400 });
    }

    const board = await getBoardById(boardId, userId);
    if (!board) {
      return NextResponse.json({ error: 'Board not found' }, { status: 404 });
    }

    // ── 文件解析（支持所有格式）
    let fileContext: string | undefined;
    let attachType = 'none';
    let attachName: string | undefined;

    if (file && file.size > 0) {
      attachName = file.name;
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const { text, fileType, label } = await fileToContext(
        buffer,
        file.name,
        file.type,
        userMessage || undefined
      );
      fileContext = text;
      attachType  = fileType;

      // 文件内容预览注入消息
      if (fileContext && !userMessage.trim()) {
        // 纯文件上传，自动生成任务描述
      }
    }

    // ── 对话历史
    const dbMessages = await getBoardMessages(boardId);
    const history = dbMessages.slice(-8).map((m) => ({
      role: m.role as 'user' | 'agent',
      content: m.content,
    }));

    // ── 已有节点（用于 ReAct Agent 的 search 工具）
    const existingNodes = board.nodes.map((n) => ({
      id: n.id,
      title: n.title,
      type: n.nodeType,
    }));

    const effectiveMessage = userMessage.trim()
      || (file ? `请分析上传的${attachName}文件，并在画布上生成相关学习内容。` : '');

    if (!effectiveMessage) {
      return NextResponse.json({ error: 'Missing message or file' }, { status: 400 });
    }

    // ── 调用 ReAct Agent
    const result = await runReActAgent({
      topic: board.topic ?? board.title,
      user_message: effectiveMessage,
      existing_nodes: existingNodes,
      history,
      file_context: fileContext,
      selected_node: selNodeId && selNodeTitle && selNodeType
        ? { id: selNodeId, title: selNodeTitle, type: selNodeType }
        : undefined,
    });

    // ── 写入数据库
    await applyPatchToDB(boardId, result.patch);

    // ── 统计新增节点
    const createdNodes = result.patch.actions
      .filter((a) => a.op === 'create_node')
      .map((a) => a.op === 'create_node' ? a.title : '')
      .filter(Boolean);

    const patchSummary = createdNodes.length > 0
      ? `新增节点：${createdNodes.join('、')}`
      : '无新节点';

    // ── 保存消息
    await addChatMessage({
      boardId,
      role: 'user',
      content: effectiveMessage + (attachName ? ` [附件: ${attachName}]` : ''),
      attachType,
      attachName,
      attachUrl: fileContext?.slice(0, 500),
    });

    const savedReply = await addChatMessage({
      boardId,
      role: 'agent',
      content: result.reply,
      patchSummary,
    });

    return NextResponse.json({
      patch:         result.patch,
      reply:         result.reply,
      steps:         result.steps,
      message_id:    savedReply.id,
      nodes_created: createdNodes.length,
    });

  } catch (err) {
    console.error('[/api/agent/chat]', err);
    return NextResponse.json(
      { error: 'Chat failed', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

/**
 * GET /api/agent/chat?board_id=xxx
 */
export async function GET(request: NextRequest) {
  const authResult = requireAuth(request);
  if (!authResult.ok) return authResult.response;
  const { id: userId } = authResult.user;

  const boardId = new URL(request.url).searchParams.get('board_id');
  if (!boardId) return NextResponse.json({ error: 'Missing board_id' }, { status: 400 });

  const board = await getBoardById(boardId, userId);
  if (!board) return NextResponse.json({ error: 'Board not found' }, { status: 404 });

  const messages = await getBoardMessages(boardId);
  return NextResponse.json({ messages });
}

async function applyPatchToDB(boardId: string, patch: CanvasPatch) {
  for (const action of patch.actions) {
    if (action.op === 'create_node') {
      await upsertNode(
        boardId, action.id, action.node_type, action.title,
        action.position.x, action.position.y, action.payload, patch.agent_status
      );
    } else if (action.op === 'connect') {
      const edgeId = action.id ?? `edge-${action.from}-${action.to}`;
      await upsertEdge(boardId, edgeId, action.from, action.to, action.label);
    }
  }
}
