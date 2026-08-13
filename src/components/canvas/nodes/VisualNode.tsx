'use client';
import { memo, useEffect, useRef } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { type LearningNodeData } from '@/lib/canvas-protocol';

const GLASS = {
  background: 'rgba(22, 14, 8, 0.84)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
} as const;

const variants = {
  hidden: { opacity: 0, scale: 0.65, y: -36, rotate: 4, filter: 'blur(10px)' },
  visible: { opacity: 1, scale: 1, y: 0, rotate: 0, filter: 'blur(0px)',
    transition: { type: 'spring' as const, stiffness: 230, damping: 18 } },
};

export const VisualNode = memo(function VisualNode({ data, selected }: NodeProps & { data: LearningNodeData }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mermaidCode = (data.payload?.mermaid as string) ?? '';

  useEffect(() => {
    if (!mermaidCode || !containerRef.current) return;
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose',
          themeVariables: { background: 'transparent', primaryColor: '#6d28d9', lineColor: '#a78bfa', textColor: '#e2e8f0' } });
        const id = `mermaid-${data.id.replace(/[^a-z0-9]/gi, '-')}`;
        const { svg } = await mermaid.render(id, mermaidCode);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          const svgEl = containerRef.current.querySelector('svg');
          if (svgEl) { svgEl.style.maxWidth = '100%'; svgEl.style.height = 'auto'; svgEl.style.background = 'transparent'; }
        }
      } catch (err) {
        if (!cancelled && containerRef.current)
          containerRef.current.innerHTML = `<div style="color:rgba(251,146,60,0.8);font-size:11px;padding:8px">图表语法错误</div>`;
      }
    })();
    return () => { cancelled = true; };
  }, [mermaidCode, data.id]);

  return (
    <motion.div
      variants={variants} initial="hidden" animate="visible"
      whileHover={{ scale: 1.02 }}
      className="relative cursor-pointer select-none rounded-2xl"
      style={{
        width: 360, minHeight: 160, ...GLASS,
        border: selected ? '1px solid rgba(251,146,60,0.5)' : '1px solid rgba(255,255,255,0.09)',
        boxShadow: selected
          ? '0 0 0 2px rgba(251,146,60,0.2), 0 8px 28px rgba(0,0,0,0.55)'
          : '0 4px 24px rgba(0,0,0,0.5)',
      }}
    >
      <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl"
           style={{ background: 'rgba(251,146,60,0.4)' }} />
      <div className="p-3 pt-3.5">
        <div className="flex items-center gap-2 mb-2.5 pb-2"
             style={{ borderBottom: '1px solid rgba(251,146,60,0.15)' }}>
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
          <rect x="1" y="1" width="12" height="12" rx="2.5" stroke="rgba(251,146,60,0.6)" strokeWidth="1.2" fill="rgba(251,146,60,0.07)"/>
          <line x1="3" y1="11" x2="3"  y2="7"   stroke="rgba(251,146,60,0.8)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="6" y1="11" x2="6"  y2="4.5" stroke="rgba(251,146,60,0.65)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="9" y1="11" x2="9"  y2="6.5" stroke="rgba(251,146,60,0.5)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="11" y1="11" x2="11" y2="9"  stroke="rgba(251,146,60,0.35)" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
          <h3 className="font-semibold text-white/90 text-sm flex-1">{data.title}</h3>
          <motion.button whileTap={{ scale: 0.88, rotate: 180 }}
            className="text-orange-400/60 hover:text-orange-300 p-1 rounded transition-colors"
            onClick={e => { e.stopPropagation(); data.onExpand?.(data.id, 'visual'); }}>
            <RefreshCw size={11} />
          </motion.button>
        </div>
        {mermaidCode ? (
          <motion.div ref={containerRef}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.28 }}
            className="w-full overflow-auto rounded-lg p-2"
            style={{ minHeight: 80, background: 'rgba(255,255,255,0.03)' }} />
        ) : (
          <div className="flex items-center justify-center h-20 rounded-lg text-xs text-orange-400/50"
               style={{ background: 'rgba(251,146,60,0.07)', border: '1px dashed rgba(251,146,60,0.2)' }}>
            暂无图表数据
          </div>
        )}
        <details className="mt-2">
          <summary className="text-xs text-white/25 cursor-pointer hover:text-white/45 transition-colors">查看 Mermaid 源码</summary>
          <pre className="text-xs text-white/35 p-2 rounded-lg mt-1 overflow-auto"
               style={{ background: 'rgba(255,255,255,0.04)' }}>{mermaidCode}</pre>
        </details>
      </div>
      <Handle type="target" position={Position.Left}  className="opacity-0" />
      <Handle type="target" position={Position.Top}   className="opacity-0" />
    </motion.div>
  );
});
