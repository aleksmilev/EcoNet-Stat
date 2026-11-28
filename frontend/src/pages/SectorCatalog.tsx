import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { fetchCoverage, fetchSectors } from "@/api/client";
import { SectorCard } from "@/components/SectorCard";
import { SectorFilters } from "@/components/SectorFilters";
import { useScope } from "@/hooks/useScope";
import { filterSectors } from "@/lib/format";

export function SectorCatalog() {
  const { scope } = useScope();
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const sectorsQuery = useQuery({
    queryKey: ["sectors"],
    queryFn: () => fetchSectors(),
  });
  const coverageQuery = useQuery({
    queryKey: ["coverage"],
    queryFn: () => fetchCoverage(),
  });

  const enriched = useMemo(() => {
    const sectors = sectorsQuery.data?.data ?? [];
    const cov = coverageQuery.data?.data;
    if (!cov) {
      return sectors;
    }
    const byId = new Map(cov.sectors.map((s) => [s.id, s.coverage_status]));
    return sectors.map((s) => ({
      ...s,
      coverage_status: s.coverage_status ?? byId.get(s.id),
    }));
  }, [sectorsQuery.data, coverageQuery.data]);

  const visible = useMemo(
    () => filterSectors(enriched, category, query),
    [enriched, category, query],
  );

  const loading = sectorsQuery.isLoading || coverageQuery.isLoading;
  const error = sectorsQuery.error ?? coverageQuery.error;

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-primary">
          Каталог на сектори
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
          Преглед на публикувани индикатори по сектор. Режим{" "}
          <span className="font-medium text-ink-primary">{scope}</span> задава какви наблюдения се
          показват в работното пространство.
        </p>
      </header>

      <SectorFilters
        category={category}
        query={query}
        onCategory={setCategory}
        onQuery={setQuery}
      />

      {error ? (
        <p className="mt-6 text-sm text-red-600" role="alert">
          {error instanceof Error ? error.message : "Грешка при зареждане"}
        </p>
      ) : null}

      {loading ? (
        <p className="mt-8 text-sm text-ink-muted">Зареждане на сектори…</p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((sector) => (
            <SectorCard key={sector.id} sector={sector} scope={scope} />
          ))}
        </div>
      )}

      {!loading && visible.length === 0 ? (
        <p className="mt-8 text-sm text-ink-muted">Няма сектори за избраните филтри.</p>
      ) : null}
    </div>
  );
}