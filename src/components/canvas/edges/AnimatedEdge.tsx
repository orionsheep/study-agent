'use client';
import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react';

export function AnimatedEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, label, selected,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={{ stroke: selected ? '#7c3aed' : '#c4b5fd', strokeWidth: selected ? 2.5 : 1.5, opacity: 0.7 }} />
      <path
        d={edgePath}
        fill="none"
        stroke={selected ? '#7c3aed' : '#a78bfa'}
        strokeWidth={selected ? 2.5 : 1.5}
        strokeDasharray="8 18"
        style={{ animation: 'edge-flow 1.6s linear infinite', opacity: selected ? 0.9 : 0.5 }}
      />
      {label && (
        <foreignObject x={labelX - 28} y={labelY - 10} width={56} height={20}>
          <div style={{ fontSize: 10, color: '#7c3aed', background: 'rgba(255,255,255,0.9)', borderRadius: 4, padding: '1px 5px', border: '1px solid #e9d5ff', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>
            {label as string}
          </div>
        </foreignObject>
      )}
    </>
  );
}
