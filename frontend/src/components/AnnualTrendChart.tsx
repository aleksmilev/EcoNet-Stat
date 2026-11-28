import * as d3 from "d3";
import { useEffect, useRef } from "react";

import type { AnnualMonthlyResult } from "@/lib/simulationTypes";
import { formatSigned } from "@/lib/simFormat";

type MetricKey = "energy" | "cost" | "co2";
type Horizon = "annual" | "monthly";

const UNIT_MAP: Record<MetricKey, string> = {
  energy: "kWh",
  cost: "€",
  co2: "kg CO₂",
};

type Props = {
  amData: AnnualMonthlyResult;
  metric: MetricKey;
  timeHorizon: Horizon;
  selectedMonthIdx: number;
  onSelectMonth: (index: number) => void;
};

export function AnnualTrendChart({
  amData,
  metric,
  timeHorizon,
  selectedMonthIdx,
  onSelectMonth,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = "";

    const unit = UNIT_MAP[metric];
    const data = amData.months.map((m) => ({
      index: m.index,
      month: m.shortName,
      fullName: m.fullName,
      focal: m.focal[metric],
      neighbors: m.neighbors[metric],
    }));

    const width = container.clientWidth || 860;
    const height = 240;
    const margin = { top: 18, right: 24, bottom: 28, left: 64 };
    const innerW = Math.max(220, width - margin.left - margin.right);
    const innerH = height - margin.top - margin.bottom;

    const allVals = data.flatMap((d) => [d.focal, d.neighbors, 0]);
    const minVal = Math.min(-200, (d3.min(allVals) ?? -200) * 1.15);
    const maxVal = Math.max(150, (d3.max(allVals) ?? 150) * 1.2);

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("class", "w-full h-auto block select-none");

    const g = svg.append("g").attr("transform", `translate(${margin.left}, ${margin.top})`);

    const x = d3
      .scalePoint()
      .domain(data.map((d) => d.month))
      .range([0, innerW])
      .padding(0.25);

    const y = d3.scaleLinear().domain([minVal, maxVal]).range([innerH, 0]);

    if (maxVal > 0) {
      g.append("rect")
        .attr("x", 0)
        .attr("y", 0)
        .attr("width", innerW)
        .attr("height", y(0))
        .attr("fill", "#fef2f2")
        .attr("opacity", 0.55);
    }

    g.append("g")
      .call(d3.axisLeft(y).ticks(5).tickSize(-innerW).tickFormat((d) => `${d}`))
      .call((ax) => ax.select(".domain").remove())
      .call((ax) => ax.selectAll("line").attr("stroke", "#f4f4f5"))
      .call((ax) =>
        ax.selectAll("text").attr("font-family", "JetBrains Mono, monospace").attr("font-size", "10px").attr("fill", "#71717a"),
      );

    g.append("line")
      .attr("x1", 0)
      .attr("x2", innerW)
      .attr("y1", y(0))
      .attr("y2", y(0))
      .attr("stroke", "#71717a")
      .attr("stroke-width", 1.2);

    if (timeHorizon === "monthly") {
      const selM = data[selectedMonthIdx];
      if (selM) {
        g.append("line")
          .attr("x1", x(selM.month) ?? 0)
          .attr("x2", x(selM.month) ?? 0)
          .attr("y1", 0)
          .attr("y2", innerH)
          .attr("stroke", "#18181b")
          .attr("stroke-width", 1.5)
          .attr("stroke-dasharray", "3,3");
      }
    }

    g.append("g")
      .attr("transform", `translate(0, ${innerH})`)
      .call(d3.axisBottom(x))
      .call((ax) => ax.select(".domain").attr("stroke", "#e4e4e7"))
      .call((ax) => ax.selectAll("line").remove())
      .call((ax) =>
        ax
          .selectAll("text")
          .attr("font-family", "JetBrains Mono, monospace")
          .attr("font-size", "10.5px")
          .attr("fill", "#52525b"),
      );

    const lineFocal = d3
      .line<(typeof data)[number]>()
      .x((d) => x(d.month) ?? 0)
      .y((d) => y(d.focal))
      .curve(d3.curveMonotoneX);

    const lineNeighbors = d3
      .line<(typeof data)[number]>()
      .x((d) => x(d.month) ?? 0)
      .y((d) => y(d.neighbors))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", "#059669")
      .attr("stroke-width", 2.4)
      .attr("d", lineFocal);

    g.append("path")
      .datum(data)
      .attr("fill", "none")
      .attr("stroke", amData.allClean ? "#18181b" : "#dc2626")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "5,4")
      .attr("d", lineNeighbors);

    const tooltip = d3
      .select(container)
      .append("div")
      .attr(
        "class",
        "pointer-events-none absolute top-2 right-3 bg-zinc-900 text-white text-[11px] font-code px-2.5 py-1 rounded shadow-xs opacity-0 transition-opacity",
      );

    const colW = innerW / 12;

    data.forEach((d) => {
      const isSelectedMonth = timeHorizon === "monthly" && d.index === selectedMonthIdx;
      const monthX = x(d.month) ?? 0;

      g.append("circle")
        .attr("cx", monthX)
        .attr("cy", y(d.focal))
        .attr("r", isSelectedMonth ? 5.5 : 3.5)
        .attr("fill", "#059669")
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1.5);

      g.append("circle")
        .attr("cx", monthX)
        .attr("cy", y(d.neighbors))
        .attr("r", isSelectedMonth ? 5.5 : 3.5)
        .attr("fill", d.neighbors <= 0 ? "#18181b" : "#dc2626")
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1.5);

      g.append("rect")
        .attr("x", monthX - colW / 2)
        .attr("y", 0)
        .attr("width", colW)
        .attr("height", innerH)
        .attr("fill", "transparent")
        .attr("class", "cursor-pointer")
        .on("click", () => onSelectMonth(d.index))
        .on("mouseenter", () => {
          tooltip
            .style("opacity", 1)
            .text(
              `${d.fullName}: Целеви ${formatSigned(d.focal, unit)} | Съседни ${formatSigned(d.neighbors, unit)}`,
            );
        })
        .on("mouseleave", () => {
          tooltip.style("opacity", 0);
        });
    });

    return () => {
      container.innerHTML = "";
    };
  }, [amData, metric, timeHorizon, selectedMonthIdx, onSelectMonth]);

  return <div ref={containerRef} className="relative min-h-[225px] w-full" aria-hidden />;
}