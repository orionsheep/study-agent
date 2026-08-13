'use client';
import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import { ChevronRight, CheckCircle2 } from 'lucide-react';
import { type LearningNodeData } from '@/lib/canvas-protocol';

// ── 共享深色玻璃底色 ─────────────────────────────
const GLASS = {
  background: 'rgba(18, 12, 35, 0.82)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
} as const;

// ── Concept 入场动画 ──────────────────────────────
const conceptVariants = {
  hidden: { scale: 0, opacity: 0, rotate: -12 },
  visible: { scale: 1, opacity: 1, rotate: 0,
    transition: { type: 'spring' as const, stiffness: 320, damping: 18 } },
};

// ── Module 入场动画 ────────────────────────────────
const moduleVariants = {
  hidden: { scale: 0.5, opacity: 0, y: 36, filter: 'blur(8px)' },
  visible: (i: number) => ({
    scale: 1, opacity: 1, y: 0, filter: 'blur(0px)',
    transition: { type: 'spring' as const, stiffness: 260, damping: 22, delay: i * 0.07 },
  }),
};

// ── ConceptNode ───────────────────────────────────
export const ConceptNode = memo(function ConceptNode({ data, selected }: NodeProps & { data: LearningNodeData }) {
  return (
    <motion.div
      variants={conceptVariants} initial="hidden" animate="visible"
      whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
      className="relative flex flex-col items-center justify-center rounded-full cursor-pointer select-none"
      style={{
        width: 180, height: 180,
        background: 'linear-gradient(135deg, #3b1fa8 0%, #6d28d9 55%, #8b5cf6 100%)',
        boxShadow: selected
          ? '0 0 0 3px rgba(167,139,250,0.6), 0 12px 40px rgba(91,33,182,0.6)'
          : '0 8px 32px rgba(91,33,182,0.4)',
        border: '1px solid rgba(167,139,250,0.3)',
        transition: 'box-shadow 0.2s ease',
      }}
    >
      {/* 呼吸光晕 */}
      <motion.div
        className="absolute inset-0 rounded-full pointer-events-none"
        animate={{ opacity: [0.2, 0.5, 0.2] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ background: 'radial-gradient(circle, rgba(167,139,250,0.35) 0%, transparent 70%)' }}
      />
      {/* 知识网络图标：3节点三角拓扑 */}
      <svg width="32" height="28" viewBox="0 0 32 28" fill="none" className="mb-1.5 relative z-10" xmlns="http://www.w3.org/2000/svg">
        {/* 节点 */}
        <circle cx="16" cy="5"  r="3" fill="rgba(233,213,255,0.9)" />
        <circle cx="5"  cy="23" r="3" fill="rgba(233,213,255,0.9)" />
        <circle cx="27" cy="23" r="3" fill="rgba(233,213,255,0.9)" />
        {/* 连线 */}
        <line x1="16" y1="8"  x2="6.5"  y2="20.5" stroke="rgba(216,180,254,0.55)" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="16" y1="8"  x2="25.5" y2="20.5" stroke="rgba(216,180,254,0.55)" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="8"  y1="23" x2="24"   y2="23"   stroke="rgba(216,180,254,0.55)" strokeWidth="1.5" strokeLinecap="round"/>
        {/* 中心辅助点 */}
        <circle cx="16" cy="16" r="1.5" fill="rgba(216,180,254,0.4)" />
        <line x1="16" y1="8"  x2="16" y2="14.5" stroke="rgba(216,180,254,0.3)" strokeWidth="1" strokeLinecap="round"/>
        <line x1="8"  y1="23" x2="14.5" y2="16.5" stroke="rgba(216,180,254,0.3)" strokeWidth="1" strokeLinecap="round"/>
        <line x1="24" y1="23" x2="17.5" y2="16.5" stroke="rgba(216,180,254,0.3)" strokeWidth="1" strokeLinecap="round"/>
      </svg>
      <div className="text-white font-bold text-center px-5 leading-snug text-sm relative z-10 drop-shadow-sm">
        {data.title}
      </div>
      {data.payload?.summary && (
        <div className="text-purple-200/70 text-xs text-center px-5 mt-1 leading-tight relative z-10 line-clamp-2">
          {(data.payload.summary as string).slice(0, 48)}…
        </div>
      )}
      {selected && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
          className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-purple-300 bg-[rgba(18,12,35,0.85)] px-2.5 py-0.5 rounded-full border border-purple-500/30 z-20">
          已选中
        </motion.div>
      )}
      <Handle type="source" position={Position.Right}  className="opacity-0" />
      <Handle type="source" position={Position.Left}   className="opacity-0" />
      <Handle type="source" position={Position.Top}    className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
    </motion.div>
  );
});

// ── ModuleNode ────────────────────────────────────
export const ModuleNode = memo(function ModuleNode({ data, selected }: NodeProps & { data: LearningNodeData }) {
  const isGen = data.agentStatus === 'generating' || data.agentStatus === 'planning';
  const diff  = (data.payload?.difficulty as string) ?? 'beginner';
  const diffBadge: Record<string, { bg: string; text: string; label: string }> = {
    beginner:     { bg: 'rgba(34,197,94,0.18)',  text: '#4ade80', label: '入门' },
    intermediate: { bg: 'rgba(234,179,8,0.18)',  text: '#facc15', label: '进阶' },
    advanced:     { bg: 'rgba(239,68,68,0.18)',  text: '#f87171', label: '高级' },
  };
  const badge = diffBadge[diff] ?? diffBadge.beginner;

  return (
    <motion.div
      variants={moduleVariants} custom={0} initial="hidden" animate="visible"
      whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}
      className="relative cursor-pointer select-none rounded-2xl overflow-hidden"
      style={{
        width: 230, minHeight: 108,
        ...GLASS,
        border: selected
          ? '1px solid rgba(96,165,250,0.55)'
          : '1px solid rgba(255,255,255,0.1)',
        boxShadow: selected
          ? '0 0 0 2px rgba(96,165,250,0.25), 0 8px 28px rgba(0,0,0,0.55)'
          : '0 4px 20px rgba(0,0,0,0.45)',
        opacity: data.payload?.mastered ? 0.52 : 1,
      }}
    >
      {/* 顶部蓝色装饰线 */}
      <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
           style={{ background: selected ? 'rgba(96,165,250,0.7)' : 'rgba(96,165,250,0.25)' }} />

      {/* 生成中光边动画 */}
      {isGen && (
        <motion.div className="absolute inset-0 rounded-2xl pointer-events-none"
          animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.1, repeat: Infinity }}
          style={{ boxShadow: '0 0 0 1.5px rgba(96,165,250,0.8), 0 0 20px rgba(96,165,250,0.2)' }} />
      )}

      {data.payload?.mastered && (
        <div className="absolute -top-2 -right-2 w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center z-10 shadow-lg">
          <CheckCircle2 size={12} className="text-white" />
        </div>
      )}

      <div className="p-3 pt-3.5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className="flex-shrink-0 mt-px">
              <rect x="1" y="1" width="12" height="12" rx="3" stroke="rgba(96,165,250,0.75)" strokeWidth="1.3" fill="rgba(96,165,250,0.1)"/>
              <line x1="3.5" y1="4.5" x2="10.5" y2="4.5" stroke="rgba(96,165,250,0.7)" strokeWidth="1" strokeLinecap="round"/>
              <line x1="3.5" y1="7"   x2="8.5"  y2="7"   stroke="rgba(96,165,250,0.5)" strokeWidth="1" strokeLinecap="round"/>
              <line x1="3.5" y1="9.5" x2="6.5"  y2="9.5" stroke="rgba(96,165,250,0.35)" strokeWidth="1" strokeLinecap="round"/>
            </svg>
            <h3 className="font-semibold text-white/90 text-sm leading-snug truncate">{data.title}</h3>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 font-medium"
                style={{ background: badge.bg, color: badge.text }}>
            {badge.label}
          </span>
        </div>

        {Array.isArray(data.payload?.key_points) && (
          <ul className="space-y-0.5">
            {(data.payload.key_points as string[]).slice(0, 3).map((pt, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.18 + i * 0.07 }}
                className="flex items-start gap-1.5 text-xs text-white/45 leading-snug">
                <ChevronRight size={9} className="text-blue-400/60 flex-shrink-0 mt-0.5" />
                <span>{pt}</span>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="border-t px-3 py-1.5 text-xs text-blue-300/80 text-center"
          style={{ borderColor: 'rgba(96,165,250,0.2)', background: 'rgba(96,165,250,0.07)' }}>
          已选中 · 在底部操作
        </motion.div>
      )}

      <Handle type="target" position={Position.Left}   className="opacity-0" />
      <Handle type="source" position={Position.Right}  className="opacity-0" />
      <Handle type="source" position={Position.Bottom} className="opacity-0" />
    </motion.div>
  );
});
