import type { ScenarioEffect } from "@/api/types";
import { formatScenarioDelta } from "@/lib/scenario";

const BAR_MAX = 160;

function barWidth(delta: number | null, status: ScenarioEffect["status"]): number {
  if (status === "UNKNOWN" || delta === null) {
    return 0;
  }
  const magnitude = Math.min(Math.abs(delta), 200000);
  return Math.max(4, (magnitude / 200000) * BAR_MAX);
}

export function ImpactChart({ effects }: { effects: ScenarioEffect[] }) {
  const supported = effects.filter((e) => e.status === "SUPPORTED" && e.delta !== null);
  const unknown = effects.filter((e) => e.status === "UNKNOWN");

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h3 className="font-display text-sm font-semibold text-ink-primary">
        Локални ефекти срещу неизвестни съседи
      </h3>
      <p className="mt-1 text-xs text-ink-muted">Само поддържани стойности имат числена дължина.</p>

      <ul className="mt-4 space-y-3" aria-label="Графика на ефектите">
        {supported.map((effect) => {
          const width = barWidth(effect.delta, effect.status);
          const negative = (effect.delta ?? 0) < 0;
          return (
            <li key={`${effect.node_id}-${effect.indicator_id}`}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-secondary">
                  {effect.node_id} · {effect.indicator_id}
                </span>
                <span className="font-mono tabular-nums text-ink-primary">
                  {formatScenarioDelta(effect.delta, effect.status)} {effect.unit}
                </span>
              </div>
              <div className="mt-1 h-3 w-full rounded bg-zinc-100">
                <div
                  className={`h-3 rounded ${negative ? "bg-emerald-600" : "bg-amber-600"}`}
                  style={{ width: `${width}px`, maxWidth: "100%" }}
                />
              </div>
            </li>
          );
        })}
        {unknown.map((effect) => (
          <li
            key={`${effect.node_id}-${effect.indicator_id}`}
            className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-ink-muted"
          >
            {effect.node_id} · {effect.indicator_id}: неизвестен ефект (без стойност)
          </li>
        ))}
      </ul>
    </div>
  );
}