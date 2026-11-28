import { Link } from "react-router-dom";

import type { Sector } from "@/api/types";
import { formatCoverageStatus } from "@/lib/format";

export function SectorCard({ sector, scope }: { sector: Sector; scope: string }) {
  const q = scope === "DEMO" ? "?scope=DEMO" : "";
  return (
    <Link
      to={`/sectors/${sector.id}${q}`}
      className="block rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
    >
      <h2 className="font-display text-lg font-semibold text-ink-primary">{sector.label_bg}</h2>
      <p className="mt-1 text-sm text-ink-secondary line-clamp-2">{sector.description_bg}</p>
      <p className="mt-3 text-xs font-medium text-ink-muted">
        Покритие: {formatCoverageStatus(sector.coverage_status)}
      </p>
    </Link>
  );
}