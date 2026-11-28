import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchSimulationPresets } from "@/api/simulation";
import { useSimulation } from "@/context/SimulationContext";

const PAGE_SIZE = 2;

export function PresetGallery({
  variant,
  activeSectorId,
}: {
  variant: "catalog" | "workspace";
  activeSectorId?: string;
}) {
  const navigate = useNavigate();
  const { applyPreset, activePresetId, sectors } = useSimulation();
  const [filter, setFilter] = useState<string>("all");
  const [page, setPage] = useState(0);

  const presetsQuery = useQuery({
    queryKey: ["simulation-presets"],
    queryFn: () => fetchSimulationPresets(),
    staleTime: 60_000,
  });

  const presets = useMemo(
    () => presetsQuery.data?.data ?? [],
    [presetsQuery.data?.data],
  );
  const sectorIds = useMemo(() => sectors.map((s) => s.id), [sectors]);
  const sectorById = useMemo(() => new Map(sectors.map((s) => [s.id, s])), [sectors]);

  const filterOptions = useMemo(
    () => [
      { id: "all", label: "Всички" },
      ...sectorIds.map((id) => ({ id, label: sectorById.get(id)?.shortName ?? id })),
    ],
    [sectorIds, sectorById],
  );

  const grouped = useMemo(() => {
    const ids = filter === "all" ? sectorIds : sectorIds.filter((id) => id === filter);
    return ids
      .map((id) => ({
        sector: sectorById.get(id)!,
        presets: presets.filter((p) => p.sectorId === id),
      }))
      .filter((g) => g.sector && g.presets.length > 0);
  }, [filter, sectorIds, sectorById, presets]);

  const pageCount = Math.max(1, Math.ceil(grouped.length / PAGE_SIZE));
  const pageSafe = Math.min(page, pageCount - 1);
  const visible = grouped.slice(pageSafe * PAGE_SIZE, pageSafe * PAGE_SIZE + PAGE_SIZE);

  const sectionId = variant === "catalog" ? "catalog-presets-section" : "presets-section";

  return (
    <section
      id={sectionId}
      className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-zinc-100 pb-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-base font-bold text-zinc-950 sm:text-lg">
            Готови конфигурирани сценарии по сектори
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 sm:text-sm">
            {variant === "catalog"
              ? "Изберете предварително настроен модел по сектор, за да отворите директно неговата топология и доказателство за непрехвърляне."
              : "Изберете предварително настроен модел по сектор, за да заредите неговите параметри и да проверите дали намаленията се прехвърлят."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {filterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setFilter(opt.id);
                  setPage(0);
                }}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-6">
        {visible.map(({ sector, presets: sectorPresets }) => (
          <div key={sector.id} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="rounded bg-zinc-900 px-2 py-0.5 font-code text-[11px] font-medium text-white">
                {sector.code}
              </span>
              <span className="text-sm font-semibold text-zinc-900">{sector.fullName}</span>
              <span className="text-[11px] text-zinc-400">{sectorPresets.length} конфигурации</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {sectorPresets.map((preset) => {
                const selected = activePresetId === preset.id && activeSectorId === sector.id;
                const good = preset.statusType === "good";
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      // Presets of another sector open that sector's workspace;
                      // applying them in place would mix two sectors on one page.
                      if (variant === "catalog" || sector.id !== activeSectorId) {
                        navigate(`/sectors/${sector.id}`, {
                          state: { presetId: preset.id, params: preset.params },
                        });
                      } else {
                        applyPreset(sector.id, preset.params, preset.id);
                      }
                    }}
                    className={`flex cursor-pointer flex-col justify-between space-y-3.5 rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-zinc-900 bg-zinc-50/70 ring-1 ring-zinc-900"
                        : "border-zinc-200 bg-white hover:border-zinc-400"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            good
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${good ? "bg-emerald-500" : "bg-red-500"}`}
                          />
                          {preset.badge}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-zinc-950">{preset.title}</h3>
                      <p className="text-xs leading-relaxed text-zinc-600">{preset.summary}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 border-t border-zinc-100 pt-3">
                      {preset.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-code text-[11px] text-zinc-700"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <nav
        aria-label="Странициране на готовите сценарии"
        className="flex flex-col justify-between gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:items-center"
      >
        <span className="text-xs text-zinc-500">
          Показани {visible.length} от {grouped.length} сектора
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageSafe <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="h-8 rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 disabled:pointer-events-none disabled:opacity-40"
          >
            Назад
          </button>
          {Array.from({ length: pageCount }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i)}
              className={`h-8 w-8 rounded-md border font-code text-xs font-medium transition ${
                i === pageSafe
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={pageSafe >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            className="h-8 rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 disabled:pointer-events-none disabled:opacity-40"
          >
            Напред
          </button>
        </div>
      </nav>
    </section>
  );
}
