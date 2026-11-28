import * as d3 from "d3";
import { useEffect, useRef } from "react";

import { formatSigned } from "@/lib/simFormat";
import type { EvaluationResult } from "@/lib/simulationTypes";

type NodePos = { x: number; y: number; w: number; h: number };

const NODE_POSITIONS: Record<string, NodePos> = {
  focal: { x: 28, y: 120, w: 268, h: 180 },
  "rel-1": { x: 522, y: 20, w: 272, h: 112 },
  "rel-2": { x: 522, y: 154, w: 272, h: 112 },
  "rel-3": { x: 522, y: 288, w: 272, h: 112 },
};

type EdgeStyle = {
  stroke: string;
  bg: string;
  border: string;
  text: string;
  fast: boolean;
};

function getEdgeStyle(edge: EvaluationResult["edges"][number]): EdgeStyle {
  if (edge.transferredCount >= 2) {
    return { stroke: "#ef4444", bg: "#fef2f2", border: "#fecaca", text: "#b91c1c", fast: true };
  }
  if (edge.transferredCount === 1) {
    return { stroke: "#f59e0b", bg: "#fffbeb", border: "#fde68a", text: "#b45309", fast: false };
  }
  return { stroke: "#10b981", bg: "#ecfdf5", border: "#a7f3d0", text: "#047857", fast: false };
}

function nodeAccent(isFocal: boolean, badCount: number): string {
  if (isFocal) return "#10b981";
  if (badCount >= 2) return "#ef4444";
  if (badCount === 1) return "#f59e0b";
  return "#10b981";
}

function nodeMetricColor(isFocal: boolean, badCount: number): string {
  if (isFocal) return "#047857";
  if (badCount >= 2) return "#dc2626";
  if (badCount === 1) return "#b45309";
  return "#047857";
}

type Props = {
  sectorId: string;
  sim: EvaluationResult;
  selectedElementId: string | null;
  onSelect: (id: string) => void;
};

export function TopologyDiagram({ sectorId, sim, selectedElementId, onSelect }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();

    const patternId = `dot-grid-${sectorId}`;

    const defs = svg.append("defs");
    const pattern = defs
      .append("pattern")
      .attr("id", patternId)
      .attr("width", 20)
      .attr("height", 20)
      .attr("patternUnits", "userSpaceOnUse");

    pattern.append("circle").attr("cx", 2).attr("cy", 2).attr("r", 1).attr("fill", "#e4e4e7");

    svg.append("rect").attr("width", 820).attr("height", 420).attr("fill", `url(#${patternId})`);

    const edgesGroup = svg.append("g");

    sim.edges.forEach((edge, idx) => {
      const src = NODE_POSITIONS[edge.from];
      const dst = NODE_POSITIONS[edge.to];
      if (!src || !dst) return;

      const st = getEdgeStyle(edge);
      const isSelected = selectedElementId === edge.id;

      const x1 = src.x + src.w;
      const y1 = src.y + 56 + idx * 34;
      const x2 = dst.x;
      const y2 = dst.y + dst.h / 2;
      const cx = (x1 + x2) / 2;
      const pathData = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;

      const g = edgesGroup
        .append("g")
        .attr("class", "edge-interactive cursor-pointer")
        .on("click", (event) => {
          event.stopPropagation();
          onSelect(edge.id);
        });

      g.append("path").attr("d", pathData).attr("fill", "none").attr("stroke", "transparent").attr("stroke-width", 18);

      g.append("path")
        .attr("d", pathData)
        .attr("fill", "none")
        .attr("stroke", st.stroke)
        .attr("stroke-opacity", isSelected ? 0.45 : 0.25)
        .attr("stroke-width", isSelected ? 5 : 3.5);

      g.append("path")
        .attr("d", pathData)
        .attr("fill", "none")
        .attr("stroke", st.stroke)
        .attr("stroke-width", isSelected ? 2.5 : 2)
        .attr("class", st.fast ? "flow-line-fast" : "flow-line-animated");

      g.append("circle")
        .attr("cx", x1)
        .attr("cy", y1)
        .attr("r", 4)
        .attr("fill", "#ffffff")
        .attr("stroke", st.stroke)
        .attr("stroke-width", 2);

      g.append("circle").attr("cx", x2).attr("cy", y2).attr("r", 4).attr("fill", st.stroke);

      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const pillW = 196;

      const labelGroup = g.append("g").attr("transform", `translate(${midX - pillW / 2}, ${midY - 12})`);

      labelGroup
        .append("rect")
        .attr("class", "edge-pill-bg")
        .attr("width", pillW)
        .attr("height", 24)
        .attr("rx", 12)
        .attr("fill", st.bg)
        .attr("stroke", isSelected ? "#18181b" : st.border)
        .attr("stroke-width", isSelected ? 1.5 : 1);

      labelGroup
        .append("text")
        .attr("x", pillW / 2)
        .attr("y", 15.5)
        .attr("text-anchor", "middle")
        .attr("font-family", "JetBrains Mono, monospace")
        .attr("font-size", "10px")
        .attr("font-weight", "600")
        .attr("fill", st.text)
        .text(edge.label);
    });

    const drawNodeCard = (node: EvaluationResult["focal"], pos: NodePos, isFocal: boolean) => {
      const isSelected = selectedElementId === node.id;
      const eR = Math.round(node.energy);
      const cR = Math.round(node.cost);
      const gR = Math.round(node.co2);
      const badCount = [eR > 0, cR > 0, gR > 0].filter(Boolean).length;
      const accentColor = nodeAccent(isFocal, badCount);
      const metricColor = nodeMetricColor(isFocal, badCount);

      const g = svg
        .append("g")
        .attr("class", "topology-node")
        .attr("transform", `translate(${pos.x}, ${pos.y})`)
        .on("click", (event) => {
          event.stopPropagation();
          onSelect(node.id);
        });

      g.append("rect")
        .attr("class", "node-card")
        .attr("width", pos.w)
        .attr("height", pos.h)
        .attr("rx", 10)
        .attr("fill", "#ffffff")
        .attr("stroke", isSelected ? "#18181b" : "#d4d4d8")
        .attr("stroke-width", isSelected ? 1.8 : 1);

      g.append("rect")
        .attr("x", 0)
        .attr("y", 10)
        .attr("width", 4)
        .attr("height", pos.h - 20)
        .attr("rx", 2)
        .attr("fill", accentColor);

      g.append("text")
        .attr("x", 15)
        .attr("y", 22)
        .attr("font-family", "Inter, sans-serif")
        .attr("font-size", "10.5px")
        .attr("font-weight", "600")
        .attr("fill", "#71717a")
        .text(node.scope);

      const title =
        node.title.length > 29 ? `${node.title.slice(0, 28)}…` : node.title;
      g.append("text")
        .attr("x", 15)
        .attr("y", 42)
        .attr("font-family", "Plus Jakarta Sans, Inter, sans-serif")
        .attr("font-size", isFocal ? "13.5px" : "12.5px")
        .attr("font-weight", "700")
        .attr("fill", "#09090b")
        .text(title);

      if (isFocal) {
        const rows = [
          { lbl: "Енергия:", val: formatSigned(eR, "kWh") },
          { lbl: "Разходи:", val: formatSigned(cR, "€") },
          { lbl: "Емисии:", val: formatSigned(gR, "kg CO₂") },
        ];
        rows.forEach((r, i) => {
          const yPos = 68 + i * 21;
          g.append("text")
            .attr("x", 15)
            .attr("y", yPos)
            .attr("font-family", "Inter, sans-serif")
            .attr("font-size", "11px")
            .attr("fill", "#52525b")
            .text(r.lbl);
          g.append("text")
            .attr("x", pos.w - 15)
            .attr("y", yPos)
            .attr("text-anchor", "end")
            .attr("font-family", "JetBrains Mono, monospace")
            .attr("font-size", "12px")
            .attr("font-weight", "700")
            .attr("fill", metricColor)
            .text(r.val);
        });
        g.append("line")
          .attr("x1", 15)
          .attr("y1", 138)
          .attr("x2", pos.w - 15)
          .attr("y2", 138)
          .attr("stroke", "#f4f4f5");
        const footer =
          node.footer.length > 36 ? `${node.footer.slice(0, 35)}…` : node.footer;
        g.append("text")
          .attr("x", 15)
          .attr("y", 158)
          .attr("font-family", "Inter, sans-serif")
          .attr("font-size", "10.5px")
          .attr("fill", "#71717a")
          .text(footer);
      } else {
        g.append("text")
          .attr("x", 15)
          .attr("y", 66)
          .attr("font-family", "JetBrains Mono, monospace")
          .attr("font-size", "11.5px")
          .attr("font-weight", "700")
          .attr("fill", metricColor)
          .text(`${formatSigned(eR, "kWh")} · ${formatSigned(cR, "€")} · ${formatSigned(gR, "kg")}`);

        const statusText =
          badCount === 0
            ? "✓ Без прехвърляне (всички ≤ 0)"
            : `✗ Прехвърлени ${badCount}/3 показателя`;
        g.append("text")
          .attr("x", 15)
          .attr("y", 85)
          .attr("font-family", "Inter, sans-serif")
          .attr("font-size", "10.5px")
          .attr("font-weight", "600")
          .attr("fill", metricColor)
          .text(statusText);

        const footer =
          node.footer.length > 36 ? `${node.footer.slice(0, 35)}…` : node.footer;
        g.append("text")
          .attr("x", 15)
          .attr("y", 101)
          .attr("font-family", "Inter, sans-serif")
          .attr("font-size", "10px")
          .attr("fill", "#71717a")
          .text(footer);
      }
    };

    drawNodeCard(sim.focal, NODE_POSITIONS.focal, true);
    sim.related.forEach((rel) => {
      const pos = NODE_POSITIONS[rel.id];
      if (pos) drawNodeCard(rel, pos, false);
    });

    return () => {
      svg.selectAll("*").remove();
    };
  }, [sectorId, sim, selectedElementId, onSelect]);

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 820 420"
      className="w-full h-auto block"
      aria-label="Топология на зависимости"
    />
  );
}