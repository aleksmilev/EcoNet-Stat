export type NodePos = { x: number; y: number; w: number; h: number };

export type TopologyLayout = {
  width: number;
  height: number;
  positions: Record<string, NodePos>;
  /** Vertical offset (relative to the focal card) where edge `idx` leaves the focal card. */
  edgeStartOffset: (idx: number) => number;
  compact: boolean;
};

const WIDTH = 820;
const MIN_HEIGHT = 420;
const PAD_Y = 20;
const FOCAL = { x: 28, w: 268, h: 180 };
const NEIGHBOR = { x: 522, w: 272 };

/**
 * Lays out the focal card on the left and a column of neighbour cards on the right.
 * Sector links come from measured statistics, so the neighbour count varies (1…n);
 * cards shrink and the canvas grows to keep every link readable. With three neighbours
 * the geometry matches the original fixed layout.
 */
export function topologyLayout(neighborIds: string[]): TopologyLayout {
  const n = Math.max(1, neighborIds.length);
  const nodeH = n <= 3 ? 112 : n <= 5 ? 92 : 74;
  const gap = n <= 3 ? 22 : n <= 5 ? 14 : 10;
  const columnH = n * nodeH + (n - 1) * gap;
  const height = Math.max(MIN_HEIGHT, columnH + PAD_Y * 2);
  const top = (height - columnH) / 2;

  const positions: Record<string, NodePos> = {
    focal: { x: FOCAL.x, y: (height - FOCAL.h) / 2, w: FOCAL.w, h: FOCAL.h },
  };
  neighborIds.forEach((id, i) => {
    positions[id] = { x: NEIGHBOR.x, y: top + i * (nodeH + gap), w: NEIGHBOR.w, h: nodeH };
  });

  const start = 56;
  const end = Math.min(start + 34 * (n - 1), FOCAL.h - 30);
  const step = n > 1 ? (end - start) / (n - 1) : 0;

  return {
    width: WIDTH,
    height,
    positions,
    edgeStartOffset: (idx) => (n > 1 ? start + idx * step : FOCAL.h / 2),
    compact: nodeH < 100,
  };
}
