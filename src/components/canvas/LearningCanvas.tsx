'use client';

import { useCallback, useEffect, useRef } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useReactFlow,
  ReactFlowProvider,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion } from 'framer-motion';
import { useCanvasStore } from '@/stores/canvasStore';
import { ConceptNode, ModuleNode } from './nodes/ConceptModuleNode';
import { ExplanationNode } from './nodes/ExplanationNode';
import { VisualNode } from './nodes/VisualNode';
import { QuizNode } from './nodes/QuizNode';
import { request } from '@/lib/api/request';
import { type CanvasPatch, type ExpandType } from '@/lib/canvas-protocol';
import { memory } from '@eazo/sdk';
import { AnimatedEdge } from './edges/AnimatedEdge';

const nodeTypes: NodeTypes = {
  concept:     ConceptNode     as unknown as NodeTypes['concept'],
  module:      ModuleNode      as unknown as NodeTypes['module'],
  explanation: ExplanationNode as unknown as NodeTypes['explanation'],
  visual:      VisualNode      as unknown as NodeTypes['visual'],
  quiz:        QuizNode        as unknown as NodeTypes['quiz'],
};

const edgeTypes = { learning: AnimatedEdge, default: AnimatedEdge };

interface LearningCanvasProps {
  boardId: string | null;
  /**
   * 当 boardId 是刚刚由 Agent 新建的（节点已经由 applyPatch 写入内存），
   * 传 true 跳过从数据库重新加载，避免竞态覆盖。
   */
  isNewBoard?: boolean;
}

// ──────────────────────────────────────────────────────────
// 内层组件（必须在 ReactFlowProvider 内才能用 useReactFlow）
// ──────────────────────────────────────────────────────────
function CanvasInner({ boardId, isNewBoard }: LearningCanvasProps) {
  const {
    nodes, edges,
    onNodesChange, onEdgesChange, onConnect,
    setAgentStatus, setPendingNodeId,
    applyPatch, setExpandCallback, loadBoard,
    setSelectedNodeId,
  } = useCanvasStore();

  const { fitView } = useReactFlow();

  // 只执行一次 fitView：第一批节点出现时
  const hasFitRef = useRef(false);
  // 防止 boardId 变化时重复加载
  const loadedBoardIdRef = useRef<string | null>(null);

  // ── 加载已有画布（只在切换到已存在画布时触发，新建画布跳过）
  useEffect(() => {
    if (!boardId) return;
    if (isNewBoard) {
      // 新画布：applyPatch 已经把节点写进内存了，不需要从 DB 再拉
      // 但要重置 fit 标记，让节点出现时触发一次 fitView
      hasFitRef.current = false;
      loadedBoardIdRef.current = boardId;
      return;
    }
    if (loadedBoardIdRef.current === boardId) return; // 已加载过，不重复
    loadedBoardIdRef.current = boardId;
    hasFitRef.current = false;

    request(`/api/boards/${boardId}`)
      .then((res) => res.json())
      .then(({ board }) => {
        if (board) loadBoard(board);
      })
      .catch(console.error);
  }, [boardId, isNewBoard, loadBoard]);

  // ── 节点出现后做一次 fitView
  useEffect(() => {
    if (nodes.length > 0 && !hasFitRef.current) {
      hasFitRef.current = true;
      requestAnimationFrame(() => {
        fitView({ padding: 0.18, duration: 700 });
      });
    }
  }, [nodes.length, fitView]);

  // ── 展开节点（解释/练习/图示）
  const expandNode = useCallback(
    async (nodeId: string, expandType: ExpandType) => {
      const node = useCanvasStore.getState().nodes.find((n) => n.id === nodeId);
      if (!node) return;

      setAgentStatus('generating');
      setPendingNodeId(nodeId);

      try {
        const res = await request('/api/agent/expand', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            board_id: boardId,
            node_id: nodeId,
            node_type: node.data.nodeType,
            title: node.data.title,
            expand_type: expandType,
          }),
        });

        const { patch } = (await res.json()) as { patch: CanvasPatch };
        applyPatch(patch);

        memory.reportAction({
          content: `用户展开节点"${node.data.title}"`,
          event_type: 'update',
          page: 'canvas',
          metadata: { type: 'expand_node', node_id: nodeId, expand_type: expandType, board_id: boardId },
        }).catch(() => {});

      } catch (err) {
        console.error('[expandNode]', err);
        setAgentStatus('failed');
      } finally {
        setPendingNodeId(null);
      }
    },
    [boardId, setAgentStatus, setPendingNodeId, applyPatch]
  );

  useEffect(() => {
    setExpandCallback(expandNode);
  }, [expandNode, setExpandCallback]);

  return (
    <div className="relative w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_e, node) => setSelectedNodeId(node.id)}
        onPaneClick={() => setSelectedNodeId(null)}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        minZoom={0.08}
        maxZoom={2.5}
        className="bg-transparent"
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={28} size={1.2} color="rgba(139,92,246,0.25)" />
        <Controls className="!bg-transparent !border-0 !shadow-none" showInteractive={false} style={{ background: "rgba(255,255,255,0.07)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 14, boxShadow: "0 4px 20px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)" }} />
        <MiniMap
          className="!bottom-4 !right-4 !rounded-2xl !border-0"
          nodeColor={(n) => {
            const c: Record<string, string> = {
              concept: '#7c3aed', module: '#3b82f6',
              explanation: '#22c55e', visual: '#f97316', quiz: '#ec4899',
            };
            return c[n.type ?? ''] ?? '#94a3b8';
          }}
          maskColor="rgba(13,10,20,0.6)" style={{ background: "rgba(255,255,255,0.07)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, boxShadow: "0 4px 20px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)" }}
        />
      </ReactFlow>

      {nodes.length === 0 && !boardId && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
        >
          <div className="text-5xl mb-4 opacity-20 select-none">✦</div>
          <p className="text-gray-400 text-sm">在左侧输入学习主题，Agent 将在这里构建你的知识画布</p>
        </motion.div>
      )}
    </div>
  );
}

// ── 外层包裹 ReactFlowProvider
export function LearningCanvas(props: LearningCanvasProps) {
  return (
    <ReactFlowProvider>
      <CanvasInner {...props} />
    </ReactFlowProvider>
  );
}
