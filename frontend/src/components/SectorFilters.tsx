import { formatCategory } from "@/lib/format";

const CATEGORIES = ["primary", "transport", "buildings", "industry"] as const;

type Props = {
  category: string | null;
  query: string;
  onCategory: (c: string | null) => void;
  onQuery: (q: string) => void;
};

export function SectorFilters({ category, query, onCategory, onQuery }: Props) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Категории">
        <button
          type="button"
          className={`rounded-full border px-3 py-1 text-sm ${
            category === null ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-zinc-200"
          }`}
          onClick={() => onCategory(null)}
        >
          Всички
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`rounded-full border px-3 py-1 text-sm ${
              category === c ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-zinc-200"
            }`}
            onClick={() => onCategory(c)}
          >
            {formatCategory(c)}
          </button>
        ))}
      </div>
      <label className="sr-only" htmlFor="sector-search">
        Търсене
      </label>
      <input
        id="sector-search"
        type="search"
        placeholder="Търсене по сектор…"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm md:max-w-xs"
      />
    </div>
  );
}