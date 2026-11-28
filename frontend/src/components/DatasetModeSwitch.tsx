import { useScope } from "@/hooks/useScope";

export function DatasetModeSwitch() {
  const { scope, setScope } = useScope();
  return (
    <div
      className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-sm"
      role="group"
      aria-label="Режим на данните"
    >
      <button
        type="button"
        className={`rounded-md px-3 py-1 font-medium transition ${
          scope === "LIVE" ? "bg-white text-emerald-900 shadow-sm" : "text-ink-muted"
        }`}
        onClick={() => setScope("LIVE")}
      >
        LIVE
      </button>
      <button
        type="button"
        className={`rounded-md px-3 py-1 font-medium transition ${
          scope === "DEMO" ? "bg-white text-amber-900 shadow-sm" : "text-ink-muted"
        }`}
        onClick={() => setScope("DEMO")}
      >
        DEMO
      </button>
    </div>
  );
}