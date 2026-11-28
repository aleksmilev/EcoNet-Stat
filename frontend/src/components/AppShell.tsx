import { Link, useLocation } from "react-router-dom";

import { DatasetModeSwitch } from "@/components/DatasetModeSwitch";
import { DataStatus } from "@/components/DataStatus";

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const onWorkspace = location.pathname.startsWith("/sectors/");

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-8">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-emerald-900">
            EcoNet Stat
          </Link>
          {onWorkspace && (
            <nav className="text-sm text-ink-muted" aria-label="Навигация">
              <Link to="/" className="hover:text-ink-primary">
                Каталог
              </Link>
              <span className="mx-2">/</span>
              <span className="text-ink-secondary">Работно пространство</span>
            </nav>
          )}
          <div className="flex items-center gap-3">
            <DataStatus />
            <DatasetModeSwitch />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1360px] px-4 py-8 md:px-8">{children}</main>
    </div>
  );
}