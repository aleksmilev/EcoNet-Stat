const numberBg = new Intl.NumberFormat("bg-BG", { maximumFractionDigits: 4 });

export function formatCoverageStatus(status: string | undefined): string {
  const map: Record<string, string> = {
    verified: "Потвърдено",
    partial: "Частично",
    indicative_only: "Само ориентир",
    blocked: "Блокирано",
  };
  return status ? (map[status] ?? status) : "Неизвестно";
}

/** Catalog filter labels — aligned with sector.categoryLabel vocabulary. */
export function formatCategory(category: string | undefined): string {
  const map: Record<string, string> = {
    primary: "Агро и ресурси",
    transport: "Транспорт и вериги",
    buildings: "Сгради и услуги",
    industry: "Индустрия и строителство",
  };
  return category ? (map[category] ?? category) : "Други";
}

export function formatObservationValue(
  value: number | null | undefined,
  missingReason: string | null | undefined,
): { text: string; isMissing: boolean } {
  if (value === null || value === undefined) {
    return { text: missingReason ? "—" : "Няма данни", isMissing: true };
  }
  return { text: numberBg.format(value), isMissing: false };
}

export function formatPeriod(start?: string, end?: string): string {
  if (!start) {
    return "—";
  }
  if (!end) {
    return start;
  }
  return `${start} → ${end}`;
}

export function filterSectors<T extends { label_bg: string; category?: string }>(
  sectors: T[],
  category: string | null,
  query: string,
): T[] {
  const q = query.trim().toLowerCase();
  return sectors.filter((s) => {
    if (category && s.category !== category) {
      return false;
    }
    if (!q) {
      return true;
    }
    return s.label_bg.toLowerCase().includes(q);
  });
}