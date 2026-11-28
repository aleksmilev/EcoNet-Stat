import { useEffect } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchSectorState, fetchTopology } from "@/api/client";
import { AnnualTrendChart } from "@/components/AnnualTrendChart";
import { HourlyLoadChart } from "@/components/HourlyLoadChart";
import { ImpactBarChart } from "@/components/ImpactBarChart";
import { PresetGallery } from "@/components/PresetGallery";
import { TopologyDiagram } from "@/components/TopologyDiagram";
import { useSimulation } from "@/context/SimulationContext";
import { APP_DATASET_SCOPE } from "@/context/ScopeProvider";
import { formatSigned as fmt, statusNarrative, valClass } from "@/lib/simFormat";
import type { SectorParams } from "@/lib/simulationTypes";

export type WorkspacePresetNavState = {
  presetId?: string;
  params?: SectorParams;
};

const SLIDERS: {
  key: keyof SectorParams;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}[] = [
  { key: "energyCut", label: "Намаление на енергията", min: 0, max: 50, step: 5, unit: "%" },
  { key: "costCut", label: "Намаление на финансовите разходи", min: 0, max: 50, step: 5, unit: "%" },
  { key: "co2Cut", label: "Намаление на въглеродните емисии", min: 0, max: 50, step: 5, unit: "%" },
  { key: "sync", label: "Междусекторна координация (синхрон)", min: 0, max: 100, step: 5, unit: "%" },
];

function pillarTone(clean: boolean) {
  return clean
    ? {
        card: "rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-1.5",
        badge: "text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800",
        neighbor: "text-emerald-700",
        label: "Без прехвърляне",
      }
    : {
        card: "rounded-lg border border-red-200/80 bg-red-50/40 p-3.5 space-y-1.5",
        badge: "text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800",
        neighbor: "text-red-700",
        label: "Прехвърлена тежест",
      };
}

export function SectorWorkspace() {
  const { id } = useParams<{ id: string }>();
  const sectorId = id ?? "";
  const location = useLocation();
  const navigate = useNavigate();

  const simApi = useSimulation();
  const {
    getSector,
    sectorsLoading,
    params,
    patchParam,
    resetParams,
    applyPreset,
    selectedElementId,
    setSelectedElementId,
    barMetric,
    setBarMetric,
    annualOpen,
    setAnnualOpen,
    timeHorizon,
    setTimeHorizon,
    amMetric,
    setAmMetric,
    selectedMonthIdx,
    setSelectedMonthIdx,
    evaluation: sim,
    annual: am,
    hourly,
    evaluationPending,
    evaluationError,
    annualError,
    annualPending,
    hourlyError,
    hourlyPending,
    setActiveSectorId,
  } = simApi;

  const sector = getSector(sectorId);

  useEffect(() => {
    if (!sectorId) return;
    setActiveSectorId(sectorId);
    setAnnualOpen(false);
    const nav = (location.state ?? null) as WorkspacePresetNavState | null;
    if (nav?.presetId && nav.params) {
      applyPreset(sectorId, nav.params, nav.presetId);
      navigate(location.pathname, { replace: true, state: {} });
    } else {
      resetParams(sectorId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply once per sector route
  }, [sectorId]);

  const narrative = sim ? statusNarrative(sim) : null;

  const stateQuery = useQuery({
    queryKey: ["sector-state", sectorId, APP_DATASET_SCOPE],
    queryFn: () => fetchSectorState(sectorId, APP_DATASET_SCOPE),
    enabled: Boolean(sectorId),
  });
  const topologyQuery = useQuery({
    queryKey: ["topology", sectorId, APP_DATASET_SCOPE],
    queryFn: () => fetchTopology(sectorId, APP_DATASET_SCOPE),
    enabled: Boolean(sectorId),
  });

  const selectedEdge = sim?.edges.find((e) => e.id === selectedElementId);
  const selectedNode =
    selectedElementId === "focal"
      ? sim?.focal
      : sim?.related.find((r) => r.id === selectedElementId);

  if (!sectorsLoading && !sector) {
    return <Navigate to="/" replace />;
  }

  if (evaluationError && !sim) {
    return (
      <main className="mx-auto flex w-full max-w-[1360px] flex-grow flex-col items-center justify-center gap-2 px-4 py-16 text-center">
        <p className="text-sm font-semibold text-red-700">Неуспешно зареждане на симулацията</p>
        <p className="text-xs text-zinc-500">{evaluationError}</p>
      </main>
    );
  }

  if (!sector || !sim || !narrative) {
    return (
      <main className="mx-auto flex w-full max-w-[1360px] flex-grow items-center justify-center px-4 py-16 text-sm text-zinc-500">
        Зареждане на симулацията…
      </main>
    );
  }

  const peak = hourly?.length ? Math.max(...hourly.map((h) => h.load)) : 0;

  return (
    <main className="mx-auto w-full max-w-[1360px] flex-grow space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* 1. Header + pillars */}
      <section
        aria-live="polite"
        className="space-y-5 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="max-w-2xl space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={narrative.pillClass}>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    sim.allClean && sim.hasReduction
                      ? "bg-emerald-500"
                      : sim.hasReduction
                        ? "bg-red-500"
                        : "bg-zinc-400"
                  }`}
                />
                <span>{narrative.badge}</span>
              </span>
              <span className="text-xs font-medium text-zinc-400">
                {sector.categoryLabel} · {sector.neighbors.length} свързани сектора
                {stateQuery.data ? " · данни от API" : ""}
              </span>
            </div>
            <h1 className="text-xl font-bold text-zinc-950 sm:text-2xl">{sector.fullName}</h1>
            <p className="text-xs leading-relaxed text-zinc-600 sm:text-sm">{narrative.desc}</p>
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => setAnnualOpen(!annualOpen)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-semibold text-white transition ${
                annualOpen
                  ? "border-zinc-900 bg-zinc-800 ring-2 ring-zinc-900/20"
                  : "border-zinc-900 bg-zinc-900 hover:bg-zinc-800"
              }`}
            >
              <svg className="h-4 w-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span>
                {annualOpen
                  ? "Скрий годишната / месечна разлика"
                  : "Разлика за 1 година / По месеци (3 критерия)"}
              </span>
            </button>

            <div className="grid shrink-0 grid-cols-3 divide-x divide-zinc-200 rounded-lg border border-zinc-200 bg-zinc-50/50">
              <div className="px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-zinc-500">Обща енергия</div>
                <div className={`mt-0.5 font-mono-num text-base font-bold sm:text-lg ${valClass(sim.totalEnergy)}`}>
                  {fmt(sim.totalEnergy, "kWh")}
                </div>
              </div>
              <div className="px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-zinc-500">Общи разходи</div>
                <div className={`mt-0.5 font-mono-num text-base font-bold sm:text-lg ${valClass(sim.totalCost)}`}>
                  {fmt(sim.totalCost, "€")}
                </div>
              </div>
              <div className="px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-zinc-500">Общи емисии</div>
                <div className={`mt-0.5 font-mono-num text-base font-bold sm:text-lg ${valClass(sim.totalCo2)}`}>
                  {fmt(sim.totalCo2, "kg")}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-zinc-100 pt-4 md:grid-cols-3">
          {(
            [
              ["energy", "Енергия", sim.energyClean, Math.round(sim.focal.energy), sim.neighborsEnergy, "kWh"],
              ["cost", "Разходи", sim.costClean, Math.round(sim.focal.cost), sim.neighborsCost, "€"],
              ["co2", "Емисии", sim.co2Clean, Math.round(sim.focal.co2), sim.neighborsCo2, "kg"],
            ] as const
          ).map(([key, title, clean, local, neighbors, unit]) => {
            const tone = pillarTone(clean);
            return (
              <div key={key} className={tone.card}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-900">{title}</span>
                  <span className={tone.badge}>{tone.label}</span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  <span className="text-zinc-500">
                    Целеви: <strong className="text-zinc-900">{fmt(local, unit)}</strong>
                  </span>
                  <span className="text-zinc-500">
                    Съседни:{" "}
                    <strong className={tone.neighbor}>{fmt(neighbors, unit)}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Annual / monthly panel */}
      {annualOpen ? (
        <section className="space-y-5 rounded-xl border-2 border-zinc-900 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div className="space-y-1">
              <span className="inline-block rounded bg-zinc-900 px-2 py-0.5 font-code text-[10px] font-medium text-white">
                ДОКАЗАТЕЛСТВО ЗА ДИНАМИКА ВЪВ ВРЕМЕТО
              </span>
              <h2 className="text-base font-bold text-zinc-950 sm:text-lg">
                Годишна и месечна разлика — {sector.shortName}
              </h2>
              <p className="text-xs leading-relaxed text-zinc-600 sm:text-sm">
                Сравнение на целевия сектор спрямо съседните по трите критерия за 12 месеца.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
                {(
                  [
                    ["annual", "Годишно"],
                    ["monthly", "По месеци"],
                  ] as const
                ).map(([h, label]) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setTimeHorizon(h)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      timeHorizon === h ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAnnualOpen(false)}
                className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900"
              >
                Затвори
              </button>
            </div>
          </div>

          {annualError && !am ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              Неуспешно зареждане на годишните данни: {annualError}
            </p>
          ) : null}
          {annualPending && !am ? (
            <p className="text-xs text-zinc-500">Зареждане на годишни данни…</p>
          ) : null}
          {!am ? null : (
          <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {(
              [
                ["energy", "Енергия", "kWh", am.annualFocal.energy, am.annualNeighbors.energy],
                ["cost", "Разходи", "€", am.annualFocal.cost, am.annualNeighbors.cost],
                ["co2", "Емисии", "kg", am.annualFocal.co2, am.annualNeighbors.co2],
              ] as const
            ).map(([key, title, unit, focal, neighbors]) => (
              <div key={key} className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3.5">
                <div className="text-xs font-semibold text-zinc-900">{title} (1 година)</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-zinc-500">Целеви</div>
                    <div className={`font-mono-num font-semibold ${valClass(focal)}`}>{fmt(focal, unit)}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500">Съседни</div>
                    <div className={`font-mono-num font-semibold ${valClass(neighbors)}`}>
                      {fmt(neighbors, unit)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/40 p-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">Тренд по месеци</h3>
                <p className="mt-0.5 text-xs text-zinc-500">Целеви сектор срещу сума на съседните</p>
              </div>
              <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-0.5">
                {(
                  [
                    ["energy", "Енергия"],
                    ["cost", "Разходи"],
                    ["co2", "Емисии"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAmMetric(m)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                      amMetric === m ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {timeHorizon === "monthly" ? (
              <div className="flex flex-wrap gap-1.5">
                {am.months.map((m) => (
                  <button
                    key={m.index}
                    type="button"
                    onClick={() => setSelectedMonthIdx(m.index)}
                    className={`rounded-md border px-2 py-1 font-code text-[11px] transition ${
                      selectedMonthIdx === m.index
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                    }`}
                  >
                    {m.shortName}
                  </button>
                ))}
              </div>
            ) : null}
            <AnnualTrendChart
              amData={am}
              metric={amMetric}
              timeHorizon={timeHorizon}
              selectedMonthIdx={selectedMonthIdx}
              onSelectMonth={(i) => {
                setTimeHorizon("monthly");
                setSelectedMonthIdx(i);
              }}
            />
          </div>
          </>
          )}
        </section>
      ) : null}

      {/* 3. Controls + topology */}
      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <aside className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white lg:col-span-4">
          <div>
            <div className="border-b border-zinc-100 px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-zinc-900">Манипулиране на параметрите</h2>
                <span className="rounded bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                  {sector.categoryLabel}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">{sector.subtitle}</p>
            </div>
            <div className="divide-y divide-zinc-100 px-5">
              {SLIDERS.map((ctrl) => {
                const value = params[ctrl.key];
                const right =
                  ctrl.key === "sync"
                    ? value >= 50
                      ? sector.syncLabels.high
                      : sector.syncLabels.low
                    : `${value}${ctrl.unit}`;
                return (
                  <div key={ctrl.key} className="space-y-2 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-zinc-800" htmlFor={`slider-${ctrl.key}`}>
                        {ctrl.label}
                      </label>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-zinc-800">
                        {value}
                        {ctrl.unit}
                      </span>
                    </div>
                    <input
                      id={`slider-${ctrl.key}`}
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={value}
                      onChange={(e) => patchParam(ctrl.key, Number(e.target.value))}
                      className="w-full"
                    />
                    <div className="flex justify-between font-mono-num text-[11px] text-zinc-500">
                      <span>
                        {ctrl.min}
                        {ctrl.unit}
                      </span>
                      <span className="max-w-[60%] truncate text-right">{right}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rounded-b-xl border-t border-zinc-100 bg-zinc-50/40 p-5 pt-4">
            <button
              type="button"
              onClick={() => resetParams(sector.id)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100"
            >
              <svg className="h-3.5 w-3.5 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>Нулирай параметрите</span>
            </button>
          </div>
        </aside>

        <section className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white lg:col-span-8">
          <div className="flex flex-col justify-between gap-2 border-b border-zinc-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold text-zinc-900">Топология на междусекторните потоци и зависимости</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                Едновременно проследяване на <strong className="font-medium text-zinc-700">Енергия (kWh)</strong>,{" "}
                <strong className="font-medium text-zinc-700">Разходи (€)</strong> и{" "}
                <strong className="font-medium text-zinc-700">Емисии (CO₂)</strong>
                {topologyQuery.data?.data?.edges?.length
                  ? ` · API връзки: ${topologyQuery.data.data.edges.length}`
                  : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3.5 text-[11px] font-medium text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Без прехвърляне (≤ 0)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" /> Частичен трансфер
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-red-500" /> Прехвърлена тежест
              </span>
            </div>
          </div>

          <div className="flex flex-grow items-center justify-center p-4 sm:p-5">
            <div className="w-full overflow-hidden rounded-lg border border-zinc-200/80 bg-[#fafafa]">
              <TopologyDiagram
                sectorId={sector.id}
                sim={sim}
                selectedElementId={selectedElementId}
                onSelect={setSelectedElementId}
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-b-xl border-t border-zinc-100 bg-zinc-50/50 px-5 py-3.5 md:flex-row md:items-center">
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-code text-[11px] font-medium text-zinc-500">
                  {selectedEdge ? "Поток" : selectedNode ? selectedNode.code : "Връзка"}
                </span>
                <span className="text-zinc-300">•</span>
                <h3 className="truncate text-xs font-semibold text-zinc-900 sm:text-sm">
                  {selectedEdge?.title ?? selectedNode?.title ?? "Изберете връзка или сектор от схемата"}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-zinc-500">
                {selectedEdge?.desc ??
                  selectedNode?.footer ??
                  "Кликнете върху някоя от кривите между възлите, за да видите детайлите."}
              </p>
            </div>
            <div className="shrink-0 rounded-md border border-zinc-200 bg-white px-3 py-1.5">
              <div className="text-[10px] font-medium text-zinc-400">Балансово условие</div>
              <div className="mt-0.5 font-code text-xs font-medium text-zinc-800">
                {selectedEdge?.formula ?? selectedNode?.formula ?? "—"}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 4. Charts + table */}
      <section className="space-y-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-6">
            <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  Намаление в целевия сектор срещу съседните сектори
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Стъпаловидните стойности вдясно от нулата (&gt; 0) показват прехвърляне
                </p>
              </div>
              <div className="inline-flex shrink-0 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
                {(
                  [
                    ["energy", "Енергия"],
                    ["cost", "Разходи"],
                    ["co2", "Емисии"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBarMetric(m)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                      barMetric === m ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <ImpactBarChart sim={sim} metric={barMetric} />
            <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500">
              <span>
                Целеви сектор:{" "}
                <strong className="font-mono-num text-zinc-900">
                  {fmt(
                    Math.round(sim.focal[barMetric]),
                    barMetric === "energy" ? "kWh" : barMetric === "cost" ? "€" : "kg",
                  )}
                </strong>
              </span>
              <span>
                Сума съседни сектори:{" "}
                <strong className="font-mono-num text-zinc-900">
                  {fmt(
                    barMetric === "energy"
                      ? sim.neighborsEnergy
                      : barMetric === "cost"
                        ? sim.neighborsCost
                        : sim.neighborsCo2,
                    barMetric === "energy" ? "kWh" : barMetric === "cost" ? "€" : "kg",
                  )}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 lg:col-span-6">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  24-часов товаров профил — {sector.shortName}
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Мощност (kW) спрямо тарифния и въглероден пик (18:00–21:00)
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-[11px] text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-3 bg-zinc-900" /> Натоварване
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm border border-amber-300/70 bg-amber-100" />{" "}
                  Пик
                </span>
              </div>
            </div>
            <HourlyLoadChart
              sectorId={sector.id}
              shortName={sector.shortName}
              series={hourly}
              isError={Boolean(hourlyError)}
              isLoading={hourlyPending && !hourly}
              errorMessage={hourlyError}
            />
            {evaluationPending ? (
              <p className="mt-2 text-[11px] text-zinc-400">Обновяване на симулацията…</p>
            ) : null}
            <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500">
              <span>
                Пикова мощност: <strong className="font-mono-num text-zinc-900">{peak} kW</strong>
              </span>
              <span>
                Режим на работа:{" "}
                <strong className="font-medium text-zinc-900">
                  {params.sync >= 70 ? "Координиран" : params.sync >= 40 ? "Смесен" : "Некоординиран"}
                </strong>
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
          <div className="flex flex-col justify-between gap-1 border-b border-zinc-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">Количествена ведомост по звена и трите показателя</h3>
              <p className="mt-0.5 text-xs text-zinc-500">
                Сравнение на промените в енергията, разходите и емисиите за целевия и съседните сектори
              </p>
            </div>
            <span className="font-code text-[11px] text-zinc-400">
              Условие за липса на прехвърляне: ΔСъседни ≤ 0
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/60 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3">Сектор / Звено</th>
                  <th className="px-4 py-3">Роля</th>
                  <th className="px-4 py-3 text-right">Енергия (kWh)</th>
                  <th className="px-4 py-3 text-right">Разходи (€)</th>
                  <th className="px-4 py-3 text-right">Емисии (kg CO₂)</th>
                  <th className="px-5 py-3 text-right">Статус</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 font-mono-num">
                <tr className="bg-zinc-50/60 font-semibold">
                  <td className="px-5 py-2.5 font-sans text-zinc-950">{sim.focal.title}</td>
                  <td className="px-4 py-2.5 font-sans text-zinc-600">Целеви</td>
                  <td className={`px-4 py-2.5 text-right ${valClass(Math.round(sim.focal.energy))}`}>
                    {fmt(Math.round(sim.focal.energy), "kWh")}
                  </td>
                  <td className={`px-4 py-2.5 text-right ${valClass(Math.round(sim.focal.cost))}`}>
                    {fmt(Math.round(sim.focal.cost), "€")}
                  </td>
                  <td className={`px-4 py-2.5 text-right ${valClass(Math.round(sim.focal.co2))}`}>
                    {fmt(Math.round(sim.focal.co2), "kg")}
                  </td>
                  <td className="px-5 py-2.5 text-right font-sans text-xs text-zinc-600">Намаление</td>
                </tr>
                {sim.related.map((rel) => {
                  const clean =
                    Math.round(rel.energy) <= 0 &&
                    Math.round(rel.cost) <= 0 &&
                    Math.round(rel.co2) <= 0;
                  return (
                    <tr key={rel.id} className="transition hover:bg-zinc-50/60">
                      <td className="px-5 py-2.5 font-sans text-zinc-700">{rel.title}</td>
                      <td className="px-4 py-2.5 font-sans text-zinc-500">Съседен</td>
                      <td className={`px-4 py-2.5 text-right ${valClass(Math.round(rel.energy))}`}>
                        {fmt(Math.round(rel.energy), "kWh")}
                      </td>
                      <td className={`px-4 py-2.5 text-right ${valClass(Math.round(rel.cost))}`}>
                        {fmt(Math.round(rel.cost), "€")}
                      </td>
                      <td className={`px-4 py-2.5 text-right ${valClass(Math.round(rel.co2))}`}>
                        {fmt(Math.round(rel.co2), "kg")}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        {clean ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 font-sans text-[11px] font-medium text-emerald-700">
                            ✓ Не отива тук
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 font-sans text-[11px] font-medium text-red-700">
                            ⚠ Прехвърлено
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t border-zinc-200 bg-zinc-50 font-bold">
                  <td className="px-5 py-3 font-sans text-zinc-950" colSpan={2}>
                    Общо система (целеви + съседни)
                  </td>
                  <td className={`px-4 py-3 text-right ${valClass(sim.totalEnergy)}`}>
                    {fmt(sim.totalEnergy, "kWh")}
                  </td>
                  <td className={`px-4 py-3 text-right ${valClass(sim.totalCost)}`}>
                    {fmt(sim.totalCost, "€")}
                  </td>
                  <td className={`px-4 py-3 text-right ${valClass(sim.totalCo2)}`}>
                    {fmt(sim.totalCo2, "kg")}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {sim.allClean ? (
                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 font-sans text-[11px] font-semibold text-emerald-800">
                        ✓ Доказано
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-red-100 px-2 py-0.5 font-sans text-[11px] font-semibold text-red-800">
                        ⚠ Прехвърляне
                      </span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <PresetGallery variant="workspace" activeSectorId={sector.id} />
    </main>
  );
}
