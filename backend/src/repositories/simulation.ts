import type { Db } from "mongodb";

import {
  evaluateAnnualAndMonthly,
  evaluateHourly,
  evaluateSector,
} from "@/lib/simulation/evaluate";
import type {
  AnnualMonthlyResult,
  EvaluationResult,
  HourlyPoint,
  HourlyTemplate,
  NeighborEffect,
  SectorParams,
  SectorProfile,
  SimulationPreset,
} from "@/lib/simulation/types";

export type DatasetScope = "LIVE" | "DEMO";

const PROFILE_PROJ = {
  _id: 0,
  seeded_at: 0,
  registry_version: 0,
  observation_bridge: 0,
} as const;

export type SectorPack = SectorProfile & {
  neighbors: NeighborEffect[];
};

export async function listSectorProfiles(
  db: Db,
  datasetScope: DatasetScope,
): Promise<SectorProfile[]> {
  return db
    .collection<SectorProfile>("simulation_sector_profiles")
    .find({ dataset_scope: datasetScope }, { projection: PROFILE_PROJ })
    .sort({ code: 1 })
    .toArray();
}

export async function getSectorProfile(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
): Promise<SectorProfile | null> {
  return db
    .collection<SectorProfile>("simulation_sector_profiles")
    .findOne({ dataset_scope: datasetScope, id: sectorId }, { projection: PROFILE_PROJ });
}

export async function listNeighborEffects(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
): Promise<NeighborEffect[]> {
  return db
    .collection<NeighborEffect & { sector_id: string; dataset_scope: string }>(
      "simulation_neighbor_effects",
    )
    .find(
      { dataset_scope: datasetScope, sector_id: sectorId },
      { projection: { _id: 0, seeded_at: 0, registry_version: 0, dataset_id: 0, dataset_scope: 0 } },
    )
    .sort({ neighbor_id: 1 })
    .toArray();
}

export async function getSectorPack(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
): Promise<SectorPack | null> {
  const profile = await getSectorProfile(db, sectorId, datasetScope);
  if (!profile) return null;
  const neighbors = await listNeighborEffects(db, sectorId, datasetScope);
  return { ...profile, neighbors };
}

export async function listSectorPacks(
  db: Db,
  datasetScope: DatasetScope,
): Promise<SectorPack[]> {
  const profiles = await listSectorProfiles(db, datasetScope);
  const packs: SectorPack[] = [];
  for (const profile of profiles) {
    const neighbors = await listNeighborEffects(db, profile.id, datasetScope);
    packs.push({ ...profile, neighbors });
  }
  return packs;
}

export async function listPresets(
  db: Db,
  params: { datasetScope: DatasetScope; sectorId?: string },
): Promise<SimulationPreset[]> {
  const filter: Record<string, unknown> = { dataset_scope: params.datasetScope };
  if (params.sectorId) filter.sector_id = params.sectorId;
  return db
    .collection<SimulationPreset>("simulation_presets")
    .find(filter, { projection: { _id: 0, seeded_at: 0, registry_version: 0 } })
    .sort({ id: 1 })
    .toArray();
}

export async function getHourlyTemplate(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
): Promise<HourlyTemplate | null> {
  return db
    .collection<HourlyTemplate>("simulation_hourly_templates")
    .findOne(
      { dataset_scope: datasetScope, sector_id: sectorId },
      { projection: { _id: 0, seeded_at: 0, registry_version: 0 } },
    );
}

export async function evaluateSectorFromDb(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
  params: SectorParams,
): Promise<{ error: "NOT_FOUND" } | { data: EvaluationResult }> {
  const pack = await getSectorPack(db, sectorId, datasetScope);
  if (!pack) return { error: "NOT_FOUND" };
  return { data: evaluateSector(pack, pack.neighbors, params) };
}

export async function evaluateAnnualFromDb(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
  params: SectorParams,
): Promise<{ error: "NOT_FOUND" } | { data: AnnualMonthlyResult }> {
  const pack = await getSectorPack(db, sectorId, datasetScope);
  if (!pack) return { error: "NOT_FOUND" };
  return { data: evaluateAnnualAndMonthly(pack, pack.neighbors, params) };
}

export async function evaluateHourlyFromDb(
  db: Db,
  sectorId: string,
  datasetScope: DatasetScope,
  params: SectorParams,
): Promise<{ error: "NOT_FOUND" } | { data: HourlyPoint[] }> {
  const template = await getHourlyTemplate(db, sectorId, datasetScope);
  if (!template) return { error: "NOT_FOUND" };
  return { data: evaluateHourly(template, params) };
}
