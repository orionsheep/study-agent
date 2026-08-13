/**
 * Canvas Action Protocol — Agent 输出的结构化画布操作协议
 * 所有 Agent 都必须输出符合此协议的 JSON，前端解析后执行 React Flow 操作
 */

export type NodeType = 'concept' | 'module' | 'explanation' | 'visual' | 'quiz' | 'resource';
export type AgentStatus = 'planning' | 'generating' | 'reviewing' | 'done' | 'failed';
export type ExpandType = 'explanation' | 'quiz' | 'visual' | 'resource';
export type DiagramType = 'flowchart' | 'sequenceDiagram' | 'classDiagram' | 'mindmap' | 'graph';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export interface Exercise {
  question: string;
  type: 'conceptual' | 'application' | 'debugging';
  answer: string;
  hint?: string;
  explanation?: string;
}

export interface Resource {
  title: string;
  url?: string;
  description: string;
  type: 'article' | 'video' | 'paper' | 'book' | 'tool';
}

export interface NodePayload {
  summary?: string;           // concept/module 节点的简短摘要
  explanation?: string;       // explanation 节点的详细解释
  key_points?: string[];      // 模块的关键点（3-5条）
  examples?: string[];        // 具体示例或类比
  misconceptions?: string[];  // 常见误区
  exercises?: Exercise[];     // 练习题
  mermaid?: string;           // Mermaid 图表语法
  diagram_type?: DiagramType; // 图表类型
  echarts_config?: object;    // ECharts 配置（可选）
  resources?: Resource[];     // 参考资料
  difficulty?: Difficulty;    // 难度级别
  mastered?: boolean;         // 用户标记已掌握
  parent_id?: string;         // 父节点 ID（用于布局）
}

// ==========================
// Canvas Action 操作类型
// ==========================

export interface CreateNodeAction {
  op: 'create_node';
  id: string;
  node_type: NodeType;
  title: string;
  position: { x: number; y: number };
  payload: NodePayload;
}

export interface UpdateNodeAction {
  op: 'update_node';
  id: string;
  payload: Partial<NodePayload>;
  title?: string;
}

export interface DeleteNodeAction {
  op: 'delete_node';
  id: string;
}

export interface ConnectAction {
  op: 'connect';
  id?: string;
  from: string;
  to: string;
  label?: string;
}

export interface SetStatusAction {
  op: 'set_status';
  node_id: string;
  status: AgentStatus;
}

export type CanvasAction =
  | CreateNodeAction
  | UpdateNodeAction
  | DeleteNodeAction
  | ConnectAction
  | SetStatusAction;

export interface CanvasPatch {
  type: 'canvas.patch';
  agent_status: AgentStatus;
  triggered_by?: string;  // 触发此次生成的节点 ID
  actions: CanvasAction[];
}

// ==========================
// React Flow 节点数据类型
// ==========================
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface LearningNodeData extends Record<string, any> {
  id: string;
  nodeType: NodeType;
  title: string;
  payload: NodePayload;
  agentStatus?: AgentStatus;
  onExpand?: (nodeId: string, expandType: ExpandType) => void;
  onMastered?: (nodeId: string) => void;
  onDelete?: (nodeId: string) => void;
}

// ==========================
// Agent 请求/响应类型
// ==========================
export interface PlanRequest {
  board_id: string;
  topic: string;
}

export interface ExpandRequest {
  board_id: string;
  node_id: string;
  node_type: NodeType;
  title: string;
  existing_context?: string[];
  expand_type: ExpandType;
}

export interface VisualRequest {
  board_id: string;
  parent_node_id: string;
  concept: string;
  module_title: string;
  explanation?: string;
}

export interface QuizRequest {
  board_id: string;
  parent_node_id: string;
  module_id: string;
  module_title: string;
  explanation?: string;
  difficulty?: Difficulty;
}
