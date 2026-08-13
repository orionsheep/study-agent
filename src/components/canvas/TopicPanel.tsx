'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Plus, BookOpen, Loader2, X, History } from 'lucide-react';
import { useEazo } from '@eazo/sdk/react';
import { request } from '@/lib/api/request';
import { useCanvasStore } from '@/stores/canvasStore';
import { type CanvasPatch } from '@/lib/canvas-protocol';
import { memory } from '@eazo/sdk';

const SUGGESTED_TOPICS = [
  'Transformer 架构',
  '卷积神经网络',
  '强化学习基础',
  '大语言模型原理',
  'React Hooks 深入',
  '数据库索引原理',
  'TCP/IP 协议栈',
  '分布式系统 CAP 定理',
];

interface TopicPanelProps {
  onBoardCreated: (boardId: string) => void;
}

export function TopicPanel({ onBoardCreated }: TopicPanelProps) {
  const [topic, setTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useEazo((s) => s.auth);
  const { applyPatch, setAgentStatus, setBoardId, setBoardTopic, resetCanvas } = useCanvasStore();

  const handleSubmit = async (topicValue: string) => {
    if (!topicValue.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setAgentStatus('planning');
    resetCanvas();

    try {
      const res = await request('/api/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicValue.trim() }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error ?? `请求失败 (${res.status})`);
      }

      const data = (await res.json()) as { board_id: string; patch: CanvasPatch };
      setBoardId(data.board_id);
      setBoardTopic(topicValue.trim());
      applyPatch(data.patch);
      onBoardCreated(data.board_id);

      // 记录用户行为
      memory.reportAction({
        content: `用户创建了学习画布：${topicValue.trim()}`,
        event_type: 'create',
        page: 'canvas',
        metadata: { type: 'create_board', board_id: data.board_id, topic: topicValue.trim() },
      }).catch(() => {});

    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
      setAgentStatus('failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 p-4 gap-4 overflow-y-auto">
      {/* 标题 */}
      <div className="flex items-center gap-2 pt-2">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-500 flex items-center justify-center flex-shrink-0">
          <Sparkles size={16} className="text-white" />
        </div>
        <div>
          <h1 className="font-bold text-gray-900 text-sm leading-tight">学习画布 Agent</h1>
          <p className="text-xs text-gray-400">AI 驱动的知识图谱构建</p>
        </div>
      </div>

      {/* 输入区 */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
          输入学习主题
        </label>
        <div className="relative">
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(topic);
              }
            }}
            placeholder="例如：Transformer 架构、卷积神经网络、React Hooks..."
            className="w-full text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-xl p-3 resize-none focus:outline-none focus:ring-2 focus:ring-violet-300 focus:border-violet-400 placeholder:text-gray-300"
            rows={3}
            disabled={isLoading}
          />
        </div>

        {/* 错误提示 */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg"
            >
              <X size={12} />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* 生成按钮 */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          disabled={!topic.trim() || isLoading}
          onClick={() => handleSubmit(topic)}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-violet-600 to-purple-500 text-white disabled:opacity-40 disabled:cursor-not-allowed shadow-sm hover:shadow-md transition-shadow"
        >
          {isLoading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Agent 规划中...
            </>
          ) : (
            <>
              <Plus size={14} />
              生成学习画布
            </>
          )}
        </motion.button>
      </div>

      {/* 推荐主题 */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">推荐主题</p>
        <div className="grid grid-cols-2 gap-1.5">
          {SUGGESTED_TOPICS.map((t) => (
            <motion.button
              key={t}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setTopic(t);
                handleSubmit(t);
              }}
              disabled={isLoading}
              className="text-xs text-left px-2.5 py-2 bg-gray-50 hover:bg-violet-50 hover:text-violet-700 border border-gray-100 hover:border-violet-200 rounded-lg transition-colors disabled:opacity-40 truncate"
            >
              {t}
            </motion.button>
          ))}
        </div>
      </div>

      {/* 操作说明 */}
      <div className="mt-auto space-y-1.5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">画布操作说明</p>
        {[
          { icon: <BookOpen size={11} />, text: '点击模块节点 → 展开解释/练习/图示' },
          { icon: <Sparkles size={11} />, text: 'Agent 自动将内容写回节点' },
          { icon: <History size={11} />, text: '拖拽节点调整位置，滚轮缩放' },
        ].map((item, i) => (
          <div key={i} className="flex items-start gap-2 text-xs text-gray-400">
            <span className="mt-0.5 text-violet-400 flex-shrink-0">{item.icon}</span>
            <span>{item.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
