/** Static path icons by sector id — avoids injecting API SVG as HTML. */
const PATHS: Record<string, string> = {
  agri: "M12 21v-9m0 0c0-4.5 3.5-7 7-7 0 4.5-2.5 7-7 7zm0 0c0-3.5-2.5-5.5-5.5-5.5 0 3.5 2 5.5 5.5 5.5z",
  logistics: "M8 7h8M8 12h8M8 17h5M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z",
  buildings:
    "M4 21V9l8-5 8 5v12M9 21v-6h6v6M10 12h.01M14 12h.01M10 15h.01M14 15h.01",
  construction: "M4 21h16M6 21V10l4 3V10l4 3V7l4 3v11",
  hospitality: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6",
  retail: "M4 7h16l-1 12H5L4 7zm4-3h8l1 3H7l1-3z",
  transport:
    "M3 13h13l3 4v3H5a2 2 0 01-2-2v-5zm2-6h10l2 4H5L5 7zm2 12a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm10 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  manufacturing: "M4 21h16M6 21V10l4 3V10l4 3V7l4 3v11",
};

const FALLBACK =
  "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 0v18M4 7.5l8 4.5 8-4.5";

export function SectorIcon({ sectorId, className }: { sectorId: string; className?: string }) {
  const d = PATHS[sectorId] ?? FALLBACK;
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}
