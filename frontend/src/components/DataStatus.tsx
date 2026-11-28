import { useQuery } from "@tanstack/react-query";

import { fetchFreshness } from "@/api/client";

export function DataStatus() {
  const { data, isLoading } = useQuery({
    queryKey: ["freshness"],
    queryFn: () => fetchFreshness(),
    staleTime: 60_000,
  });
  if (isLoading || !data) {
    return <span className="text-xs text-ink-muted">Свежест…</span>;
  }
  const latest = data.data
    .map((e) => e.last_retrieved_at)
    .filter(Boolean)
    .sort()
    .at(-1);
  return (
    <span className="text-xs text-ink-muted" title="Последно събиране">
      Актуализация: {latest ? new Date(latest).toLocaleString("bg-BG") : "—"}
    </span>
  );
}