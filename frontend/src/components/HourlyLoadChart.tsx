import * as d3 from "d3";
import { useEffect, useRef } from "react";

import type { HourlyPoint } from "@/lib/simulationTypes";

type Props = {
  sectorId: string;
  shortName?: string;
  series: HourlyPoint[] | null;
  isError?: boolean;
  isLoading?: boolean;
  errorMessage?: string | null;
};

export function HourlyLoadChart({
  sectorId,
  shortName,
  series,
  isError = false,
  isLoading = false,
  errorMessage = null,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !series || series.length === 0) return;

    container.innerHTML = "";

    const peakPt = series.reduce((best, pt) => (pt.load > best.load ? pt : best), series[0]!);
    const peakLoad = peakPt?.load ?? 0;

    const width = container.clientWidth || 500;
    const height = 220;
    const margin = { top: 14, right: 18, bottom: 26, left: 42 };
    const innerW = Math.max(180, width - margin.left - margin.right);
    const innerH = height - margin.top - margin.bottom;

    const svg = d3
      .select(container)
      .append("svg")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("class", "w-full h-auto block");

    const g = svg.append("g").attr("transform", `translate(${margin.left}, ${margin.top})`);

    const x = d3.scaleLinear().domain([0, 23]).range([0, innerW]);
    const y = d3
      .scaleLinear()
      .domain([0, Math.max(120, peakLoad * 1.15)])
      .range([innerH, 0]);

    series.forEach((d) => {
      if (d.tariff >= 85) {
        const slotW = innerW / 23;
        g.append("rect")
          .attr("x", Math.max(0, x(d.hour) - slotW / 2))
          .attr("y", 0)
          .attr("width", slotW)
          .attr("height", innerH)
          .attr("fill", "#fef2f2")
          .attr("opacity", 0.7);
      }
    });

    g.append("g")
      .attr("transform", `translate(0, ${innerH})`)
      .call(
        d3
          .axisBottom(x)
          .ticks(8)
          .tickFormat((d) => `${String(d).padStart(2, "0")}`),
      )
      .selectAll("text")
      .attr("class", "fill-zinc-400 text-[10px]");

    g.append("g")
      .call(d3.axisLeft(y).ticks(5))
      .selectAll("text")
      .attr("class", "fill-zinc-400 text-[10px]");

    g.selectAll(".domain").attr("stroke", "#e4e4e7");
    g.selectAll(".tick line").attr("stroke", "#f4f4f5");

    const line = d3
      .line<HourlyPoint>()
      .x((d) => x(d.hour))
      .y((d) => y(d.load))
      .curve(d3.curveMonotoneX);

    g.append("path")
      .datum(series)
      .attr("fill", "none")
      .attr("stroke", "#18181b")
      .attr("stroke-width", 2)
      .attr("d", line);

    g.selectAll("circle.load")
      .data(series)
      .enter()
      .append("circle")
      .attr("class", "load")
      .attr("cx", (d) => x(d.hour))
      .attr("cy", (d) => y(d.load))
      .attr("r", 2.5)
      .attr("fill", (d) => (d.tariff >= 85 ? "#ef4444" : "#18181b"));

    if (peakPt) {
      g.append("circle")
        .attr("cx", x(peakPt.hour))
        .attr("cy", y(peakPt.load))
        .attr("r", 5)
        .attr("fill", "none")
        .attr("stroke", "#10b981")
        .attr("stroke-width", 2);
    }

    const focusLine = g
      .append("line")
      .attr("y1", 0)
      .attr("y2", innerH)
      .attr("stroke", "#a1a1aa")
      .attr("stroke-dasharray", "3 3")
      .style("opacity", 0);

    const focusDot = g
      .append("circle")
      .attr("r", 4)
      .attr("fill", "#18181b")
      .style("opacity", 0);

    const tooltip = d3
      .select(container)
      .append("div")
      .attr(
        "class",
        "pointer-events-none absolute z-10 rounded border border-zinc-200 bg-white px-2 py-1 text-[11px] text-zinc-700 shadow-sm",
      )
      .style("opacity", 0);

    g.append("rect")
      .attr("width", innerW)
      .attr("height", innerH)
      .attr("fill", "transparent")
      .on("mousemove", (event) => {
        const [mx] = d3.pointer(event);
        const hour = Math.round(x.invert(mx));
        const pt = series.find((s) => s.hour === hour) ?? series[Math.max(0, Math.min(23, hour))];
        if (!pt) return;
        focusLine.attr("x1", x(pt.hour)).attr("x2", x(pt.hour)).style("opacity", 1);
        focusDot.attr("cx", x(pt.hour)).attr("cy", y(pt.load)).style("opacity", 1);
        tooltip
          .style("opacity", 1)
          .style("left", `${margin.left + x(pt.hour) + 8}px`)
          .style("top", `${margin.top + y(pt.load) - 28}px`)
          .text(
            `${String(pt.hour).padStart(2, "0")}:00 ч. · ${pt.load} kW · Тарифа ${pt.tariff}`,
          );
      })
      .on("mouseleave", () => {
        focusLine.style("opacity", 0);
        focusDot.style("opacity", 0);
        tooltip.style("opacity", 0);
      });

    return () => {
      container.innerHTML = "";
    };
  }, [sectorId, series]);

  if (isError) {
    return (
      <div className="relative flex min-h-[225px] w-full items-center justify-center px-4 text-center text-xs text-red-600">
        {errorMessage ?? "Неуспешно зареждане на товаров профил"}
      </div>
    );
  }

  if (!series || series.length === 0) {
    return (
      <div className="relative flex min-h-[225px] w-full items-center justify-center text-xs text-zinc-400">
        {isLoading ? "Зареждане на товаров профил…" : "Няма данни за товаров профил"}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative min-h-[225px] w-full"
      aria-label={`24-часов товаров профил — ${shortName ?? sectorId}`}
    />
  );
}
