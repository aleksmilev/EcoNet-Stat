import type { SectorState } from "@/api/types";
import { formatObservationValue, formatPeriod } from "@/lib/format";

export function KpiStrip({ state }: { state: SectorState }) {
  if (state.entries.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-sm text-ink-muted">
        Няма налични данни за избрания режим.
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {state.entries.map((entry) => {
        const obs = entry.observation;
        const { text, isMissing } = formatObservationValue(obs.value, obs.missing_reason);
        return (
          <article
            key={`${entry.indicator_id}-${entry.activity_id}`}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
              {entry.indicator_id}
            </p>
            <p
              className={`mt-2 font-display text-2xl font-bold tabular-nums ${
                isMissing ? "text-ink-muted" : "text-ink-primary"
              }`}
            >
              {text}
              {!isMissing && obs.unit ? (
                <span className="ml-1 text-sm font-normal text-ink-secondary"> {obs.unit}</span>
              ) : null}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Период: {formatPeriod(obs.period?.start, obs.period?.end_exclusive)}
            </p>
          </article>
        );
      })}
    </div>
  );
}