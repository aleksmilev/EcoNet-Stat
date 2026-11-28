import type { Db } from "mongodb";

import { listMappingsForSector } from "@/repositories/mappings";
import { queryPublishedObservations, type ObservationDoc } from "@/repositories/observations";

export type SectorStateEntry = {
  indicator_id: string;
  activity_id: string;
  observation: ObservationDoc;
};

export async function getSectorState(
  db: Db,
  sectorId: string,
  scope: "LIVE" | "DEMO",
): Promise<{ sector_id: string; mapped_activities: string[]; entries: SectorStateEntry[] }> {
  const mappings = await listMappingsForSector(db, sectorId);
  const activityIds = [...new Set(mappings.map((m) => m.economic_activity_id))];
  if (activityIds.length === 0) {
    return { sector_id: sectorId, mapped_activities: [], entries: [] };
  }
  const observations = await queryPublishedObservations(db, {
    datasetScope: scope,
    limit: 200,
    geo: "BG",
    activityIds,
  });
  const entries: SectorStateEntry[] = observations.map((obs) => ({
    indicator_id: obs.indicator_id,
    activity_id: obs.activity_id,
    observation: obs,
  }));
  return { sector_id: sectorId, mapped_activities: activityIds, entries };
}