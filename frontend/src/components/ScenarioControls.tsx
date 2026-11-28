import type { ScenarioTemplate } from "@/api/types";
import { formatChangePctLabel } from "@/lib/scenario";

export function ScenarioControls({
  template,
  changePct,
  disabled,
  onChangePct,
  onReset,
}: {
  template: ScenarioTemplate | null;
  changePct: number;
  disabled: boolean;
  onChangePct: (value: number) => void;
  onReset: () => void;
}) {
  if (!template) {
    return null;
  }

  const sliderId = "scenario-change-pct";

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Параметри</p>
      <p className="mt-1 font-display text-sm font-semibold text-ink-primary">{template.label_bg}</p>

      <div className="mt-4">
        <label htmlFor={sliderId} className="flex items-center justify-between text-sm text-ink-secondary">
          <span>Промяна на потребление</span>
          <span className="font-mono tabular-nums font-medium text-emerald-800">
            {formatChangePctLabel(changePct)}
          </span>
        </label>
        <input
          id={sliderId}
          type="range"
          min={template.change_pct_min}
          max={template.change_pct_max}
          step={1}
          disabled={disabled}
          value={changePct}
          onChange={(e) => onChangePct(Number(e.target.value))}
          className="mt-2 w-full accent-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          aria-valuemin={template.change_pct_min}
          aria-valuemax={template.change_pct_max}
          aria-valuenow={changePct}
        />
        <div className="mt-1 flex justify-between text-xs text-ink-muted">
          <span>{formatChangePctLabel(template.change_pct_min)}</span>
          <span>{formatChangePctLabel(template.change_pct_max)}</span>
        </div>
      </div>

      <div className="mt-4 border-t border-zinc-100 pt-3">
        <button
          type="button"
          disabled={disabled}
          onClick={onReset}
          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium text-ink-primary transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Нулиране (база 0%)
        </button>
      </div>
    </div>
  );
}