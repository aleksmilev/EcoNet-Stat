import type { Db } from "mongodb";

export type DatasetScope = "LIVE" | "DEMO";

export type RelationshipEndpoint = {
  entity_id: string;
  entity_kind: "presentation_sector" | "supporting_sector" | "economic_activity";
  indicator_id: string;
};

export type RelationshipDoc = {
  id: string;
  dataset_scope: DatasetScope;
  type: string;
  status: string;
  scenario_supported: boolean;
  direction?: string;
  weight: number | null;
  weight_unit: string | null;
  reference_period: string | null;
  source: RelationshipEndpoint;
  target: RelationshipEndpoint;
  related_presentation_sector_ids: string[];
  description_bg: string;
  description_en: string;
  limitations_en?: string;
};

export type RelationshipEvidenceDoc = {
  id: string;
  relationship_id: string;
  dataset_scope: DatasetScope;
  stance: string;
  excerpt_en: string;
  excerpt_bg?: string;
  source_locator?: { url: string; label?: string };
  published_at?: string;
};

export async function listRelationships(
  db: Db,
  params: { datasetScope: DatasetScope; sectorId?: string },
): Promise<RelationshipDoc[]> {
  const filter: Record<string, unknown> = { dataset_scope: params.datasetScope };
  if (params.sectorId) {
    filter.related_presentation_sector_ids = params.sectorId;
  }
  return db
    .collection<RelationshipDoc>("relationships")
    .find(filter, { projection: { _id: 0, seeded_at: 0, registry_version: 0 } })
    .sort({ id: 1 })
    .toArray();
}

export async function getRelationshipById(
  db: Db,
  id: string,
  datasetScope: DatasetScope,
): Promise<RelationshipDoc | null> {
  return db
    .collection<RelationshipDoc>("relationships")
    .findOne({ id, dataset_scope: datasetScope }, { projection: { _id: 0, seeded_at: 0, registry_version: 0 } });
}

export async function listRelationshipEvidence(
  db: Db,
  relationshipId: string,
  datasetScope: DatasetScope,
): Promise<RelationshipEvidenceDoc[]> {
  return db
    .collection<RelationshipEvidenceDoc>("relationship_evidence")
    .find(
      { relationship_id: relationshipId, dataset_scope: datasetScope },
      { projection: { _id: 0, seeded_at: 0, registry_version: 0 } },
    )
    .sort({ id: 1 })
    .toArray();
}