import type { Db } from "mongodb";

export type CoverageSummary = {
  sectors: { id: string; coverage_status?: string }[];
  indicators: { id: string; coverage_status?: string; priority?: string }[];
  sources: { id: string; coverage_status?: string; enabled?: boolean }[];
};

export async function getDataCoverage(db: Db): Promise<CoverageSummary> {
  const sectors = await db
    .collection("sectors")
    .find({ kind: "presentation", enabled: true })
    .project({ id: 1, coverage_status: 1, _id: 0 })
    .toArray();
  const indicators = await db
    .collection("indicators")
    .find({})
    .project({ id: 1, coverage_status: 1, priority: 1, _id: 0 })
    .toArray();
  const sources = await db
    .collection("sources")
    .find({})
    .project({ id: 1, coverage_status: 1, enabled: 1, _id: 0 })
    .toArray();
  return {
    sectors: sectors as CoverageSummary["sectors"],
    indicators: indicators as CoverageSummary["indicators"],
    sources: sources as CoverageSummary["sources"],
  };
}