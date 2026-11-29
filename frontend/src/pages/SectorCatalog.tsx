import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { PresetGallery } from "@/components/PresetGallery";
import { SectorIcon } from "@/components/SectorIcon";
import { useSimulation } from "@/context/SimulationContext";
import { formatCategory } from "@/lib/format";

const CATEGORIES = [
  { id: "all", label: "Всички" },
  { id: "primary", label: formatCategory("primary") },
  { id: "transport", label: formatCategory("transport") },
  { id: "buildings", label: formatCategory("buildings") },
  { id: "industry", label: formatCategory("industry") },
];

export function SectorCatalog() {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const { sectors, sectorsLoading, sectorsError } = useSimulation();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sectors.filter((sec) => {
      if (category !== "all" && sec.category !== category) return false;
      if (!q) return true;
      return (
        sec.shortName.toLowerCase().includes(q) ||
        sec.fullName.toLowerCase().includes(q) ||
        sec.categoryLabel.toLowerCase().includes(q) ||
        formatCategory(sec.category).toLowerCase().includes(q) ||
        sec.catalogDesc.toLowerCase().includes(q) ||
        sec.connectedLabels.some((lbl) => lbl.toLowerCase().includes(q))
      );
    });
  }, [sectors, category, query]);

  return (
    <div className="mx-auto w-full max-w-[1360px] flex-grow space-y-8 px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      <section className="scroll-under-header flex flex-col justify-between gap-5 border-b border-zinc-200 pb-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs text-zinc-500">Междусекторен ресурсен баланс</p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
            Сектори
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-zinc-600">
            Изберете сектор и проверете дали намалението на енергия, разходи и емисии остава без
            прехвърляне към съседите.
          </p>
        </div>

        <dl className="grid shrink-0 grid-cols-3 gap-6 text-sm">
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-zinc-500">Сектори</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-950">
              {sectorsLoading && sectors.length === 0 ? "—" : sectors.length}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-zinc-500">Показатели</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-950">3</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wide text-zinc-500">Хоризонт</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-950">12 мес.</dd>
          </div>
        </dl>
      </section>

      <section
        aria-label="Филтриране на сектори"
        className="scroll-under-header flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
      >
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Категории">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`rounded border px-2.5 py-1 text-xs font-medium transition ${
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
          <label htmlFor="sector-search" className="sr-only">
            Търсене на сектор
          </label>
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"
            />
          </svg>
          <input
            id="sector-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Търсене на сектор…"
            className="w-full rounded border border-zinc-200 bg-white py-1.5 pl-9 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 transition focus:border-zinc-900 focus:outline-none"
          />
        </div>
      </section>

      <section aria-label="Списък със сектори" className="scroll-under-header">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {sectorsError ? (
            <div className="col-span-full space-y-2 border border-red-200 bg-red-50 p-8 text-center">
              <div className="text-sm font-semibold text-red-800">Неуспешно зареждане на сектори</div>
              <p className="text-xs text-red-700">{sectorsError}</p>
            </div>
          ) : sectorsLoading && visible.length === 0 ? (
            <div className="col-span-full grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="min-h-[220px] space-y-3 border border-zinc-200 bg-white p-5">
                  <div className="skeleton h-4 w-24" />
                  <div className="skeleton h-6 w-40" />
                  <div className="skeleton h-16 w-full" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="col-span-full space-y-2 border border-zinc-200 bg-white p-8 text-center">
              <div className="text-sm font-semibold text-zinc-900">
                Няма намерени сектори по зададения критерий
              </div>
              <p className="text-xs text-zinc-500">Опитайте с друга ключова дума или изчистете филтъра.</p>
            </div>
          ) : (
            visible.map((sec) => {
              const shown = sec.connectedLabels.slice(0, 3);
              const more = Math.max(0, sec.connectedLabels.length - shown.length);
              return (
                <Link
                  key={sec.id}
                  to={`/sectors/${sec.id}`}
                  className="sector-catalog-card flex min-h-[240px] cursor-pointer flex-col justify-between space-y-4 border border-zinc-200 bg-white p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-500">
                        {sec.categoryLabel || formatCategory(sec.category)}
                      </span>
                      <span className="text-[11px] tabular-nums text-zinc-400">
                        {sec.neighbors.length} връзки
                      </span>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-zinc-200 bg-zinc-50 text-zinc-800">
                        <SectorIcon sectorId={sec.id} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold leading-snug text-zinc-950">
                          {sec.shortName}
                        </h2>
                        <p className="mt-0.5 truncate text-[11px] text-zinc-400">{sec.fullName}</p>
                      </div>
                    </div>
                    <p className="line-clamp-3 text-xs leading-relaxed text-zinc-600">
                      {sec.catalogDesc}
                    </p>
                  </div>
                  <div className="space-y-3 border-t border-zinc-100 pt-3">
                    <div className="space-y-1.5">
                      <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                        Свързани
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {shown.map((lbl) => (
                          <span key={lbl} className="text-[11px] text-zinc-600">
                            {lbl}
                            <span className="text-zinc-300"> · </span>
                          </span>
                        ))}
                        {more > 0 ? (
                          <span className="text-[11px] font-medium text-zinc-500">+{more}</span>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-1 text-xs font-semibold text-zinc-900">
                      <span>Отвори сектора</span>
                      <span className="text-zinc-400" aria-hidden>
                        →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      <PresetGallery variant="catalog" />
    </div>
  );
}
