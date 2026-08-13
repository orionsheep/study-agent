'use client';

import { type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCanvasStore, type AgentStep } from '@/stores/canvasStore';
import { Loader2, CheckCircle2, AlertCircle, Circle } from 'lucide-react';

/** 单个步骤条目 */
function StepRow({ step, index }: { step: AgentStep; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.06, type: 'spring', stiffness: 300, damping: 24 }}
      className="flex items-start gap-2"
    >
      {/* 状态图标 */}
      <div className="flex-shrink-0 mt-0.5">
        {step.status === 'running' && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          >
            <Loader2 size={13} className="text-violet-500" />
          </motion.div>
        )}
        {step.status === 'done' && <CheckCircle2 size={13} className="text-green-500" />}
        {step.status === 'failed' && <AlertCircle size={13} className="text-red-400" />}
        {step.status === 'pending' && <Circle size={13} className="text-gray-300" />}
      </div>

      {/* 文字 */}
      <div className="min-w-0">
        <p className={`text-xs leading-tight ${
          step.status === 'running' ? 'text-gray-800 font-medium' :
          step.status === 'done' ? 'text-gray-400 line-through' :
          step.status === 'failed' ? 'text-red-500' :
          'text-gray-300'
        }`}>
          {step.label}
        </p>
        {step.detail && step.status === 'running' && (
          <p className="text-xs text-violet-400 mt-0.5">{step.detail}</p>
        )}
      </div>
    </motion.div>
  );
}

/**
 * AgentStepsPanel — 嵌在左侧 ChatPanel 里
 * 当 agentStatus 不是 idle 时显示，展示各步骤进度
 */
export function AgentStepsPanel() {
  const { agentStatus, agentSteps } = useCanvasStore();
  const isActive = agentStatus !== 'idle';

  return (
    <AnimatePresence>
      {isActive && agentSteps.length > 0 && (
        <motion.div
          key="steps-panel"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="overflow-hidden border-b border-gray-100"
        >
          <div className="px-3 py-2.5 bg-gradient-to-b from-violet-50/70 to-white space-y-1.5">
            {/* 标题行 */}
            <div className="flex items-center gap-1.5 mb-2">
              {agentStatus === 'done' ? (
                <CheckCircle2 size={12} className="text-green-500" />
              ) : agentStatus === 'failed' ? (
                <AlertCircle size={12} className="text-red-400" />
              ) : (
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}>
                  <Loader2 size={12} className="text-violet-500" />
                </motion.div>
              )}
              <span className="text-xs font-semibold text-gray-600">
                {agentStatus === 'done' ? 'Agent 完成' :
                 agentStatus === 'failed' ? '生成失败' :
                 agentStatus === 'planning' ? '正在规划...' :
                 agentStatus === 'reviewing' ? '正在审查...' :
                 '正在生成...'}
              </span>
            </div>

            {/* 步骤列表 */}
            <div className="space-y-1.5">
              {agentSteps.map((step, i) => (
                <StepRow key={step.id} step={step} index={i} />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** 原 AgentStatusBar 保留但改为空组件，避免影响 LearningCanvas */
export function AgentStatusBar() { return null; }
