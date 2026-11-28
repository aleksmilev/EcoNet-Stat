import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { fetchFreshness } from "@/api/client";
import { useSimulation } from "@/context/SimulationContext";

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { getSector } = useSimulation();
  const sectorMatch = location.pathname.match(/^\/sectors\/([^/]+)/);
  const sectorId = sectorMatch?.[1];
  const onWorkspace = Boolean(sectorId);
  const sector = sectorId ? getSector(sectorId) : null;

  const freshness = useQuery({
    queryKey: ["freshness"],
    queryFn: () => fetchFreshness(),
    staleTime: 60_000,
  });
  const backendOk = !freshness.isError;

  return (
    <div className="flex min-h-screen flex-col selection:bg-zinc-900 selection:text-white">
      <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-white/95 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 text-white shadow-sm ring-1 ring-zinc-900/10 transition group-hover:bg-zinc-800">
                <svg
                  className="h-4 w-4 text-emerald-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
                  />
                </svg>
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-sm font-bold tracking-tight text-zinc-950 sm:text-[15px]">
                    EcoNet Stat
                  </span>
                  <span className="hidden rounded border border-zinc-200/80 bg-zinc-100 px-1.5 py-0.5 font-code text-[10px] font-medium text-zinc-600 sm:inline-block">
                    ANALYTICS
                  </span>
                </div>
                <span className="hidden text-[11px] font-normal text-zinc-400 sm:block">
                  Междусекторен ресурсен баланс
                </span>
              </div>
            </button>

            <div className="h-6 w-px shrink-0 bg-zinc-200" />

            {!onWorkspace ? (
              <nav aria-label="Основна навигация" className="flex items-center gap-1.5">
                <Link
                  to="/"
                  className="rounded-lg bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition"
                >
                  Сектори
                </Link>
                <a
                  href="#catalog-presets-section"
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-900"
                >
                  Готови сценарии
                </a>
              </nav>
            ) : (
              <nav
                aria-label="Навигационна пътека"
                className="flex min-w-0 items-center gap-2 text-xs sm:text-sm"
              >
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  <span>Всички сектори</span>
                </button>
                <span className="select-none text-zinc-300">/</span>
                <span className="truncate font-semibold text-zinc-950">
                  {sector?.fullName ?? sectorId}
                </span>
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-1.5 text-[11px] text-zinc-600 lg:flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${backendOk ? "bg-emerald-500" : "bg-amber-500"}`}
              />
              <span className="font-medium text-zinc-700">Критерии:</span>
              <span className="font-code text-zinc-500">Енергия (kWh) · Разходи (€) · Емисии (CO₂)</span>
            </div>

            {onWorkspace ? (
              <button
                type="button"
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50"
              >
                <svg className="h-3.5 w-3.5 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                <span>Смени сектор</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
