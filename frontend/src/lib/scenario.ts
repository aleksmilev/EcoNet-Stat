import type { ScenarioEffect, ScenarioEffectStatus } from "@/api/types";

export const SCENARIO_DEBOUNCE_MS = 300;

export function formatScenarioNumeric(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return new Intl.NumberFormat("bg-BG", { maximumFractionDigits: 2 }).format(value);
}

export function formatScenarioDelta(value: number | null | undefined, status: ScenarioEffectStatus): string {
  if (status === "UNKNOWN") {
    return "Неизвестно";
  }
  if (value === null || value === undefined) {
    return "—";
  }
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatScenarioNumeric(value)}`;
}

export function formatEffectStatusBg(status: ScenarioEffectStatus): string {
  return status === "SUPPORTED" ? "Поддържан" : "Неизвестен";
}

export function buildEffectByNodeId(
  effects: ScenarioEffect[] | undefined,
): Record<string, ScenarioEffectStatus> {
  const map: Record<string, ScenarioEffectStatus> = {};
  if (!effects) {
    return map;
  }
  for (const effect of effects) {
    map[effect.node_id] = effect.status;
  }
  return map;
}

/** Ignore evaluate responses whose request token is older than the latest fired request. */
export function shouldApplyEvaluateResult(
  responseToken: number,
  latestToken: number,
): boolean {
  return responseToken === latestToken;
}

export function defaultPresetChangePct(min: number, max: number): number {
  if (min <= -10 && max >= -10) {
    return -10;
  }
  return Math.round((min + max) / 2);
}

export function formatChangePctLabel(changePct: number): string {
  const prefix = changePct > 0 ? "+" : "";
  return `${prefix}${changePct}%`;
}