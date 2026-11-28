import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DatasetScope, Observation } from "@/api/types";

export function HistoricalChart({
  observations,
  scope,
}: {
  observations: Observation[];
  scope: DatasetScope;
}) {
  const points = observations
    .filter((o) => o.value !== null && o.value !== undefined)
    .map((o) => ({
      period: o.period?.start ?? "?",
      value: o.value as number,
      unit: o.unit ?? "",
    }));

  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-ink-muted">
        Няма исторически точки за графика — само текущ период или липсващи стойности.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      {scope === "DEMO" && (
        <p className="mb-2 text-xs font-medium text-amber-800">Синтетични DEMO данни</p>
      )}
      <div className="h-56 w-full" aria-label="Историческа графика">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <XAxis dataKey="period" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => [v, points[0]?.unit ?? ""]} />
            <Line type="monotone" dataKey="value" stroke="#059669" strokeWidth={2} dot />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}