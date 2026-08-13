'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Loader2, CheckCircle2, XCircle, ChevronDown } from 'lucide-react';
import { useCanvasStore } from '@/stores/canvasStore';

export interface ChatMessage {
  id: string;
  role: 'user' | 'agent';
  content: string;
  attachName?: string;
  patchSummary?: string;
  createdAt: string;
}

export function emitMessage(msg: ChatMessage) {
  if (typeof window !== 'undefined')
    window.dispatchEvent(new CustomEvent('lc:message', { detail: msg }));
}

function StepDot({ status }: { status: string }) {
  if (status === 'running') return <Loader2 size={10} className="text-violet-400 animate-spin flex-shrink-0" />;
  if (status === 'done')    return <CheckCircle2 size={10} className="text-emerald-400 flex-shrink-0" />;
  if (status === 'failed')  return <XCircle size={10} className="text-red-400 flex-shrink-0" />;
  return <div className="w-1.5 h-1.5 rounded-full bg-white/15 flex-shrink-0" />;
}

interface FloatingChatPanelProps {
  onBoardCreated: (boardId: string) => void;
  onSwitchBoard: (boardId: string | null) => void;
}

export function FloatingChatPanel({ onBoardCreated, onSwitchBoard }: FloatingChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { agentSteps, boardTopic, nodes, agentStatus } = useCanvasStore();

  // 监听消息事件
  useEffect(() => {
    const onMsg = (e: Event) => setMessages(prev => [...prev, (e as CustomEvent).detail as ChatMessage]);
    const onReplace = (e: Event) => {
      const { id, content, patchSummary } = (e as CustomEvent).detail as { id: string; content: string; patchSummary?: string };
      setMessages(prev => prev.map(m => m.id === id ? { ...m, content, patchSummary } : m));
    };
    window.addEventListener('lc:message', onMsg);
    window.addEventListener('lc:replace', onReplace);
    return () => { window.removeEventListener('lc:message', onMsg); window.removeEventListener('lc:replace', onReplace); };
  }, []);

  useEffect(() => {
    if (historyOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, historyOpen]);

  const isWorking = agentStatus === 'planning' || agentStatus === 'generating';
  const isDone    = agentStatus === 'done';
  const isFailed  = agentStatus === 'failed';

  // 完成后的摘要
  const lastDoneMsg = [...messages].reverse().find(m => m.role === 'agent' && m.content !== '__thinking__');
  const summary = lastDoneMsg?.patchSummary ?? (isDone ? '已完成' : null);

  // 活跃步骤（只显示 running/done/failed，不显示 pending）
  const activeSteps = agentSteps.filter(s => s.status !== 'pending');

  return (
    <div className="flex flex-col gap-2 pointer-events-auto">

      {/* ── Agent 状态条：动态收缩 ─────────────────── */}
      <AnimatePresence mode="wait">
        {isWorking && activeSteps.length > 0 ? (
          // 工作中：展开显示步骤列表
          <motion.div key="working"
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="rounded-2xl overflow-hidden"
            style={{ background: 'rgba(15,10,32,0.88)', backdropFilter: 'blur(24px)', border: '1px solid rgba(139,92,246,0.25)', boxShadow: '0 4px 20px rgba(0,0,0,0.45)' }}
          >
            {/* 标题行 */}
            <div className="flex items-center gap-2 px-3 py-2 border-b border-violet-500/15">
              <div className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
              <span className="text-xs font-medium text-violet-300">Agent 工作中</span>
            </div>
            {/* 步骤 */}
            <div className="px-3 py-2 space-y-1.5">
              {activeSteps.map((step, i) => (
                <motion.div key={step.id}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-2">
                  <StepDot status={step.status} />
                  <span className="text-xs truncate"
                        style={{ color: step.status === 'running' ? '#c4b5fd' : step.status === 'done' ? 'rgba(255,255,255,0.45)' : step.status === 'failed' ? '#f87171' : 'rgba(255,255,255,0.25)' }}>
                    {step.label}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ) : (isDone || isFailed) && summary ? (
          // 完成：折叠成小胶囊摘要
          <motion.div key="done"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full self-start"
            style={{ background: isFailed ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.12)', border: `1px solid ${isFailed ? 'rgba(239,68,68,0.25)' : 'rgba(34,197,94,0.25)'}`, backdropFilter: 'blur(16px)' }}
          >
            {isFailed
              ? <XCircle size={11} className="text-red-400" />
              : <CheckCircle2 size={11} className="text-emerald-400" />}
            <span className="text-xs" style={{ color: isFailed ? '#f87171' : '#4ade80' }}>
              {summary}
            </span>
          </motion.div>
        ) : boardTopic ? (
          // 空闲有画布：极小状态点
          <motion.div key="idle"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full self-start"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(16px)' }}
          >
            <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
              <circle cx="6" cy="6" r="2" fill="#a78bfa"/>
              <path d="M6 1 A5 5 0 0 1 11 6" stroke="#a78bfa" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
              <path d="M11 6 A5 5 0 0 1 1 6" stroke="#a78bfa" strokeOpacity="0.45" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
            </svg>
            <span className="text-xs text-white/35 truncate max-w-[160px]">{boardTopic}</span>
            <span className="text-xs text-white/20">· {nodes.length}节点</span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ── 对话历史：可折叠 ───────────────────────── */}
      {messages.filter(m => m.content !== '__thinking__').length > 0 && (
        <div className="rounded-2xl overflow-hidden"
             style={{ background: 'rgba(15,10,32,0.82)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 4px 20px rgba(0,0,0,0.4)' }}>
          {/* 折叠头 */}
          <button
            className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/5 transition-colors"
            onClick={() => setHistoryOpen(o => !o)}
          >
            <div className="flex items-center gap-2">
              <BookOpen size={11} className="text-violet-400" />
              <span className="text-xs text-white/50">对话记录</span>
              <span className="text-xs text-white/25">({messages.filter(m => m.content !== '__thinking__').length})</span>
            </div>
            <motion.div animate={{ rotate: historyOpen ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown size={12} className="text-white/30" />
            </motion.div>
          </button>

          {/* 历史列表 */}
          <AnimatePresence>
            {historyOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="px-3 pb-3 space-y-2.5 max-h-60 overflow-y-auto"
                     style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="h-2" />
                  <AnimatePresence initial={false}>
                    {messages.filter(m => m.content !== '__thinking__').map(msg => (
                      <motion.div key={msg.id}
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} gap-1.5`}>
                        {msg.role === 'agent' && (
                          <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                               style={{ background: 'linear-gradient(135deg,#6d28d9,#8b5cf6)' }}>
                            <svg width="8" height="8" viewBox="0 0 12 12" fill="none">
                            <circle cx="6" cy="6" r="2" fill="white" fillOpacity="0.95"/>
                            <path d="M6 1 A5 5 0 0 1 11 6" stroke="white" strokeOpacity="0.7" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
                            <path d="M11 6 A5 5 0 0 1 6 11" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
                          </svg>
                          </div>
                        )}
                        <div className="max-w-[85%]">
                          <div className={`px-2.5 py-1.5 text-xs leading-relaxed ${msg.role === 'user' ? 'rounded-2xl rounded-tr-sm' : 'rounded-2xl rounded-tl-sm'}`}
                               style={msg.role === 'user'
                                 ? { background: 'rgba(109,40,217,0.35)', color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(139,92,246,0.3)' }
                                 : { background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.7)', border: '1px solid rgba(255,255,255,0.08)' }}>
                            {msg.content}
                          </div>
                          {msg.patchSummary && (
                            <div className="flex items-center gap-1 mt-1 px-1">
                              <div className="w-1 h-1 rounded-full bg-violet-400" />
                              <span className="text-[10px] text-violet-400/70">{msg.patchSummary}</span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
