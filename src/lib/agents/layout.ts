/**
 * 节点尺寸注册表 — 与前端渲染尺寸保持一致
 * 用于布局计算，确保节点不遮挡
 */
export const NODE_SIZES: Record<string, { w: number; h: number }> = {
  concept:     { w: 180, h: 180 },
  module:      { w: 230, h: 120 }, // 最小高度（key_points 会撑高）
  explanation: { w: 320, h: 300 }, // 估算展开高度
  visual:      { w: 360, h: 240 },
  quiz:        { w: 300, h: 260 },
  resource:    { w: 260, h: 160 },
};

/** 节点之间的最小间距 */
export const GAP = { x: 60, y: 50 };

/**
 * 计算圆形辐射布局坐标
 * - 中心节点在 (0, 0)
 * - 子节点均匀分布在一个椭圆上，考虑节点尺寸避免遮挡
 */
export function computeRadialLayout(
  moduleCount: number
): Array<{ x: number; y: number }> {
  if (moduleCount === 0) return [];

  // 动态计算半径：基于模块节点宽度 + 间距
  const nodeW  = NODE_SIZES.module.w;
  const nodeH  = NODE_SIZES.module.h;
  const conceptR = NODE_SIZES.concept.w / 2;

  // 圆周上节点中心间距 >= nodeW + GAP.x
  const minArcSpacing = nodeW + GAP.x;
  // r = minArcSpacing * n / (2π)
  const rX = Math.max(380, (minArcSpacing * moduleCount) / (2 * Math.PI));
  const rY = Math.max(300, (minArcSpacing * moduleCount) / (2 * Math.PI) * 0.75);

  return Array.from({ length: moduleCount }, (_, i) => {
    // 从顶部开始顺时针，偏移半个间隔使顶部不正好压住 concept 节点标签
    const angle = (i / moduleCount) * 2 * Math.PI - Math.PI / 2;
    return {
      x: Math.round(Math.cos(angle) * rX),
      y: Math.round(Math.sin(angle) * rY),
    };
  });
}

/**
 * 计算子节点展开位置（explanation / quiz / visual 挂在 module 旁边）
 * 根据父节点位置和象限，决定子节点展开方向，确保不与其他节点重叠
 */
export function computeChildLayout(
  parentPos: { x: number; y: number },
  childType: string,
  siblingCount: number // 同类型已有几个子节点
): { x: number; y: number } {
  const pW = NODE_SIZES.module.w;
  const pHalf = pW / 2;
  const cSize = NODE_SIZES[childType] ?? { w: 300, h: 260 };

  // 根据父节点所在象限决定展开方向
  const goRight = parentPos.x >= 0;
  const goDown  = parentPos.y >= 0;

  const typeOffsets: Record<string, { dx: number; dy: number }> = {
    // explanation: 沿父节点径向往外展开
    explanation: {
      dx: goRight ? pHalf + GAP.x + cSize.w / 2 : -(pHalf + GAP.x + cSize.w / 2),
      dy: siblingCount * (cSize.h + GAP.y),
    },
    // quiz: 垂直方向展开
    quiz: {
      dx: goRight ? pHalf + GAP.x + cSize.w / 2 : -(pHalf + GAP.x + cSize.w / 2),
      dy: siblingCount * (cSize.h + GAP.y) + (goDown ? 80 : -80),
    },
    // visual: 反方向展开
    visual: {
      dx: goRight ? -(pHalf + GAP.x + cSize.w / 2) : pHalf + GAP.x + cSize.w / 2,
      dy: siblingCount * (cSize.h + GAP.y),
    },
  };

  const offset = typeOffsets[childType] ?? typeOffsets.explanation;
  return {
    x: Math.round(parentPos.x + offset.dx),
    y: Math.round(parentPos.y + offset.dy),
  };
}

/**
 * 全局碰撞检测：给定一组已放置节点，找到最近的无碰撞位置
 * （简化版：只做矩形 AABB 检测，带 margin）
 */
export function findNonOverlapPosition(
  proposed: { x: number; y: number },
  nodeType: string,
  placed: Array<{ x: number; y: number; type: string }>,
  margin = 20
): { x: number; y: number } {
  const size = NODE_SIZES[nodeType] ?? { w: 260, h: 200 };
  let pos = { ...proposed };
  let attempts = 0;
  const maxAttempts = 12;

  while (attempts < maxAttempts) {
    const overlapping = placed.some(p => {
      const ps = NODE_SIZES[p.type] ?? { w: 260, h: 200 };
      return (
        Math.abs(pos.x - p.x) < (size.w + ps.w) / 2 + margin &&
        Math.abs(pos.y - p.y) < (size.h + ps.h) / 2 + margin
      );
    });
    if (!overlapping) break;
    // 推开：沿提议方向偏移
    const dx = pos.x - proposed.x || 1;
    const dy = pos.y - proposed.y || 0;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    pos = {
      x: Math.round(pos.x + (dx / len) * 30),
      y: Math.round(pos.y + (dy / len) * 30),
    };
    attempts++;
  }
  return pos;
}
