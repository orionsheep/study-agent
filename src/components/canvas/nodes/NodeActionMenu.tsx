'use client';

import { type LearningNodeData, type ExpandType } from '@/lib/canvas-protocol';
import { AlignLeft, HelpCircle, Image, Trash2 } from 'lucide-react';

interface NodeActionMenuProps {
  data: LearningNodeData;
}

/**
 * 节点操作按钮行 — 展示在 module 节点底部
 */
export function NodeActionMenu({ data }: NodeActionMenuProps) {
  const actions: Array<{
    icon: React.ReactNode;
    label: string;
    expandType?: ExpandType;
    color: string;
    onClick?: () => void;
  }> = [
    {
      icon: <AlignLeft size={11} />,
      label: '解释',
      expandType: 'explanation',
      color: 'text-green-600 hover:bg-green-50',
    },
    {
      icon: <HelpCircle size={11} />,
      label: '练习',
      expandType: 'quiz',
      color: 'text-pink-600 hover:bg-pink-50',
    },
    {
      icon: <Image size={11} />,
      label: '图示',
      expandType: 'visual',
      color: 'text-orange-600 hover:bg-orange-50',
    },
    {
      icon: <Trash2 size={11} />,
      label: '删除',
      color: 'text-red-400 hover:bg-red-50',
      onClick: () => data.onDelete?.(data.id),
    },
  ];

  return (
    <div className="flex gap-1 pt-2 border-t border-gray-100">
      {actions.map((action) => (
        <button
          key={action.label}
          className={`flex items-center gap-0.5 text-xs px-1.5 py-1 rounded font-medium transition-colors ${action.color}`}
          onClick={(e) => {
            e.stopPropagation();
            if (action.expandType) {
              data.onExpand?.(data.id, action.expandType);
            } else {
              action.onClick?.();
            }
          }}
          title={action.label}
        >
          {action.icon}
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );
}
