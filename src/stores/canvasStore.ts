'use client';

import { create } from 'zustand';
import { type Node, type Edge, addEdge, applyNodeChanges, applyEdgeChanges } from '@xyflow/react';
import {
  type CanvasPatch,
  type CanvasAction,
  type CreateNodeAction,
  type LearningNodeData,
  type NodeType,
  type AgentStatus,
  type ExpandType,
} from '@/lib/canvas-protocol';

export type AgentGlobalStatus = 'idle' | 'planning' | 'generating' | 'reviewing' | 'done' | 'failed';

export interface AgentStep {
  id: string;
  label: string;           // 步骤文字，如"分析主题：Transformer 架构"
  status: 'pending' | 'running' | 'done' | 'failed';
  detail?: string;         // 可选附加说明
}

interface CanvasStore {
  // 画布状态
  nodes: Node<LearningNodeData>[];
  edges: Edge[];
  boardId: string | null;
  boardTopic: string | null;
  agentStatus: AgentGlobalStatus;
  agentSteps: AgentStep[];           // 当前 Agent 执行步骤列表
  pendingNodeId: string | null;
  selectedNodeId: string | null;

  // 画布操作
  setNodes: (nodes: Node<LearningNodeData>[]) => void;
  setEdges: (edges: Edge[]) => void;
  onNodesChange: (changes: Parameters<typeof applyNodeChanges>[0]) => void;
  onEdgesChange: (changes: Parameters<typeof applyEdgeChanges>[0]) => void;
  onConnect: (connection: Parameters<typeof addEdge>[0]) => void;

  // Board 操作
  setBoardId: (id: string | null) => void;
  setBoardTopic: (topic: string | null) => void;
  loadBoard: (board: { nodes: DBNode[]; edges: DBEdge[]; id: string; topic?: string | null }) => void;
  resetCanvas: () => void;

  // Agent 相关
  setAgentStatus: (status: AgentGlobalStatus) => void;
  setAgentSteps: (steps: AgentStep[]) => void;
  pushAgentStep: (step: AgentStep) => void;
  updateAgentStep: (id: string, update: Partial<AgentStep>) => void;
  clearAgentSteps: () => void;
  setPendingNodeId: (id: string | null) => void;
  setSelectedNodeId: (id: string | null) => void;

  // Canvas Action Protocol 应用器
  applyPatch: (patch: CanvasPatch) => void;

  // 节点操作回调（传给各节点组件）
  handleExpand: (nodeId: string, expandType: ExpandType) => void;
  handleMastered: (nodeId: string) => void;
  handleDelete: (nodeId: string) => void;

  // 展开回调注册（由 LearningCanvas 注册实际请求函数）
  expandCallback: ((nodeId: string, expandType: ExpandType) => Promise<void>) | null;
  setExpandCallback: (cb: (nodeId: string, expandType: ExpandType) => Promise<void>) => void;
}

// 数据库返回的节点/边格式
interface DBNode {
  id: string;
  nodeType: string;
  title: string;
  positionX: number;
  positionY: number;
  payload: Record<string, unknown> | null;
  agentStatus?: string | null;
}

interface DBEdge {
  id: string;
  sourceId: string;
  targetId: string;
  label?: string | null;
}

/** 将 DB 节点转换为 React Flow 节点 */
function dbNodeToFlowNode(n: DBNode): Node<LearningNodeData> {
  return {
    id: n.id,
    type: n.nodeType, // 对应注册的 nodeTypes
    position: { x: n.positionX, y: n.positionY },
    data: {
      id: n.id,
      nodeType: n.nodeType as NodeType,
      title: n.title,
      payload: (n.payload ?? {}) as LearningNodeData['payload'],
      agentStatus: (n.agentStatus ?? undefined) as AgentStatus | undefined,
    },
  };
}

/** 将 DB 边转换为 React Flow 边 */
function dbEdgeToFlowEdge(e: DBEdge): Edge {
  return {
    id: e.id,
    source: e.sourceId,
    target: e.targetId,
    label: e.label ?? undefined,
    type: 'learning',
  };
}

/** 计算子节点相对于父节点的偏移位置（避免重叠，方向散开） */
function computeChildPosition(
  nodes: Node<LearningNodeData>[],
  parentId: string,
  childIndex: number,
  nodeType: NodeType
): { x: number; y: number } {
  const parent = nodes.find((n) => n.id === parentId);
  const baseX = parent?.position.x ?? 0;
  const baseY = parent?.position.y ?? 0;

  // 不同类型向不同方向展开，childIndex 用于错开多个同类子节点
  const spread = childIndex * 50; // 多个同类节点垂直错开
  const dirMap: Record<NodeType, { dx: number; dy: number }> = {
    explanation: { dx: 400,  dy: spread },
    quiz:        { dx: spread, dy: 320  },
    visual:      { dx: -400, dy: spread },
    resource:    { dx: spread, dy: -320 },
    concept:     { dx: 0,   dy: 0   },
    module:      { dx: 0,   dy: 0   },
  };

  const offset = dirMap[nodeType] ?? { dx: 400, dy: spread };
  return { x: baseX + offset.dx, y: baseY + offset.dy };
}

/**
 * 视口自适应布局：将所有节点按视口大小重新缩放，使其一屏可见
 * 在 Planner 初始化后由 applyPatch 调用
 */
function reLayoutForViewport(
  actions: CanvasAction[]
): CanvasAction[] {
  // 只对 create_node 操作计算，取所有节点坐标的 bounding box
  const nodeActions = actions.filter((a): a is CreateNodeAction => a.op === 'create_node');
  if (nodeActions.length < 2) return actions;

  const xs = nodeActions.map((a) => a.position.x);
  const ys = nodeActions.map((a) => a.position.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  // 目标：所有节点分布在以 (0,0) 为中心、±360px 的区域内（适合大多数屏幕）
  const targetRadius = 380;
  const contentW = maxX - minX || 1;
  const contentH = maxY - minY || 1;
  const scaleX = (targetRadius * 2) / contentW;
  const scaleY = (targetRadius * 2) / contentH;
  const scale = Math.min(scaleX, scaleY, 1); // 不放大，只缩小

  // 重新映射坐标：以原始中心点对齐 (0,0)
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return actions.map((action) => {
    if (action.op !== 'create_node') return action;
    return {
      ...action,
      position: {
        x: Math.round((action.position.x - cx) * scale),
        y: Math.round((action.position.y - cy) * scale),
      },
    };
  });
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  nodes: [],
  edges: [],
  boardId: null,
  boardTopic: null,
  agentStatus: 'idle',
  agentSteps: [],
  pendingNodeId: null,
  selectedNodeId: null,
  expandCallback: null,

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),

  onNodesChange: (changes) =>
    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes) as Node<LearningNodeData>[],
    })),

  onEdgesChange: (changes) =>
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges),
    })),

  onConnect: (connection) =>
    set((state) => ({
      edges: addEdge(
        { ...connection, type: 'learning' },
        state.edges
      ),
    })),

  setBoardId: (id) => set({ boardId: id }),
  setBoardTopic: (topic) => set({ boardTopic: topic }),

  loadBoard: (board) => {
    set({
      boardId: board.id,
      boardTopic: board.topic ?? null,
      nodes: board.nodes.map(dbNodeToFlowNode),
      edges: board.edges.map(dbEdgeToFlowEdge),
    });
  },

  resetCanvas: () =>
    set({ nodes: [], edges: [], boardId: null, boardTopic: null, agentStatus: 'idle', agentSteps: [] }),

  setAgentStatus: (status) => set({ agentStatus: status }),
  setAgentSteps: (steps) => set({ agentSteps: steps }),
  pushAgentStep: (step) => set((s) => ({ agentSteps: [...s.agentSteps, step] })),
  updateAgentStep: (id, update) =>
    set((s) => ({
      agentSteps: s.agentSteps.map((step) => step.id === id ? { ...step, ...update } : step),
    })),
  clearAgentSteps: () => set({ agentSteps: [] }),
  setPendingNodeId: (id) => set({ pendingNodeId: id }),
  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  setExpandCallback: (cb) => set({ expandCallback: cb }),

  handleExpand: (nodeId, expandType) => {
    const { expandCallback } = get();
    if (expandCallback) {
      expandCallback(nodeId, expandType).catch(console.error);
    }
  },

  handleMastered: (nodeId) => {
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, payload: { ...n.data.payload, mastered: true } } }
          : n
      ),
    }));
  },

  handleDelete: (nodeId) => {
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== nodeId),
      edges: state.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
    }));
  },

  // ==========================
  // Canvas Action Protocol 应用器
  // ==========================
  applyPatch: (patch: CanvasPatch) => {
    const state = get();
    let newNodes = [...state.nodes];
    let newEdges = [...state.edges];

    // 如果是初始 plan（没有 triggered_by），对所有节点做视口自适应重排
    const isInitialPlan = !patch.triggered_by &&
      patch.actions.filter((a) => a.op === 'create_node').length >= 4;
    const actions = isInitialPlan ? reLayoutForViewport(patch.actions) : patch.actions;

    for (const action of actions) {
      switch (action.op) {
        case 'create_node': {
          // 如果是子节点，基于触发节点计算位置
          let position = action.position;
          if (
            (position.x === 0 && position.y === 0) &&
            patch.triggered_by &&
            action.node_type !== 'concept'
          ) {
            const childCount = newNodes.filter(
              (n) => n.data.payload?.parent_id === patch.triggered_by
            ).length;
            position = computeChildPosition(
              newNodes,
              patch.triggered_by,
              childCount,
              action.node_type as NodeType
            );
          }

          // 避免重复节点
          const existing = newNodes.findIndex((n) => n.id === action.id);
          const newNode: Node<LearningNodeData> = {
            id: action.id,
            type: action.node_type,
            position,
            data: {
              id: action.id,
              nodeType: action.node_type as NodeType,
              title: action.title,
              payload: action.payload,
              agentStatus: patch.agent_status as AgentStatus,
              onExpand: (nodeId, expandType) => get().handleExpand(nodeId, expandType),
              onMastered: (nodeId) => get().handleMastered(nodeId),
              onDelete: (nodeId) => get().handleDelete(nodeId),
            },
          };

          if (existing >= 0) {
            newNodes[existing] = newNode;
          } else {
            newNodes = [...newNodes, newNode];
          }
          break;
        }

        case 'update_node': {
          newNodes = newNodes.map((n) =>
            n.id === action.id
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    ...(action.title ? { title: action.title } : {}),
                    payload: { ...n.data.payload, ...action.payload },
                  },
                }
              : n
          );
          break;
        }

        case 'delete_node': {
          newNodes = newNodes.filter((n) => n.id !== action.id);
          newEdges = newEdges.filter(
            (e) => e.source !== action.id && e.target !== action.id
          );
          break;
        }

        case 'connect': {
          const edgeId = action.id ?? `edge-${action.from}-${action.to}`;
          if (!newEdges.find((e) => e.id === edgeId)) {
            newEdges = [
              ...newEdges,
              {
                id: edgeId,
                source: action.from,
                target: action.to,
                label: action.label,
                type: 'learning',
              },
            ];
          }
          break;
        }

        case 'set_status': {
          newNodes = newNodes.map((n) =>
            n.id === action.node_id
              ? { ...n, data: { ...n.data, agentStatus: action.status as AgentStatus } }
              : n
          );
          break;
        }
      }
    }

    // 更新 data 中的 callbacks（确保每次都绑定最新 store 方法）
    newNodes = newNodes.map((n) => ({
      ...n,
      data: {
        ...n.data,
        onExpand: (nodeId: string, expandType: ExpandType) => get().handleExpand(nodeId, expandType),
        onMastered: (nodeId: string) => get().handleMastered(nodeId),
        onDelete: (nodeId: string) => get().handleDelete(nodeId),
      },
    }));

    set({
      nodes: newNodes,
      edges: newEdges,
      agentStatus: patch.agent_status as AgentGlobalStatus,
    });
  },
}));
