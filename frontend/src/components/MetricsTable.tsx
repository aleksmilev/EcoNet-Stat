import type { ScenarioEffect } from "@/api/types";
import { formatEffectStatusBg, formatScenarioDelta, formatScenarioNumeric } from "@/lib/scenario";

export function MetricsTable({ effects }: { effects: ScenarioEffect[] }) {
  if (effects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-sm text-ink-muted">
        Няма ефекти за показване.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
      <table className="min-w-full text-sm">
        <caption className="px-4 py-3 text-left font-display text-sm font-semibold text-ink-primary">
          Таблица на ефектите
        </caption>
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-ink-muted">
            <th scope="col" className="px-3 py-2">
              Възел
            </th>
            <th scope="col" className="px-3 py-2">
              Показател
            </th>
            <th scope="col" className="px-3 py-2">
              База
            </th>
            <th scope="col" className="px-3 py-2">
              Сценарий
            </th>
            <th scope="col" className="px-3 py-2">
              Δ
            </th>
            <th scope="col" className="px-3 py-2">
              Статус
            </th>
          </tr>
        </thead>
        <tbody>
          {effects.map((effect) => (
            <tr key={`${effect.node_id}-${effect.indicator_id}`} className="border-b border-zinc-100">
              <td className="px-3 py-2 font-mono text-xs">{effect.node_id}</td>
              <td className="px-3 py-2">{effect.indicator_id}</td>
              <td className="px-3 py-2 tabular-nums">
                {effect.status === "UNKNOWN"
                  ? "Неизвестно"
                  : formatScenarioNumeric(effect.baseline)}
              </td>
              <td className="px-3 py-2 tabular-nums">
                {effect.status === "UNKNOWN"
                  ? "Неизвестно"
                  : formatScenarioNumeric(effect.scenario)}
              </td>
              <td className="px-3 py-2 tabular-nums">{formatScenarioDelta(effect.delta, effect.status)}</td>
              <td className="px-3 py-2">{formatEffectStatusBg(effect.status)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}