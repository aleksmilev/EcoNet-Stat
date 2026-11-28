import type { Observation } from "@/api/types";

export function SourceDetails({ observations }: { observations: Observation[] }) {
  const withSource = observations.find((o) => o.source_locator?.url);
  if (!withSource) {
    return null;
  }
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 text-sm shadow-sm">
      <h3 className="font-display font-semibold text-ink-primary">Източник</h3>
      <p className="mt-2 text-ink-secondary">
        <span className="text-ink-muted">ID:</span> {withSource.source_id ?? "—"}
      </p>
      {withSource.source_locator?.url ? (
        <a
          href={withSource.source_locator.url}
          className="mt-2 inline-block text-emerald-800 underline underline-offset-2"
          target="_blank"
          rel="noopener noreferrer"
        >
          Официален източник
        </a>
      ) : null}
      {withSource.retrieved_at ? (
        <p className="mt-2 text-xs text-ink-muted">
          Събрано: {new Date(withSource.retrieved_at).toLocaleString("bg-BG")}
        </p>
      ) : null}
    </section>
  );
}