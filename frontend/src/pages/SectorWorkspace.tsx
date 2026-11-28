import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  fetchObservations,
  fetchSector,
  fetchSectorState,
  fetchTopology,
} from "@/api/client";
import type { TopologyEdge } from "@/api/types";
import { HistoricalChart } from "@/components/HistoricalChart";
import { KpiStrip } from "@/components/KpiStrip";
import { RelationshipInspector } from "@/components/RelationshipInspector";
import { SourceDetails } from "@/components/SourceDetails";
import { TopologyGraph } from "@/components/TopologyGraph";
import { useScope } from "@/hooks/useScope";
import { formatCategory, formatCoverageStatus } from "@/lib/format";

export function SectorWorkspace() {
  const { id } = useParams<{ id: string }>();
  const { scope } = useScope();
  const sectorId = id ?? "";
  const [selectedEdge, setSelectedEdge] = useState<TopologyEdge | null>(null);

  const sectorQuery = useQuery({
    queryKey: ["sector", sectorId],
    queryFn: () => fetchSector(sectorId),
    enabled: Boolean(sectorId),
  });
  const stateQuery = useQuery({
    queryKey: ["sector-state", sectorId, scope],
    queryFn: () => fetchSectorState(sectorId, scope),
    enabled: Boolean(sectorId),
  });
  const observationsQuery = useQuery({
    queryKey: ["observations", sectorId, scope],
    queryFn: () =>
      fetchObservations({
        scope,
        sectorId,
        limit: 120,
      }),
    enabled: Boolean(sectorId),
  });
  const topologyQuery = useQuery({
    queryKey: ["topology", sectorId, scope],
    queryFn: () => fetchTopology(sectorId, scope),
    enabled: Boolean(sectorId),
  });

  if (!sectorId) {
    return <p className="text-sm text-ink-muted">Липсва идентификатор на сектор.</p>;
  }

  const loading = sectorQuery.isLoading || stateQuery.isLoading;
  const sector = sectorQuery.data?.data.sector;
  const state = stateQuery.data?.data;
  const observations = observationsQuery.data?.data ?? [];
  const topology = topologyQuery.data?.data;
  const err =
    sectorQuery.error ?? stateQuery.error ?? observationsQuery.error ?? topologyQuery.error;

  const catalogTo = scope === "DEMO" ? "/?scope=DEMO" : "/";

  return (
    <div>
      <p className="mb-4 text-sm">
        <Link to={catalogTo} className="text-emerald-800 underline">
          ← Каталог
        </Link>
      </p>

      {loading ? (
        <p className="text-sm text-ink-muted">Зареждане…</p>
      ) : sector ? (
        <header className="mb-8">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
            {formatCategory(sector.category)}
            {sector.coverage_status
              ? ` · ${formatCoverageStatus(sector.coverage_status)}`
              : null}
          </p>
          <h1 className="font-display text-3xl font-bold text-ink-primary">{sector.label_bg}</h1>
          {sector.description_bg ? (
            <p className="mt-2 max-w-3xl text-sm text-ink-secondary">{sector.description_bg}</p>
          ) : null}
        </header>
      ) : (
        <p className="text-sm text-ink-muted">Секторът не е намерен.</p>
      )}

      {err ? (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {err instanceof Error ? err.message : "Грешка при зареждане"}
        </p>
      ) : null}

      {state ? (
        <>
          <section aria-labelledby="kpi-heading" className="mb-8">
            <h2 id="kpi-heading" className="mb-4 font-display text-lg font-semibold">
              Текущи показатели
            </h2>
            <KpiStrip state={state} />
          </section>

          <section aria-labelledby="history-heading" className="mb-8">
            <h2 id="history-heading" className="mb-4 font-display text-lg font-semibold">
              История
            </h2>
            <HistoricalChart observations={observations} scope={scope} />
          </section>

          <SourceDetails observations={observations} />

          <section aria-labelledby="topology-heading" className="mb-8 mt-10">
            <h2 id="topology-heading" className="mb-2 font-display text-lg font-semibold">
              Топология
            </h2>
            <p className="mb-4 max-w-3xl text-sm text-ink-secondary">
              Структурни връзки между сектори и икономически дейности — само от API, без симулирани
              ефекти.
            </p>
            {topologyQuery.isLoading ? (
              <p className="text-sm text-ink-muted">Зареждане на топология…</p>
            ) : topology && topology.edges.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-ink-muted">
                {scope === "LIVE"
                  ? "Няма публикувани структурни връзки за този сектор в LIVE обхват."
                  : "Няма DEMO връзки за този сектор."}
              </div>
            ) : topology ? (
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
                <TopologyGraph
                  graph={topology}
                  selectedEdgeId={selectedEdge?.id ?? null}
                  onSelectEdge={(edge) => setSelectedEdge(edge)}
                />
                <RelationshipInspector edge={selectedEdge} scope={scope} />
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </div>
  );
}