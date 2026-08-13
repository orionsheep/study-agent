import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  getUserBoards,
  getBoardById,
  createBoard,
  deleteBoardById,
} from '@/lib/db/queries/boards';
import { runPlanner, plannerOutputToPatch } from '@/lib/agents/planner';
import { runExplainer } from '@/lib/agents/explainer';

export function buildMcpServer(userId: string): McpServer {
  const server = new McpServer({
    name: 'learn-canvas-mcp',
    version: '1.0.0',
  });

  // ── 工具1: 列出所有学习画布 ──────────────────────────────
  server.tool(
    'list_boards',
    '列出当前用户的所有学习画布',
    {},
    async () => {
      const boards = await getUserBoards(userId);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              boards.map((b) => ({ id: b.id, title: b.title, topic: b.topic, updatedAt: b.updatedAt })),
              null, 2
            ),
          },
        ],
      };
    }
  );

  // ── 工具2: 获取某个画布的完整节点 ──────────────────────────
  server.tool(
    'get_board',
    '获取某个学习画布的完整内容（所有节点和连线）',
    { board_id: z.string().describe('画布 ID') },
    async ({ board_id }) => {
      const board = await getBoardById(board_id, userId);
      if (!board) return { content: [{ type: 'text', text: 'Board not found' }] };
      return { content: [{ type: 'text', text: JSON.stringify(board, null, 2) }] };
    }
  );

  // ── 工具3: 为主题创建新学习画布 ──────────────────────────
  server.tool(
    'create_learning_canvas',
    '为给定主题创建新的学习画布，Agent 自动拆解主题为 5-8 个模块节点',
    { topic: z.string().describe('学习主题，例如：Transformer 架构、强化学习基础') },
    async ({ topic }) => {
      const board      = await createBoard(userId, topic, topic);
      const planOutput = await runPlanner(topic);
      const patch      = plannerOutputToPatch(planOutput);
      return {
        content: [{
          type: 'text',
          text: JSON.stringify(
            { board_id: board.id, nodes_created: patch.actions.filter((a: { op: string }) => a.op === 'create_node').length, patch },
            null, 2
          ),
        }],
      };
    }
  );

  // ── 工具4: 展开节点（生成解释/练习/图示） ──────────────────
  server.tool(
    'expand_node',
    '对画布上的某个模块节点进行扩展，生成解释、练习题或图示',
    {
      board_id: z.string().describe('画布 ID'),
      node_id: z.string().describe('要展开的节点 ID'),
      node_type: z.string().describe('节点类型：module/explanation 等'),
      title: z.string().describe('节点标题'),
      expand_type: z
        .enum(['explanation', 'quiz', 'visual'])
        .describe('展开类型：explanation=解释, quiz=练习题, visual=图示'),
    },
    async ({ board_id, node_id, node_type, title, expand_type }) => {
      const result = await runExplainer({
        topic: title,
        module: { id: node_id, title, key_points: [], difficulty: 'intermediate' },
        depth: 'deep',
      });
      const patch = { type: 'canvas.patch', agent_status: 'done', triggered_by: node_id, actions: [{ op: 'update_node', id: node_id, payload: result.payload }] };
      return {
        content: [{ type: 'text', text: JSON.stringify(patch, null, 2) }],
      };
    }
  );

  // ── 工具5: 删除画布 ──────────────────────────────────────
  server.tool(
    'delete_board',
    '删除指定的学习画布及其所有节点',
    { board_id: z.string().describe('要删除的画布 ID') },
    async ({ board_id }) => {
      await deleteBoardById(board_id, userId);
      return { content: [{ type: 'text', text: `Board ${board_id} deleted.` }] };
    }
  );

  return server;
}
