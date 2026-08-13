'use client';
import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import { Lightbulb, AlertCircle, CheckCircle2 } from 'lucide-react';
import { type LearningNodeData } from '@/lib/canvas-protocol';

const GLASS = {
  background: 'rgba(10, 22, 18, 0.84)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
} as const;

const variants = {
  hidden: { opacity: 0, scale: 0.72, x: 50, filter: 'blur(8px)' },
  visible: { opacity: 1, scale: 1, x: 0, filter: 'blur(0px)',
    transition: { type: 'spring' as const, stiffness: 240, damping: 20 } },
};

export const ExplanationNode = memo(function ExplanationNode({ data, selected }: NodeProps & { data: LearningNodeData }) {
  return (
    <motion.div
      variants={variants} initial="hidden" animate="visible"
      whileHover={{ scale: 1.02 }}
      className="relative cursor-pointer select-none rounded-2xl overflow-y-auto"
      style={{
        width: 320, maxHeight: 420, ...GLASS,
        border: selected ? '1px solid rgba(74,222,128,0.5)' : '1px solid rgba(255,255,255,0.09)',
        boxShadow: selected
          ? '0 0 0 2px rgba(74,222,128,0.2), 0 8px 28px rgba(0,0,0,0.55)'
          : '0 4px 24px rgba(0,0,0,0.5)',
      }}
    >
      {/* 顶部绿色装饰线 */}
      <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
           style={{ background: 'rgba(74,222,128,0.4)' }} />

      <div className="p-3 pt-3.5">
        <div className="flex items-center gap-2 mb-2.5 pb-2"
             style={{ borderBottom: '1px solid rgba(74,222,128,0.15)' }}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className="flex-shrink-0">
          <path d="M2 2.5C2 1.67 2.67 1 3.5 1H9L12 4V11.5C12 12.33 11.33 13 10.5 13H3.5C2.67 13 2 12.33 2 11.5V2.5Z" stroke="rgba(74,222,128,0.75)" strokeWidth="1.2" fill="rgba(74,222,128,0.08)"/>
          <path d="M9 1V4H12" stroke="rgba(74,222,128,0.5)" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
          <line x1="4" y1="6.5" x2="10" y2="6.5" stroke="rgba(74,222,128,0.6)" strokeWidth="1" strokeLinecap="round"/>
          <line x1="4" y1="8.5" x2="8"  y2="8.5" stroke="rgba(74,222,128,0.4)" strokeWidth="1" strokeLinecap="round"/>
        </svg>
          <h3 className="font-semibold text-white/90 text-sm">{data.title}</h3>
        </div>

        {data.payload?.explanation && (
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="text-xs text-white/65 leading-relaxed whitespace-pre-wrap mb-3">
            {data.payload.explanation as string}
          </motion.p>
        )}

        {Array.isArray(data.payload?.examples) && (data.payload.examples as string[]).length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.22 }} className="mb-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Lightbulb size={11} className="text-amber-400" />
              <span className="text-xs font-semibold text-white/70">示例</span>
            </div>
            <ul className="space-y-1.5">
              {(data.payload.examples as string[]).map((ex, i) => (
                <motion.li key={i}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.28 + i * 0.07 }}
                  className="text-xs text-white/60 p-2 rounded-lg leading-relaxed"
                  style={{ background: 'rgba(234,179,8,0.1)', borderLeft: '2px solid rgba(234,179,8,0.4)' }}>
                  {ex}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}

        {Array.isArray(data.payload?.misconceptions) && (data.payload.misconceptions as string[]).length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.38 }}>
            <div className="flex items-center gap-1.5 mb-1.5">
              <AlertCircle size={11} className="text-rose-400" />
              <span className="text-xs font-semibold text-white/70">常见误区</span>
            </div>
            <ul className="space-y-1.5">
              {(data.payload.misconceptions as string[]).map((m, i) => (
                <motion.li key={i}
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.44 + i * 0.07 }}
                  className="text-xs text-white/60 p-2 rounded-lg leading-relaxed"
                  style={{ background: 'rgba(239,68,68,0.1)', borderLeft: '2px solid rgba(239,68,68,0.35)' }}>
                  {m}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}

        <motion.button whileTap={{ scale: 0.96 }}
          className="mt-3 w-full text-xs py-1.5 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors"
          style={{ background: data.payload?.mastered ? 'rgba(74,222,128,0.18)' : 'rgba(255,255,255,0.06)', color: data.payload?.mastered ? '#4ade80' : 'rgba(255,255,255,0.5)', border: '1px solid rgba(74,222,128,0.2)' }}
          onClick={e => { e.stopPropagation(); data.onMastered?.(data.id); }}>
          {data.payload?.mastered ? <><CheckCircle2 size={12} />已掌握</> : '标记已掌握'}
        </motion.button>
      </div>
      <Handle type="target" position={Position.Left} className="opacity-0" />
    </motion.div>
  );
});
