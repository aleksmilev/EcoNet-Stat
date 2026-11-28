import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchSectors } from "@/api/client";
import { PresetGallery } from "@/components/PresetGallery";
import { SectorIcon } from "@/components/SectorIcon";
import { useSimulation } from "@/context/SimulationContext";

const CATEGORIES = [
  { id: "all", label: "Всички" },
  { id: "primary", label: "Агро и ресурси" },
  { id: "transport", label: "Транспорт и логистика" },
  { id: "buildings", label: "Сгради и услуги" },
  { id: "industry", label: "Индустрия" },
];

export function SectorCatalog() {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const { sectors, sectorsLoading, sectorsError } = useSimulation();

  const apiSectors = useQuery({
    queryKey: ["sectors"],
    queryFn: () => fetchSectors(),
  });

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sectors.filter((sec) => {
      if (category !== "all" && sec.category !== category) return false;
      if (!q) return true;
      return (
        sec.shortName.toLowerCase().includes(q) ||
        sec.fullName.toLowerCase().includes(q) ||
        sec.categoryLabel.toLowerCase().includes(q) ||
        sec.catalogDesc.toLowerCase().includes(q) ||
        sec.connectedLabels.some((lbl) => lbl.toLowerCase().includes(q))
      );
    });
  }, [sectors, category, query]);

  const apiCount = apiSectors.data?.data?.length;

  return (
    <div className="mx-auto w-full max-w-[1360px] flex-grow space-y-7 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <section className="flex flex-col justify-between gap-6 rounded-xl border border-zinc-200 bg-white p-6 sm:p-7 lg:flex-row lg:items-center">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 font-code text-xs text-zinc-500">
            <span className="rounded bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-700">TEMA 7</span>
            <span>Устойчив и икономичен софтуер · Междусекторен баланс</span>
            {apiCount != null ? (
              <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                API · {apiCount} сектора
              </span>
            ) : null}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            Сектори и междусекторни зависимости
          </h1>
          <p className="text-xs leading-relaxed text-zinc-600 sm:text-sm">
            Изберете конкретен икономически сектор, за да докажете, че намаляването на{" "}
            <strong className="font-semibold text-zinc-900">потреблението на енергия</strong>,{" "}
            <strong className="font-semibold text-zinc-900">финансовите разходи</strong> и{" "}
            <strong className="font-semibold text-zinc-900">въглеродните емисии</strong> в него не
            води до прехвърлянето им в съседните сектори.
          </p>
        </div>

        <div className="grid shrink-0 grid-cols-3 divide-x divide-zinc-200 rounded-lg border border-zinc-200 bg-zinc-50/60">
          <div className="px-4 py-3 sm:px-5">
            <div className="text-[11px] font-medium text-zinc-500">Сектори</div>
            <div className="mt-0.5 font-mono-num text-lg font-bold text-zinc-950 sm:text-xl">
              {sectors.length || 8}
            </div>
            <div className="mt-0.5 text-[11px] text-zinc-400">не-ИТ индустрии</div>
          </div>
          <div className="px-4 py-3 sm:px-5">
            <div className="text-[11px] font-medium text-zinc-500">Критерии</div>
            <div className="mt-0.5 font-mono-num text-lg font-bold text-zinc-950 sm:text-xl">3</div>
            <div className="mt-0.5 text-[11px] text-zinc-400">kWh · € · CO₂</div>
          </div>
          <div className="px-4 py-3 sm:px-5">
            <div className="text-[11px] font-medium text-zinc-500">Хоризонт</div>
            <div className="mt-0.5 font-mono-num text-lg font-bold text-zinc-950 sm:text-xl">12 мес.</div>
            <div className="mt-0.5 text-[11px] text-zinc-400">годишен и месечен</div>
          </div>
        </div>
      </section>

      <section
        aria-label="Филтриране на сектори"
        className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
        <div className="relative w-full sm:w-64">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
            />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Търсене на сектор..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-1.5 pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none"
          />
        </div>
      </section>

      <section aria-label="Списък със сектори">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {sectorsError ? (
            <div className="col-span-full space-y-2 rounded-xl border border-red-200 bg-red-50 p-8 text-center">
              <div className="text-sm font-semibold text-red-800">Неуспешно зареждане на сектори</div>
              <p className="text-xs text-red-700">{sectorsError}</p>
            </div>
          ) : sectorsLoading && visible.length === 0 ? (
            <div className="col-span-full rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
              Зареждане на сектори…
            </div>
          ) : visible.length === 0 ? (
            <div className="col-span-full space-y-2 rounded-xl border border-zinc-200 bg-white p-8 text-center">
              <div className="text-sm font-semibold text-zinc-900">
                Няма намерени сектори по зададения критерий
              </div>
              <p className="text-xs text-zinc-500">Опитайте с друга ключова дума или изчистете филтъра.</p>
            </div>
          ) : (
            visible.map((sec) => (
              <Link
                key={sec.id}
                to={`/sectors/${sec.id}`}
                className="sector-catalog-card flex cursor-pointer flex-col justify-between space-y-4 rounded-xl border border-zinc-200 bg-white p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-zinc-200/80 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                      {sec.categoryLabel}
                    </span>
                    <span className="font-mono-num text-[11px] text-zinc-400">
                      {sec.neighbors.length} връзки
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white">
                      <SectorIcon sectorId={sec.id} className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold leading-snug text-zinc-950">{sec.shortName}</h2>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-400">{sec.fullName}</p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-600">{sec.catalogDesc}</p>
                </div>
                <div className="space-y-3 border-t border-zinc-100 pt-3">
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                      Свързани сектори ({sec.connectedLabels.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {sec.connectedLabels.map((lbl) => (
                        <span
                          key={lbl}
                          className="rounded border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-700"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs font-semibold text-zinc-900">
                    <span>Отвори топология и 1-год. данни</span>
                    <span className="text-zinc-400">→</span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      <PresetGallery variant="catalog" />
    </div>
  );
}
