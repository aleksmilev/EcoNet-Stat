import * as d3 from "d3";
import { useEffect, useId, useMemo, useRef } from "react";

import type { TopologyEdge, TopologyGraph, TopologyNode } from "@/api/types";
import { formatRelationshipType } from "@/lib/topology";

const W = 720;
const H = 360;
const NODE_W = 168;
const NODE_H = 52;

function nodePositions(nodes: TopologyNode[], focal: TopologyNode | null): Map<string, { x: number; y: number }> {
  const map = new Map<string, { x: number; y: number }>();
  const neighbors = nodes.filter((n) => n.role === "neighbor");
  const midX = W / 2;
  const midY = H / 2;

  if (focal) {
    map.set(focal.id, { x: midX, y: midY });
  }

  const left: TopologyNode[] = [];
  const right: TopologyNode[] = [];
  neighbors.forEach((n, i) => {
    if (i % 2 === 0) left.push(n);
    else right.push(n);
  });

  const placeColumn = (col: TopologyNode[], x: number) => {
    const gap = Math.min(72, (H - 40) / Math.max(col.length, 1));
    const startY = midY - ((col.length - 1) * gap) / 2;
    col.forEach((n, i) => {
      map.set(n.id, { x, y: startY + i * gap });
    });
  };

  placeColumn(left, 104);
  placeColumn(right, W - 104);

  for (const n of nodes) {
    if (!map.has(n.id)) {
      map.set(n.id, { x: midX, y: midY });
    }
  }
  return map;
}

function edgePath(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
): string {
  const mx = (sx + tx) / 2;
  return `M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}`;
}

export function TopologyGraph({
  graph,
  selectedEdgeId,
  onSelectEdge,
  effectByNodeId,
}: {
  graph: TopologyGraph;
  selectedEdgeId: string | null;
  onSelectEdge: (edge: TopologyEdge | null) => void;
  effectByNodeId?: Record<string, "SUPPORTED" | "UNKNOWN">;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const listId = useId();
  const positions = useMemo(
    () => nodePositions(graph.nodes, graph.focal),
    [graph.nodes, graph.focal],
  );

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    if (!svgRef.current) return;
    svg.selectAll("*").remove();

    const root = svg.append("g");

    for (const edge of graph.edges) {
      const s = positions.get(edge.source_node_id);
      const t = positions.get(edge.target_node_id);
      if (!s || !t) continue;
      const selected = edge.id === selectedEdgeId;
      const hasWeight = typeof edge.weight === "number";
      root
        .append("path")
        .attr("d", edgePath(s.x, s.y, t.x, t.y))
        .attr("fill", "none")
        .attr("stroke", selected ? "#047857" : "#a1a1aa")
        .attr("stroke-width", hasWeight ? 2 + Math.min(edge.weight as number, 4) : 1.5)
        .attr("stroke-dasharray", hasWeight ? null : "4 3")
        .attr("opacity", selected ? 1 : 0.85)
        .style("cursor", "pointer")
        .on("click", () => onSelectEdge(edge));
    }

    for (const node of graph.nodes) {
      const pos = positions.get(node.id);
      if (!pos) continue;
      const isFocal = node.role === "focal";
      const effectStatus = effectByNodeId?.[node.id];
      const stroke =
        effectStatus === "SUPPORTED"
          ? "#047857"
          : effectStatus === "UNKNOWN"
            ? "#a16207"
            : isFocal
              ? "#059669"
              : "#d4d4d8";
      const strokeWidth =
        effectStatus === "SUPPORTED" ? 2.5 : effectStatus === "UNKNOWN" ? 2 : isFocal ? 2 : 1;
      const g = root
        .append("g")
        .attr("transform", `translate(${pos.x - NODE_W / 2},${pos.y - NODE_H / 2})`);

      g.append("rect")
        .attr("width", NODE_W)
        .attr("height", NODE_H)
        .attr("rx", 8)
        .attr("fill", isFocal ? "#ecfdf5" : effectStatus === "UNKNOWN" ? "#fffbeb" : "#fafafa")
        .attr("stroke", stroke)
        .attr("stroke-width", strokeWidth);

      g.append("text")
        .attr("x", NODE_W / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .attr("fill", "#18181b")
        .attr("font-size", 12)
        .attr("font-weight", isFocal ? 600 : 500)
        .text(node.label_bg.length > 22 ? `${node.label_bg.slice(0, 20)}…` : node.label_bg);

      if (node.indicator_label_bg) {
        g.append("text")
          .attr("x", NODE_W / 2)
          .attr("y", 38)
          .attr("text-anchor", "middle")
          .attr("fill", "#71717a")
          .attr("font-size", 10)
          .text(node.indicator_label_bg);
      }
    }
  }, [graph, positions, selectedEdgeId, onSelectEdge, effectByNodeId]);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-2 shadow-sm">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-labelledby={listId}
          className="h-auto w-full max-w-full"
        >
          <title id={listId}>Топологична графика на икономическите връзки</title>
        </svg>
      </div>

      <ul className="space-y-2 text-sm" aria-label="Списък на връзките">
        {graph.edges.map((edge) => {
          const selected = edge.id === selectedEdgeId;
          return (
            <li key={edge.id}>
              <button
                type="button"
                onClick={() => onSelectEdge(selected ? null : edge)}
                className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                  selected
                    ? "border-emerald-600 bg-emerald-50"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <span className="font-medium text-ink-primary">{formatRelationshipType(edge.type)}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{edge.description_bg}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}