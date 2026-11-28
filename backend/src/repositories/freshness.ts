import type { Db } from "mongodb";

export type FreshnessEntry = {
  source_id: string;
  last_retrieved_at: string | null;
  last_job_status: string | null;
  last_job_at: string | null;
};

export async function getDataFreshness(db: Db): Promise<FreshnessEntry[]> {
  const sources = await db.collection("sources").find({}).project({ id: 1 }).toArray();
  const out: FreshnessEntry[] = [];
  for (const src of sources) {
    const sourceId = src.id as string;
    const latestDoc = await db
      .collection("source_documents")
      .find({ source_id: sourceId })
      .sort({ retrieved_at: -1 })
      .limit(1)
      .project({ retrieved_at: 1, _id: 0 })
      .next();
    const latestJob = await db
      .collection("collection_jobs")
      .find({ resource_id: sourceId, type: "COLLECT_SOURCE" })
      .sort({ updated_at: -1 })
      .limit(1)
      .project({ status: 1, updated_at: 1, _id: 0 })
      .next();
    out.push({
      source_id: sourceId,
      last_retrieved_at: latestDoc?.retrieved_at
        ? String(latestDoc.retrieved_at instanceof Date ? latestDoc.retrieved_at.toISOString() : latestDoc.retrieved_at)
        : null,
      last_job_status: latestJob?.status ? String(latestJob.status) : null,
      last_job_at: latestJob?.updated_at
        ? String(latestJob.updated_at instanceof Date ? latestJob.updated_at.toISOString() : latestJob.updated_at)
        : null,
    });
  }
  return out.sort((a, b) => a.source_id.localeCompare(b.source_id));
}