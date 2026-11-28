import type { Db } from "mongodb";

import { listIndicators } from "@/repositories/indicators";
import { listMappingsForSector } from "@/repositories/mappings";
import { queryPublishedObservations } from "@/repositories/observations";

export async function getSectorIndicatorDefinitions(
  db: Db,
  sectorId: string,
  scope: "LIVE" | "DEMO",
) {
  const mappings = await listMappingsForSector(db, sectorId);
  const activityIds = [...new Set(mappings.map((m) => m.economic_activity_id))];
  const indicators = await listIndicators(db);
  const observations = activityIds.length
    ? await queryPublishedObservations(db, {
        datasetScope: scope,
        limit: 200,
        geo: "BG",
        activityIds,
      })
    : [];
  const withData = new Set(observations.map((o) => o.indicator_id));
  return {
    sector_id: sectorId,
    mapped_activities: activityIds,
    indicators: indicators.map((ind) => ({
      ...ind,
      has_published_data: withData.has(ind.id),
    })),
  };
}