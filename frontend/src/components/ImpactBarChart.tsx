import * as d3 from "d3";
import { useEffect, useRef } from "react";

import type { EvaluationResult } from "@/lib/simulationTypes";
import { formatSigned } from "@/lib/simFormat";

type MetricKey = "energy" | "cost" | "co2";

const METRIC_META: Record<MetricKey, { key: MetricKey; unit: string }> = {
  energy: { key: "energy", unit: "kWh" },
  cost: { key: "cost", unit: "€" },
  co2: { key: "co2", unit: "kg" },
};

const FONT = '"IBM Plex Sans", sans-serif';

type Props = {
  sim: EvaluationResult;
  metric: MetricKey;
};

export function ImpactBarChart({ sim, metric }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";

    const activeM = METRIC_META[metric];
    const items = [sim.focal, ...sim.related].map((item) => ({
      full: item.title,
      label: item.title.length > 28 ? `${item.title.slice(0, 27)}…` : item.title,
      value: Math.round(item[activeM.key]),
    }));

    const width = container.clientWidth || 500;
    const height = Math.max(220, 38 + items.length * 34);
    const margin = { top: 14, right: 72, bottom: 24, left: 168 };
    const innerW = Math.max(150, width - margin.left - margin.right);
    const innerH = height - margin.top - margin.bottom;

    const maxAbs = Math.max(110, (d3.max(items, (d) => Math.abs(d.value)) ?? 0) * 1.18);

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("class", "w-full h-auto block");

    const g = svg.append("g").attr("transform", `translate(${margin.left}, ${margin.top})`);

    const x = d3.scaleLinear().domain([-maxAbs, maxAbs]).range([0, innerW]);
    const y = d3
      .scaleBand()
      .domain(items.map((d) => d.label))
      .range([0, innerH])
      .padding(0.36);

    g.append("line")
      .attr("x1", x(0))
      .attr("x2", x(0))
      .attr("y1", 0)
      .attr("y2", innerH)
      .attr("stroke", "#a1a1aa")
      .attr("stroke-width", 1);

    g.selectAll(".bar-label")
      .data(items)
      .enter()
      .append("text")
      .attr("x", -10)
      .attr("y", (d) => (y(d.label) ?? 0) + y.bandwidth() / 2 + 4)
      .attr("text-anchor", "end")
      .attr("font-family", FONT)
      .attr("font-size", "11px")
      .attr("font-weight", (_d, i) => (i === 0 ? "600" : "400"))
      .attr("fill", (_d, i) => (i === 0 ? "#18181b" : "#52525b"))
      .attr("title", (d) => d.full)
      .text((d) => d.label)
      .append("title")
      .text((d) => d.full);

    g.selectAll(".impact-bar")
      .data(items)
      .enter()
      .append("rect")
      .attr("x", (d) => (d.value >= 0 ? x(0) : x(d.value)))
      .attr("y", (d) => y(d.label) ?? 0)
      .attr("width", (d) => Math.max(2, Math.abs(x(d.value) - x(0))))
      .attr("height", y.bandwidth())
      .attr("rx", 2)
      .attr("fill", (d) => (d.value > 0 ? "#dc2626" : d.value < 0 ? "#0f766e" : "#a1a1aa"));

    // Place values outside the bar toward the chart edge to avoid Y-label collision.
    g.selectAll(".bar-val")
      .data(items)
      .enter()
      .append("text")
      .attr("x", (d) => {
        if (d.value >= 0) return Math.min(innerW - 4, x(d.value) + 6);
        // Keep negative labels to the right of the left margin (never into Y labels).
        return Math.max(x(0) + 6, x(d.value) + 6);
      })
      .attr("y", (d) => (y(d.label) ?? 0) + y.bandwidth() / 2 + 4)
      .attr("text-anchor", "start")
      .attr("font-family", FONT)
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .attr("fill", (d) => (d.value > 0 ? "#b91c1c" : d.value < 0 ? "#0f766e" : "#52525b"))
      .text((d) => formatSigned(d.value, activeM.unit));

    return () => {
      container.innerHTML = "";
    };
  }, [sim, metric]);

  return <div ref={containerRef} className="relative min-h-[225px] w-full" aria-hidden />;
}
