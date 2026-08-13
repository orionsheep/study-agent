import { pgTable, uuid, text, doublePrecision, jsonb, timestamp } from 'drizzle-orm/pg-core';
import { users } from './users';

/**
 * 画布表 — 每个画布是一个独立的学习主题
 */
export const boards = pgTable('boards', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  topic: text('topic'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 画布节点表 — 每个节点是一个知识卡片
 * node_type: 'concept' | 'module' | 'explanation' | 'visual' | 'quiz' | 'resource'
 */
export const canvasNodes = pgTable('canvas_nodes', {
  id: text('id').primaryKey(), // 前端生成的 stable ID，如 'concept-transformer' 或 'module-attention-1'
  boardId: uuid('board_id')
    .notNull()
    .references(() => boards.id, { onDelete: 'cascade' }),
  nodeType: text('node_type').notNull(), // concept/module/explanation/visual/quiz/resource
  title: text('title').notNull(),
  positionX: doublePrecision('position_x').notNull().default(0),
  positionY: doublePrecision('position_y').notNull().default(0),
  payload: jsonb('payload'), // NodePayload: { summary?, explanation?, key_points?, examples?, exercises?, mermaid?, ... }
  agentStatus: text('agent_status'), // 'planning' | 'generating' | 'reviewing' | 'done' | 'failed' | null
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 画布连线表 — 节点之间的关系
 */
export const canvasEdges = pgTable('canvas_edges', {
  id: text('id').primaryKey(), // 'edge-{sourceId}-{targetId}'
  boardId: uuid('board_id')
    .notNull()
    .references(() => boards.id, { onDelete: 'cascade' }),
  sourceId: text('source_id').notNull(),
  targetId: text('target_id').notNull(),
  label: text('label'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 对话消息表 — 每轮对话（用户输入 + Agent 响应）
 * role: 'user' | 'agent'
 * attach_type: 'none' | 'image' | 'audio' | 'pdf' | 'word'
 */
export const chatMessages = pgTable('chat_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  boardId: uuid('board_id')
    .notNull()
    .references(() => boards.id, { onDelete: 'cascade' }),
  role: text('role').notNull(),           // 'user' | 'agent'
  content: text('content').notNull(),     // 用户文字 或 Agent 回复摘要
  attachType: text('attach_type').default('none'), // 'none'|'image'|'audio'|'pdf'|'word'
  attachName: text('attach_name'),        // 原始文件名
  attachUrl: text('attach_url'),          // 已解析文本 or CDN URL
  patchSummary: text('patch_summary'),    // Agent 本轮生成了哪些节点（简要描述）
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Board = typeof boards.$inferSelect;
export type NewBoard = typeof boards.$inferInsert;
export type CanvasNode = typeof canvasNodes.$inferSelect;
export type NewCanvasNode = typeof canvasNodes.$inferInsert;
export type CanvasEdge = typeof canvasEdges.$inferSelect;
export type NewCanvasEdge = typeof canvasEdges.$inferInsert;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type NewChatMessage = typeof chatMessages.$inferInsert;
