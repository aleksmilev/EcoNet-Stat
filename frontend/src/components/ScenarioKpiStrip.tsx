import type { ScenarioEvaluateSupported } from "@/api/types";
import { formatScenarioDelta, formatScenarioNumeric } from "@/lib/scenario";

export function ScenarioKpiStrip({
  result,
  stale,
  pending,
}: {
  result: ScenarioEvaluateSupported | null;
  stale: boolean;
  pending: boolean;
}) {
  if (!result) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-sm text-ink-muted">
        Няма изчислен хипотетичен сценарий.
      </div>
    );
  }

  const statusLabel = pending ? "Изчисляване…" : stale ? "Остарял резултат" : "Актуален";

  return (
    <div className="space-y-2">
      <p className="text-xs text-ink-muted" aria-live="polite">
        Хипотетичен сценарий · <span className="font-medium">{statusLabel}</span>
      </p>
      <div className="grid gap-4 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 rounded-xl border border-zinc-200 bg-white shadow-sm">
        <article className="p-4">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Разход енергия Δ</p>
          <p className="mt-2 font-display text-xl font-bold tabular-nums text-ink-primary">
            {formatScenarioDelta(result.deltas.energy_expenditure_eur, "SUPPORTED")}
            <span className="ml-1 text-sm font-normal text-ink-secondary">EUR</span>
          </p>
        </article>
        <article className="p-4">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Потребление Δ</p>
          <p className="mt-2 font-display text-xl font-bold tabular-nums text-ink-primary">
            {formatScenarioDelta(result.deltas.electricity_consumption_mwh, "SUPPORTED")}
            <span className="ml-1 text-sm font-normal text-ink-secondary">MWh</span>
          </p>
        </article>
        <article className="p-4">
          <p className="text-xs uppercase tracking-wide text-ink-muted">Разход (сценарий)</p>
          <p className="mt-2 font-display text-xl font-bold tabular-nums text-ink-primary">
            {formatScenarioNumeric(result.scenario.energy_expenditure_eur)}
            <span className="ml-1 text-sm font-normal text-ink-secondary">EUR</span>
          </p>
        </article>
      </div>
    </div>
  );
}