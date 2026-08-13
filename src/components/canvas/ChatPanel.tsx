'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Send, Paperclip, X, Loader2, FileText, Image,
  Music, FileType2, Plus, BookOpen,
} from 'lucide-react';
import { request } from '@/lib/api/request';
import { AgentStepsPanel } from './AgentStatusBar';
import { useCanvasStore } from '@/stores/canvasStore';
import { type CanvasPatch } from '@/lib/canvas-protocol';
import { memory } from '@eazo/sdk';

// ────────────────────────────────────────────
// 类型定义
// ────────────────────────────────────────────
interface Message {
  id: string;
  role: 'user' | 'agent';
  content: string;
  attachName?: string;
  attachType?: string;
  patchSummary?: string;
  createdAt: string;
}

interface ChatPanelProps {
  onBoardCreated: (boardId: string) => void;
  onSwitchBoard?: (boardId: string) => void;
}

const SUGGESTED_TOPICS = [
  'Transformer 架构', '卷积神经网络', '强化学习基础',
  '大语言模型原理', 'React Hooks 深入', '数据库索引原理',
];

// 文件类型图标
function FileIcon({ type, size = 14 }: { type: string; size?: number }) {
  if (type === 'image') return <Image size={size} className="text-blue-500" />;
  if (type === 'audio') return <Music size={size} className="text-purple-500" />;
  if (type === 'pdf') return <FileText size={size} className="text-red-500" />;
  if (type === 'word') return <FileType2 size={size} className="text-blue-600" />;
  return <Paperclip size={size} className="text-gray-400" />;
}

// ────────────────────────────────────────────
// 主组件
// ────────────────────────────────────────────
export function ChatPanel({ onBoardCreated, onSwitchBoard }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    applyPatch, setAgentStatus, setBoardId, setBoardTopic,
    resetCanvas, boardId, boardTopic, nodes, selectedNodeId, setSelectedNodeId,
    setAgentSteps, pushAgentStep, updateAgentStep, clearAgentSteps,
  } = useCanvasStore();

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // 自动调整 textarea 高度
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  }, [inputText]);

  // 初始化画布（输入主题时创建 board + 调 planner）
  const initializeBoard = async (topic: string) => {
    setIsInitializing(true);
    setAgentStatus('planning');
    resetCanvas();
    clearAgentSteps();

    // 初始化步骤列表
    const steps = [
      { id: 's1', label: `分析主题：${topic}`,       status: 'running' as const },
      { id: 's2', label: '拆解学习模块（5-8个）',    status: 'pending' as const },
      { id: 's3', label: '为每个模块生成关键点',      status: 'pending' as const },
      { id: 's4', label: '计算节点布局',              status: 'pending' as const },
      { id: 's5', label: '写入画布',                  status: 'pending' as const },
    ];
    setAgentSteps(steps);

    setMessages([{
      id: 'planning-' + Date.now(),
      role: 'agent',
      content: `正在为「${topic}」规划学习结构...`,
      createdAt: new Date().toISOString(),
    }]);

    try {
      // 步骤 s1 → s2
      await delay(400);
      updateAgentStep('s1', { status: 'done' });
      updateAgentStep('s2', { status: 'running', detail: '调用 Planner Agent...' });

      const res = await request('/api/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });

      if (!res.ok) throw new Error((await res.json()).error ?? '规划失败');
      const data = await res.json() as { board_id: string; patch: CanvasPatch };

      // 步骤 s2 → s3
      updateAgentStep('s2', { status: 'done' });
      updateAgentStep('s3', { status: 'running', detail: '生成关键知识点...' });
      await delay(300);

      // 步骤 s3 → s4
      updateAgentStep('s3', { status: 'done' });
      updateAgentStep('s4', { status: 'running', detail: '计算圆形布局...' });
      await delay(200);

      // 步骤 s4 → s5
      updateAgentStep('s4', { status: 'done' });
      updateAgentStep('s5', { status: 'running', detail: '节点写入画布...' });

      setBoardId(data.board_id);
      setBoardTopic(topic);
      applyPatch(data.patch);
      onBoardCreated(data.board_id);

      updateAgentStep('s5', { status: 'done' });

      const nodeCount = data.patch.actions.filter((a) => a.op === 'create_node').length;
      setAgentStatus('done');

      // 替换 planning 消息为完成消息
      setMessages([{
        id: 'init-' + Date.now(),
        role: 'agent',
        content: `已为「${topic}」生成学习画布，包含 ${nodeCount} 个模块节点。\n\n你可以继续问我：\n• 深入某个模块（例如：详细解释 Self-Attention）\n• 上传相关文件让我分析\n• 追问某个概念\n• 生成练习题或图示`,
        patchSummary: `初始化 ${nodeCount} 个模块`,
        createdAt: new Date().toISOString(),
      }]);

      setShowSuggestions(false);

      // 2 秒后清空步骤面板
      setTimeout(() => { clearAgentSteps(); setAgentStatus('idle'); }, 2000);

      memory.reportAction({
        content: `用户创建学习画布：${topic}`,
        event_type: 'create',
        page: 'canvas',
        metadata: { type: 'create_board', board_id: data.board_id, topic },
      }).catch(() => {});

    } catch (err) {
      steps.forEach((s) => updateAgentStep(s.id, { status: 'failed' }));
      setMessages([{
        id: 'err-' + Date.now(),
        role: 'agent',
        content: `规划失败：${err instanceof Error ? err.message : '未知错误'}。请重试。`,
        createdAt: new Date().toISOString(),
      }]);
      setAgentStatus('failed');
    } finally {
      setIsInitializing(false);
    }
  };

  // 发送多轮对话消息
  const sendMessage = async (text?: string) => {
    const msg = (text ?? inputText).trim();
    if ((!msg && !pendingFile) || isLoading) return;
    if (!boardId) {
      // 没有画布时，把第一条消息当作主题初始化
      if (msg) {
        setInputText('');
        await initializeBoard(msg);
      }
      return;
    }

    const userMsg: Message = {
      id: 'user-' + Date.now(),
      role: 'user',
      content: msg + (pendingFile ? ` [${pendingFile.name}]` : ''),
      attachName: pendingFile?.name,
      attachType: pendingFile ? detectAttachType(pendingFile) : undefined,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setPendingFile(null);
    setIsLoading(true);
    setAgentStatus('generating');
    clearAgentSteps();

    // 步骤：多轮对话
    const hasFile = !!pendingFile;
    const chatSteps = [
      ...(hasFile ? [{ id: 'c0', label: '解析上传的文件', status: 'running' as const }] : []),
      { id: 'c1', label: '理解你的问题', status: hasFile ? 'pending' as const : 'running' as const },
      { id: 'c2', label: '读取画布已有内容', status: 'pending' as const },
      { id: 'c3', label: '调用 Agent 生成回复', status: 'pending' as const },
      { id: 'c4', label: '写回画布节点', status: 'pending' as const },
    ];
    setAgentSteps(chatSteps);

    // 加入 thinking 消息
    const thinkingId = 'thinking-' + Date.now();
    setMessages((prev) => [...prev, {
      id: thinkingId,
      role: 'agent',
      content: '__thinking__',
      createdAt: new Date().toISOString(),
    }]);

    try {
      // 文件解析阶段（如果有文件）
      if (hasFile) {
        await delay(300);
        updateAgentStep('c0', { status: 'done' });
        updateAgentStep('c1', { status: 'running', detail: '理解问题上下文...' });
      }
      await delay(250);
      updateAgentStep('c1', { status: 'done' });
      updateAgentStep('c2', { status: 'running', detail: '读取节点内容...' });
      await delay(200);
      updateAgentStep('c2', { status: 'done' });
      updateAgentStep('c3', { status: 'running', detail: '调用 Qwen2.5-72B...' });

      const formData = new FormData();
      formData.append('board_id', boardId);
      formData.append('message', msg);
      // 把当前选中节点信息作为 agent 上下文注入
      if (selectedNodeId) {
        const selNode = useCanvasStore.getState().nodes.find((n) => n.id === selectedNodeId);
        if (selNode) {
          formData.append('selected_node_id', selectedNodeId);
          formData.append('selected_node_title', selNode.data.title);
          formData.append('selected_node_type', selNode.data.nodeType);
        }
      }
      if (pendingFile) formData.append('file', pendingFile);

      const res = await request('/api/agent/chat', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error((await res.json()).error ?? '请求失败');
      const data = await res.json() as {
        patch: CanvasPatch;
        reply: string;
        message_id: string;
        nodes_created: number;
      };

      applyPatch(data.patch);

      // 步骤完成
      updateAgentStep('c3', { status: 'done' });
      updateAgentStep('c4', { status: 'running', detail: `写入 ${data.nodes_created} 个节点...` });
      await delay(200);
      updateAgentStep('c4', { status: 'done' });
      setAgentStatus('done');
      setTimeout(() => { clearAgentSteps(); setAgentStatus('idle'); }, 2000);

      // 替换 thinking 消息为真实回复
      setMessages((prev) => prev.map((m) =>
        m.id === thinkingId
          ? {
              ...m,
              content: data.reply,
              patchSummary: data.nodes_created > 0 ? `新增 ${data.nodes_created} 个节点` : undefined,
            }
          : m
      ));

      memory.reportAction({
        content: `用户追问：${msg.slice(0, 80)}`,
        event_type: 'update',
        page: 'canvas',
        metadata: { type: 'chat_message', board_id: boardId },
      }).catch(() => {});

    } catch (err) {
      // 把所有 pending/running 步骤标记为失败
      useCanvasStore.getState().agentSteps.forEach((s) => {
        if (s.status !== 'done') updateAgentStep(s.id, { status: 'failed' });
      });
      setMessages((prev) => prev.map((m) =>
        m.id === thinkingId
          ? { ...m, content: `生成失败：${err instanceof Error ? err.message : '请重试'}` }
          : m
      ));
      setAgentStatus('failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPendingFile(file);
    e.target.value = ''; // reset
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const hasCanvas = !!boardId;

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-100" style={{ minWidth: 0 }}>
      {/* 顶栏 */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-gray-100 flex-shrink-0">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-purple-500 flex items-center justify-center flex-shrink-0">
          <Sparkles size={13} className="text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="font-semibold text-gray-900 text-sm leading-tight truncate">
            {boardTopic ?? '学习画布 Agent'}
          </h1>
          <p className="text-xs text-gray-400 leading-tight">
            {hasCanvas ? `${nodes.length} 个节点` : '输入主题开始学习'}
          </p>
        </div>
        {hasCanvas && (
          <button
            className="ml-auto text-xs text-gray-400 hover:text-violet-600 flex items-center gap-1 flex-shrink-0"
            onClick={() => {
              resetCanvas();
              setMessages([]);
              setShowSuggestions(true);
              clearAgentSteps();
              // 通知 page.tsx 清空画布引用（不是已有画布，不需要加载）
              onSwitchBoard?.('');
            }}
          >
            <Plus size={12} /> 新画布
          </button>
        )}
      </div>

      {/* Agent 步骤进度面板 — 显示在消息列表上方 */}
      <AgentStepsPanel />

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 min-h-0">
        {/* 初始状态 */}
        {!hasCanvas && showSuggestions && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <p className="text-xs text-gray-400 mb-2 text-center mt-2">输入学习主题，Agent 将为你构建画布</p>
            <div className="grid grid-cols-2 gap-1.5">
              {SUGGESTED_TOPICS.map((t) => (
                <motion.button
                  key={t}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { setInputText(t); sendMessage(t); }}
                  disabled={isInitializing}
                  className="text-xs text-left px-2 py-1.5 bg-gray-50 hover:bg-violet-50 hover:text-violet-700 border border-gray-100 hover:border-violet-200 rounded-lg transition-colors disabled:opacity-40 truncate"
                >
                  {t}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        {/* 消息气泡 */}
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* 选中节点操作条 */}
      <AnimatePresence>
        {selectedNodeId && hasCanvas && (() => {
          const selNode = nodes.find((n) => n.id === selectedNodeId);
          if (!selNode) return null;
          const nodeTypeLabels: Record<string, string> = {
            concept: '核心概念', module: '学习模块',
            explanation: '解释节点', visual: '图示节点', quiz: '练习节点',
          };
          const quickActions = selNode.data.nodeType === 'module' ? [
            { label: '展开解释', msg: `请详细解释「${selNode.data.title}」这个模块的核心原理和示例` },
            { label: '生成练习', msg: `请为「${selNode.data.title}」生成3道练习题` },
            { label: '生成图示', msg: `请用 Mermaid 图表展示「${selNode.data.title}」的结构或流程` },
          ] : selNode.data.nodeType === 'concept' ? [
            { label: '深入某个方向', msg: `请对「${selNode.data.title}」进行更深层的拓展` },
            { label: '生成总结', msg: `请总结「${selNode.data.title}」的核心要点` },
          ] : [
            { label: '追问细节', msg: `请进一步解释「${selNode.data.title}」中的关键细节` },
            { label: '换个角度', msg: `请从不同角度重新解释「${selNode.data.title}」` },
          ];

          return (
            <motion.div
              key="selected-node-bar"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-gray-100 bg-gradient-to-b from-violet-50/60 to-white px-3 py-2 overflow-hidden"
            >
              {/* 选中节点标签 */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-violet-500 flex-shrink-0" />
                  <span className="text-xs text-gray-400 flex-shrink-0">已选中</span>
                  <span className="text-xs font-semibold text-violet-700 truncate">{selNode.data.title}</span>
                  <span className="text-xs text-gray-400 flex-shrink-0">({nodeTypeLabels[selNode.data.nodeType] ?? selNode.data.nodeType})</span>
                </div>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="text-gray-300 hover:text-gray-500 flex-shrink-0 ml-1"
                >
                  <X size={12} />
                </button>
              </div>
              {/* 快捷操作按钮 */}
              <div className="flex gap-1.5 flex-wrap">
                {quickActions.map((action) => (
                  <motion.button
                    key={action.label}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setInputText(action.msg);
                      // 自动聚焦输入框
                      setTimeout(() => textareaRef.current?.focus(), 50);
                    }}
                    className="text-xs px-2 py-1 rounded-lg bg-white border border-violet-200 text-violet-700 hover:bg-violet-50 hover:border-violet-400 transition-colors shadow-sm"
                  >
                    {action.label}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* 输入区 */}
      <div className="flex-shrink-0 border-t border-gray-100 p-2">
        {/* 待上传文件预览 */}
        <AnimatePresence>
          {pendingFile && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex items-center gap-2 px-2 py-1.5 mb-1.5 bg-violet-50 rounded-lg border border-violet-100"
            >
              <FileIcon type={detectAttachType(pendingFile)} size={13} />
              <span className="text-xs text-violet-700 truncate flex-1">{pendingFile.name}</span>
              <button onClick={() => setPendingFile(null)} className="text-violet-400 hover:text-violet-700 flex-shrink-0">
                <X size={12} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-end gap-1.5 bg-gray-50 rounded-xl border border-gray-200 focus-within:border-violet-300 focus-within:bg-white transition-colors px-2 py-1.5">
          {/* 附件按钮 */}
          <button
            className="flex-shrink-0 p-1 text-gray-400 hover:text-violet-600 rounded transition-colors mb-0.5"
            onClick={() => fileInputRef.current?.click()}
            title="上传文件（图片/音频/PDF/Word）"
          >
            <Paperclip size={15} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,audio/*,.pdf,.doc,.docx,.txt,.md"
            onChange={handleFileSelect}
          />

          {/* 文本输入 */}
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={hasCanvas ? '继续追问，或上传文件分析...' : '输入学习主题...'}
            className="flex-1 text-sm bg-transparent resize-none focus:outline-none text-gray-800 placeholder:text-gray-300 leading-relaxed"
            rows={1}
            disabled={isLoading || isInitializing}
          />

          {/* 发送按钮 */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => sendMessage()}
            disabled={(!inputText.trim() && !pendingFile) || isLoading || isInitializing}
            className="flex-shrink-0 p-1.5 rounded-lg bg-violet-600 text-white disabled:opacity-30 disabled:cursor-not-allowed transition-opacity mb-0.5"
          >
            {isLoading || isInitializing
              ? <Loader2 size={14} className="animate-spin" />
              : <Send size={14} />
            }
          </motion.button>
        </div>

        <p className="text-center text-xs text-gray-300 mt-1.5">
          Enter 发送 · Shift+Enter 换行 · 支持图片、音频、PDF、Word
        </p>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────
// 消息气泡子组件
// ────────────────────────────────────────────
function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';
  const isThinking = msg.content === '__thinking__';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && (
        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0 mt-0.5 mr-1.5">
          <Sparkles size={10} className="text-white" />
        </div>
      )}

      <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div
          className={`rounded-2xl px-3 py-2 text-xs leading-relaxed ${
            isUser
              ? 'bg-violet-600 text-white rounded-tr-sm'
              : 'bg-gray-100 text-gray-800 rounded-tl-sm'
          }`}
        >
          {isThinking ? (
            <div className="flex items-center gap-1.5">
              <Loader2 size={11} className="animate-spin text-gray-400" />
              <span className="text-gray-400">Agent 思考中...</span>
            </div>
          ) : (
            <p className="whitespace-pre-wrap">{msg.content}</p>
          )}
        </div>

        {/* 附件标签 */}
        {msg.attachName && (
          <div className="flex items-center gap-1 px-1.5">
            <FileIcon type={msg.attachType ?? 'unknown'} size={10} />
            <span className="text-xs text-gray-400 truncate max-w-[140px]">{msg.attachName}</span>
          </div>
        )}

        {/* Agent 节点摘要 */}
        {msg.patchSummary && !isThinking && (
          <div className="flex items-center gap-1 px-1.5">
            <BookOpen size={10} className="text-violet-400" />
            <span className="text-xs text-violet-500">{msg.patchSummary}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ────────────────────────────────────────────
// 工具函数
// ────────────────────────────────────────────
const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function detectAttachType(file: File): string {
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();
  if (mime.startsWith('image/') || /\.(png|jpg|jpeg|gif|webp)$/.test(name)) return 'image';
  if (mime.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|webm)$/.test(name)) return 'audio';
  if (name.endsWith('.pdf')) return 'pdf';
  if (name.endsWith('.docx') || name.endsWith('.doc')) return 'word';
  return 'file';
}
