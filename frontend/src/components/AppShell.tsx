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
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate("/")}
              aria-label="Към началната страница EcoNet Stat"
              className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded bg-zinc-950 text-white transition group-hover:bg-zinc-800">
                <svg
                  className="h-4 w-4 text-zinc-100"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  viewBox="0 0 24 24"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
                  />
                </svg>
              </div>
              <div className="leading-tight">
                <span className="font-display text-sm font-semibold tracking-tight text-zinc-950 sm:text-[15px]">
                  EcoNet Stat
                </span>
                <span className="hidden text-[11px] font-normal text-zinc-500 sm:block">
                  Междусекторен ресурсен баланс
                </span>
              </div>
            </button>

            <div className="h-5 w-px shrink-0 bg-zinc-200" aria-hidden />

            {!onWorkspace ? (
              <nav aria-label="Основна навигация" className="flex items-center gap-1">
                <Link
                  to="/"
                  className="rounded px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-100"
                >
                  Сектори
                </Link>
                <a
                  href="#catalog-presets-section"
                  className="rounded px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-900"
                >
                  Готови сценарии
                </a>
              </nav>
            ) : (
              <nav
                aria-label="Навигационна пътека"
                className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm"
              >
                <button
                  type="button"
                  onClick={() => navigate("/")}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-950"
                >
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="hidden sm:inline">Сектори</span>
                </button>
                <span className="select-none text-zinc-300" aria-hidden>
                  /
                </span>
                <span className="truncate font-semibold text-zinc-950" title={sector?.fullName ?? sectorId}>
                  {sector?.shortName ?? sectorId}
                </span>
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <p
              className="hidden text-[11px] text-zinc-500 lg:block"
              title={backendOk ? "Критерии за анализ" : "Връзката с данните е ограничена"}
            >
              <span className="font-medium text-zinc-600">Показатели</span>
              <span className="mx-1.5 text-zinc-300">·</span>
              <span>енергия · разходи · емисии</span>
            </p>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
