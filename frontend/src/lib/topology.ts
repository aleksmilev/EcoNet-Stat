export function formatRelationshipType(type: string): string {
  const map: Record<string, string> = {
    RESOURCE_DEPENDENCY: "Ресурсна зависимост",
    COST_TRANSMISSION: "Предаване на разходи",
    STRUCTURAL_ECONOMIC_FLOW: "Структурен поток",
    SUPPLY_CHAIN: "Верига на доставки",
    ENVIRONMENTAL_IMPACT: "Екологичен ефект",
    STATISTICAL_ASSOCIATION: "Статистическа връзка",
  };
  return map[type] ?? type;
}

export function formatWeight(weight: number | null, unit: string | null): string {
  if (weight === null || weight === undefined) {
    return "—";
  }
  return unit ? `${weight} ${unit}` : String(weight);
}