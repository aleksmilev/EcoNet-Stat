import { useQuery } from "@tanstack/react-query";

import { fetchRelationshipEvidence } from "@/api/client";
import type { DatasetScope, TopologyEdge } from "@/api/types";
import { formatRelationshipType, formatWeight } from "@/lib/topology";

export function RelationshipInspector({
  edge,
  scope,
}: {
  edge: TopologyEdge | null;
  scope: DatasetScope;
}) {
  const evidenceQuery = useQuery({
    queryKey: ["relationship-evidence", edge?.id, scope],
    queryFn: () => fetchRelationshipEvidence(edge!.id, scope),
    enabled: Boolean(edge?.id),
  });

  if (!edge) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-ink-muted">
        Изберете връзка от графиката или списъка, за да видите описание и доказателства.
      </p>
    );
  }

  const payload = evidenceQuery.data?.data;
  const loading = evidenceQuery.isLoading;
  const err = evidenceQuery.error;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
        {formatRelationshipType(edge.type)}
      </p>
      <p className="mt-1 font-display text-lg font-semibold text-ink-primary">Детайли на връзката</p>
      <p className="mt-2 text-sm text-ink-secondary">{edge.description_bg}</p>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-ink-muted">Тежест</dt>
          <dd>{formatWeight(edge.weight, edge.weight_unit)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Статус</dt>
          <dd>{edge.status}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Сценарии</dt>
          <dd>{edge.scenario_supported ? "Поддържани" : "Не са налични"}</dd>
        </div>
      </dl>

      <h3 className="mt-6 font-display text-sm font-semibold">Доказателства</h3>
      {loading ? <p className="mt-2 text-sm text-ink-muted">Зареждане…</p> : null}
      {err ? (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {err instanceof Error ? err.message : "Грешка"}
        </p>
      ) : null}
      {!loading && payload ? (
        payload.evidence.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">Няма записани доказателства за тази връзка.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {payload.evidence.map((ev) => (
              <li key={ev.id} className="rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-sm">
                <p className="font-medium text-ink-primary">{ev.stance}</p>
                <p className="mt-1 text-ink-secondary">{ev.excerpt_bg ?? ev.excerpt_en}</p>
                {ev.source_locator?.url ? (
                  <a
                    href={ev.source_locator.url}
                    className="mt-2 inline-block text-xs text-emerald-800 underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {ev.source_locator.label ?? "Източник"}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}