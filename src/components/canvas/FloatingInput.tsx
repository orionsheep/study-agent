'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Paperclip, X, Loader2, FileText, Image, Music, FileType2 } from 'lucide-react';
import { request } from '@/lib/api/request';
import { useCanvasStore } from '@/stores/canvasStore';
import { type CanvasPatch, type ExpandType } from '@/lib/canvas-protocol';
import { emitMessage } from './FloatingChatPanel';
import { memory } from '@eazo/sdk';

const SUGGESTED = [
  'Transformer 架构', '卷积神经网络', '强化学习基础',
  '大语言模型原理', 'React Hooks 深入', '数据库索引原理',
];

interface FloatingInputProps {
  onBoardCreated: (id: string) => void;
  onSwitchBoard: (id: string | null) => void;
  boardId: string | null;
}

function FileIcon({ type, size = 14 }: { type: string; size?: number }) {
  if (type === 'image') return <Image size={size} className="text-blue-400" />;
  if (type === 'audio') return <Music size={size} className="text-purple-400" />;
  if (type === 'pdf')   return <FileText size={size} className="text-red-400" />;
  if (type === 'word')  return <FileType2 size={size} className="text-blue-500" />;
  return <Paperclip size={size} className="text-white/40" />;
}

export function FloatingInput({ onBoardCreated, onSwitchBoard, boardId }: FloatingInputProps) {
  const [inputText, setInputText]       = useState('');
  const [pendingFile, setPendingFile]   = useState<File | null>(null);
  const [isLoading, setIsLoading]       = useState(false);
  const [isInitializing, setIsInit]     = useState(false);
  const [showSuggestions, setShowSug]   = useState(true);
  const [focused, setFocused]           = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    applyPatch, setAgentStatus, setBoardId, setBoardTopic,
    resetCanvas, selectedNodeId, nodes,
    setAgentSteps, updateAgentStep, clearAgentSteps,
  } = useCanvasStore();

  // 自动调整高度
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 100) + 'px';
  }, [inputText]);

  // 获取选中节点信息
  const selectedNode = selectedNodeId
    ? nodes.find(n => n.id === selectedNodeId)
    : null;

  const initializeBoard = async (topic: string) => {
    setIsInit(true);
    setAgentStatus('planning');
    resetCanvas();
    setShowSug(false);

    const steps = [
      { id: 's1', label: `分析主题：${topic}`,      status: 'running' as const },
      { id: 's2', label: '拆解 5-8 个学习模块',     status: 'pending' as const },
      { id: 's3', label: '生成关键知识点',           status: 'pending' as const },
      { id: 's4', label: '计算圆形布局坐标',         status: 'pending' as const },
      { id: 's5', label: '写入画布节点',             status: 'pending' as const },
    ];
    setAgentSteps(steps);

    // 发出 planning 消息
    emitMessage({ id: 'plan-' + Date.now(), role: 'agent', content: `正在为「${topic}」规划学习结构...`, createdAt: new Date().toISOString() });

    try {
      await new Promise(r => setTimeout(r, 400));
      updateAgentStep('s1', { status: 'done' });
      updateAgentStep('s2', { status: 'running', detail: '调用 Planner Agent...' });

      const res = await request('/api/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? '规划失败');
      const data = await res.json() as { board_id: string; patch: CanvasPatch };

      updateAgentStep('s2', { status: 'done' });
      updateAgentStep('s3', { status: 'running' });
      await new Promise(r => setTimeout(r, 200));
      updateAgentStep('s3', { status: 'done' });
      updateAgentStep('s4', { status: 'running' });
      await new Promise(r => setTimeout(r, 150));
      updateAgentStep('s4', { status: 'done' });
      updateAgentStep('s5', { status: 'running' });

      setBoardId(data.board_id);
      setBoardTopic(topic);
      applyPatch(data.patch);
      onBoardCreated(data.board_id);
      updateAgentStep('s5', { status: 'done' });

      const nodeCount = data.patch.actions.filter(a => a.op === 'create_node').length;
      emitMessage({
        id: 'init-done-' + Date.now(), role: 'agent',
        content: `已为「${topic}」生成画布，包含 ${nodeCount} 个模块节点。\n\n点击节点选中后可继续追问，或直接输入下一个问题。`,
        patchSummary: `新增 ${nodeCount} 个节点`,
        createdAt: new Date().toISOString(),
      });

      setTimeout(() => { clearAgentSteps(); setAgentStatus('idle'); }, 2500);
      memory.reportAction({ content: `创建学习画布：${topic}`, event_type: 'create', page: 'canvas', metadata: { type: 'create_board', board_id: data.board_id, topic } }).catch(() => {});
    } catch (err) {
      steps.forEach(s => updateAgentStep(s.id, { status: 'failed' }));
      emitMessage({ id: 'err-' + Date.now(), role: 'agent', content: `规划失败：${err instanceof Error ? err.message : '未知错误'}，请重试。`, createdAt: new Date().toISOString() });
      setAgentStatus('failed');
    } finally {
      setIsInit(false);
    }
  };

  const sendMessage = async (text?: string) => {
    const msg = (text ?? inputText).trim();
    if ((!msg && !pendingFile) || isLoading) return;

    if (!boardId) {
      if (msg) { setInputText(''); await initializeBoard(msg); }
      return;
    }

    emitMessage({ id: 'u-' + Date.now(), role: 'user', content: msg + (pendingFile ? ` [${pendingFile.name}]` : ''), attachName: pendingFile?.name, createdAt: new Date().toISOString() });
    setInputText('');
    setPendingFile(null);
    setIsLoading(true);
    setAgentStatus('generating');

    const thinkId = 'th-' + Date.now();
    emitMessage({ id: thinkId, role: 'agent', content: '__thinking__', createdAt: new Date().toISOString() });

    // Chat 步骤
    const steps = [
      { id: 'c1', label: pendingFile ? '解析上传文件' : '理解用户意图', status: 'running' as const },
      { id: 'c2', label: '读取画布上下文', status: 'pending' as const },
      { id: 'c3', label: '调用 Agent 生成内容', status: 'pending' as const },
      { id: 'c4', label: '写回画布节点', status: 'pending' as const },
    ];
    setAgentSteps(steps);

    try {
      await new Promise(r => setTimeout(r, 300));
      updateAgentStep('c1', { status: 'done' });
      updateAgentStep('c2', { status: 'running' });
      await new Promise(r => setTimeout(r, 200));
      updateAgentStep('c2', { status: 'done' });
      updateAgentStep('c3', { status: 'running', detail: '调用 ReAct Agent...' });

      const formData = new FormData();
      formData.append('board_id', boardId);
      formData.append('message', msg);
      if (pendingFile) formData.append('file', pendingFile);
      if (selectedNodeId) {
        formData.append('selected_node_id', selectedNodeId);
        const sn = nodes.find(n => n.id === selectedNodeId);
        if (sn) { formData.append('selected_node_title', sn.data.title); formData.append('selected_node_type', sn.data.nodeType); }
      }

      const res = await request('/api/agent/chat', { method: 'POST', body: formData });
      if (!res.ok) throw new Error((await res.json()).error ?? '请求失败');
      const data = await res.json() as { patch: CanvasPatch; reply: string; nodes_created: number };

      updateAgentStep('c3', { status: 'done' });
      updateAgentStep('c4', { status: 'running' });
      applyPatch(data.patch);
      updateAgentStep('c4', { status: 'done' });

      // 替换 thinking 消息
      window.dispatchEvent(new CustomEvent('lc:replace', { detail: { id: thinkId, content: data.reply, patchSummary: data.nodes_created > 0 ? `新增 ${data.nodes_created} 个节点` : undefined } }));

      setTimeout(() => { clearAgentSteps(); setAgentStatus('idle'); }, 2000);
      memory.reportAction({ content: `追问：${msg.slice(0, 80)}`, event_type: 'update', page: 'canvas', metadata: { type: 'chat_message', board_id: boardId } }).catch(() => {});
    } catch (err) {
      useCanvasStore.getState().agentSteps.forEach(s => { if (s.status !== 'done') updateAgentStep(s.id, { status: 'failed' }); });
      window.dispatchEvent(new CustomEvent('lc:replace', { detail: { id: thinkId, content: `生成失败：${err instanceof Error ? err.message : '请重试'}` } }));
      setAgentStatus('failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* 选中节点操作条 */}
      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="glass-pill px-3 py-2 flex items-center gap-2 mx-2"
          >
            <span className="text-xs text-violet-300 flex-1 truncate">
              已选中：<span className="text-white font-medium">{selectedNode.data.title}</span>
            </span>
            <div className="flex gap-1">
              {[
                { label: '解释', expand: 'explanation' as ExpandType },
                { label: '练习', expand: 'quiz' as ExpandType },
                { label: '图示', expand: 'visual' as ExpandType },
              ].map(btn => (
                <motion.button
                  key={btn.label}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => { setInputText(`对「${selectedNode.data.title}」${btn.label === '解释' ? '详细解释一下' : btn.label === '练习' ? '生成练习题' : '生成图示'}`); textareaRef.current?.focus(); }}
                  className="text-xs px-2 py-0.5 rounded-full bg-white/10 hover:bg-violet-500/30 text-white/70 hover:text-white transition-colors"
                >
                  {btn.label}
                </motion.button>
              ))}
            </div>
            <button onClick={() => useCanvasStore.getState().setSelectedNodeId(null)} className="text-white/30 hover:text-white/60">
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 建议主题（初始状态） */}
      <AnimatePresence>
        {showSuggestions && !boardId && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="grid grid-cols-3 gap-1.5 px-1"
          >
            {SUGGESTED.map((t, i) => (
              <motion.button
                key={t}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => sendMessage(t)}
                disabled={isInitializing}
                className="glass-pill text-xs text-white/60 hover:text-white px-2 py-1.5 truncate transition-colors disabled:opacity-30"
              >
                {t}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 待上传文件预览 */}
      <AnimatePresence>
        {pendingFile && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            className="glass-pill flex items-center gap-2 px-3 py-1.5 mx-1"
          >
            <FileIcon type={detectType(pendingFile)} size={12} />
            <span className="text-xs text-violet-300 truncate flex-1">{pendingFile.name}</span>
            <button onClick={() => setPendingFile(null)} className="text-white/30 hover:text-white/60"><X size={11} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 主输入框 */}
      <div className={`glass-input flex items-end gap-2 px-3 py-2.5`}>
        {/* 附件按钮 */}
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={() => fileInputRef.current?.click()}
          className="flex-shrink-0 p-1.5 rounded-full text-white/40 hover:text-white/80 hover:bg-white/10 transition-colors mb-0.5"
          title="上传文件（图片/音频/PDF/Word/ZIP/SRT...）"
        >
          <Paperclip size={15} />
        </motion.button>
        <input ref={fileInputRef} type="file" className="hidden"
          accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.txt,.md,.csv,.json,.srt,.zip,.html"
          onChange={e => { const f = e.target.files?.[0]; if (f) setPendingFile(f); e.target.value = ''; }}
        />

        {/* 文本输入 */}
        <textarea
          ref={textareaRef}
          value={inputText}
          onChange={e => setInputText(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={boardId ? (selectedNode ? `对「${selectedNode.data.title}」追问...` : '继续追问，或上传文件...') : '输入学习主题，开始构建知识画布...'}
          className="flex-1 text-sm bg-transparent resize-none focus:outline-none text-white placeholder:text-white/25 leading-relaxed max-h-24"
          rows={1}
          disabled={isLoading || isInitializing}
        />

        {/* 发送按钮 */}
        <motion.button
          whileTap={{ scale: 0.88 }}
          animate={isLoading || isInitializing ? { opacity: 0.5 } : { opacity: 1 }}
          onClick={() => sendMessage()}
          disabled={(!inputText.trim() && !pendingFile) || isLoading || isInitializing}
          className="flex-shrink-0 w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-500 disabled:opacity-30 flex items-center justify-center transition-colors mb-0.5"
        >
          {isLoading || isInitializing
            ? <Loader2 size={14} className="text-white animate-spin" />
            : <Send size={14} className="text-white" />
          }
        </motion.button>
      </div>

      <p className="text-center text-xs text-white/20 mt-0.5">
        Enter 发送 · Shift+Enter 换行 · 支持图片、音频、PDF、Word、ZIP、SRT
      </p>
    </div>
  );
}

function detectType(file: File): string {
  const n = file.name.toLowerCase();
  const m = file.type.toLowerCase();
  if (m.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/.test(n)) return 'image';
  if (m.startsWith('audio/') || /\.(mp3|wav|m4a|ogg)$/.test(n)) return 'audio';
  if (n.endsWith('.pdf')) return 'pdf';
  if (/\.(docx?|doc)$/.test(n)) return 'word';
  return 'file';
}
