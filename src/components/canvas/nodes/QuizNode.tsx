'use client';
import { memo, useState } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { type LearningNodeData, type Exercise } from '@/lib/canvas-protocol';

const GLASS = {
  background: 'rgba(20, 8, 22, 0.84)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
} as const;

const variants = {
  hidden: { opacity: 0, scale: 0.62, x: -44, rotate: -5, filter: 'blur(8px)' },
  visible: { opacity: 1, scale: 1, x: 0, rotate: 0, filter: 'blur(0px)',
    transition: { type: 'spring' as const, stiffness: 250, damping: 20 } },
};

const typeStyle: Record<string, { bg: string; color: string; label: string }> = {
  conceptual: { bg: 'rgba(59,130,246,0.15)', color: '#93c5fd', label: '概念' },
  application: { bg: 'rgba(168,85,247,0.15)', color: '#d8b4fe', label: '应用' },
  debugging:  { bg: 'rgba(249,115,22,0.15)', color: '#fdba74', label: '纠错' },
};

export const QuizNode = memo(function QuizNode({ data, selected }: NodeProps & { data: LearningNodeData }) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [shownAnswers, setShownAnswers] = useState<Set<number>>(new Set());
  const exercises = (data.payload?.exercises as Exercise[]) ?? [];

  return (
    <motion.div
      variants={variants} initial="hidden" animate="visible"
      whileHover={{ scale: 1.02 }}
      className="relative cursor-pointer select-none rounded-2xl"
      style={{
        width: 300, ...GLASS,
        border: selected ? '1px solid rgba(232,121,249,0.5)' : '1px solid rgba(255,255,255,0.09)',
        boxShadow: selected
          ? '0 0 0 2px rgba(232,121,249,0.2), 0 8px 28px rgba(0,0,0,0.55)'
          : '0 4px 24px rgba(0,0,0,0.5)',
      }}
    >
      <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
           style={{ background: 'rgba(232,121,249,0.4)' }} />
      <div className="p-3 pt-3.5">
        <div className="flex items-center gap-2 mb-3 pb-2"
             style={{ borderBottom: '1px solid rgba(232,121,249,0.15)' }}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <path d="M7 1L13 7L7 13L1 7Z" stroke="rgba(232,121,249,0.7)" strokeWidth="1.2" fill="rgba(232,121,249,0.09)" strokeLinejoin="round"/>
          <circle cx="7" cy="7" r="1.5" fill="rgba(232,121,249,0.85)"/>
        </svg>
          <h3 className="font-semibold text-white/90 text-sm flex-1">{data.title}</h3>
          <span className="text-xs px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(232,121,249,0.15)', color: '#e879f9' }}>
            {exercises.length} 题
          </span>
        </div>

        <div className="space-y-2">
          {exercises.map((ex, i) => {
            const ts = typeStyle[ex.type] ?? typeStyle.conceptual;
            const isOpen = expandedIdx === i;
            const answerShown = shownAnswers.has(i);
            return (
              <motion.div key={i}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.09 }}
                className="rounded-xl overflow-hidden"
                style={{ border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
                <button className="w-full text-left p-2.5 flex items-start gap-2 hover:bg-white/5 transition-colors"
                  onClick={() => setExpandedIdx(isOpen ? null : i)}>
                  <span className="text-xs font-bold text-fuchsia-400/80 mt-0.5 flex-shrink-0">Q{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full mr-1.5 font-medium"
                          style={{ background: ts.bg, color: ts.color }}>{ts.label}</span>
                    <span className="text-xs text-white/65 leading-snug">{ex.question}</span>
                  </div>
                  {isOpen
                    ? <ChevronUp size={11} className="text-white/30 flex-shrink-0 mt-0.5" />
                    : <ChevronDown size={11} className="text-white/30 flex-shrink-0 mt-0.5" />}
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                      style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                      <div className="p-2.5 space-y-2" style={{ background: 'rgba(232,121,249,0.05)' }}>
                        {ex.hint && <p className="text-xs text-white/35 italic">💡 {ex.hint}</p>}
                        <button
                          className="flex items-center gap-1.5 text-xs transition-colors"
                          style={{ color: answerShown ? 'rgba(232,121,249,0.5)' : '#e879f9' }}
                          onClick={e => { e.stopPropagation(); setShownAnswers(prev => { const s = new Set(prev); s.has(i) ? s.delete(i) : s.add(i); return s; }); }}>
                          {answerShown ? <EyeOff size={10} /> : <Eye size={10} />}
                          {answerShown ? '隐藏答案' : '查看答案'}
                        </button>
                        <AnimatePresence>
                          {answerShown && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                              <div className="text-xs text-white/65 leading-relaxed p-2 rounded-lg"
                                   style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(232,121,249,0.2)' }}>
                                {ex.answer}
                              </div>
                              {ex.explanation && <p className="text-xs text-white/35 mt-1 italic px-1">{ex.explanation}</p>}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
      <Handle type="target" position={Position.Left}  className="opacity-0" />
      <Handle type="target" position={Position.Top}   className="opacity-0" />
    </motion.div>
  );
});
