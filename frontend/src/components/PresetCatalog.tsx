import type { ScenarioTemplate } from "@/api/types";
import { defaultPresetChangePct } from "@/lib/scenario";

export function PresetCatalog({
  templates,
  activeTemplateId,
  disabled,
  onApply,
}: {
  templates: ScenarioTemplate[];
  activeTemplateId: string | null;
  disabled: boolean;
  onApply: (template: ScenarioTemplate, changePct: number) => void;
}) {
  if (templates.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Готови профили</p>
      <ul className="space-y-2">
        {templates.map((template) => {
          const active = template.id === activeTemplateId;
          return (
            <li key={template.id}>
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onApply(template, defaultPresetChangePct(template.change_pct_min, template.change_pct_max))
                }
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  active
                    ? "border-emerald-600 bg-emerald-50"
                    : "border-zinc-200 bg-white hover:border-zinc-300"
                }`}
              >
                <span className="font-medium text-ink-primary">{template.label_bg}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">
                  {template.intervention_type} · {template.change_pct_min}% … {template.change_pct_max}%
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}