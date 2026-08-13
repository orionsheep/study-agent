'use client';

import { useState } from 'react';
import { UserBadge } from '@/components/user-profile/user-badge';
import { FloatingChatPanel } from '@/components/canvas/FloatingChatPanel';
import { FloatingInput } from '@/components/canvas/FloatingInput';
import { LearningCanvas } from '@/components/canvas/LearningCanvas';
import { motion } from 'framer-motion';

export default function Home() {
  const [currentBoardId, setCurrentBoardId] = useState<string | null>(null);
  const [isNewBoard, setIsNewBoard] = useState(false);

  const handleBoardCreated = (boardId: string) => {
    setIsNewBoard(true);
    setCurrentBoardId(boardId);
  };

  const handleSwitchBoard = (boardId: string | null) => {
    if (!boardId) {
      setCurrentBoardId(null);
      setIsNewBoard(false);
    } else {
      setIsNewBoard(false);
      setCurrentBoardId(boardId);
    }
  };

  return (
    // 画布全屏铺满
    <div className="relative w-screen h-svh overflow-hidden bg-[#0d0d14]">

      {/* ① 全屏画布（最底层） */}
      <div className="absolute inset-0">
        <LearningCanvas boardId={currentBoardId} isNewBoard={isNewBoard} />
      </div>

      {/* ② 左侧液态玻璃对话历史面板 */}
      <motion.div
        initial={{ x: -320, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: 0.1 }}
        className="absolute left-3 top-3 bottom-20 z-30 w-72 pointer-events-auto"
      >
        <FloatingChatPanel
          onBoardCreated={handleBoardCreated}
          onSwitchBoard={handleSwitchBoard}
        />
      </motion.div>

      {/* ③ 底部居中浮动输入框 */}
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 24, delay: 0.2 }}
        className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-4 pointer-events-auto"
      >
        <FloatingInput
          onBoardCreated={handleBoardCreated}
          onSwitchBoard={handleSwitchBoard}
          boardId={currentBoardId}
        />
      </motion.div>

      {/* ④ 右上角用户头像液态玻璃胶囊 */}
      <motion.div
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.15 }}
        className="absolute top-3 right-3 z-40 pointer-events-auto"
      >
        <div className="glass-pill px-3 py-1.5">
          <UserBadge />
        </div>
      </motion.div>
    </div>
  );
}
