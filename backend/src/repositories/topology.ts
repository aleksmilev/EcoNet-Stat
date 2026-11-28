import type { Db } from "mongodb";

import {
  listRelationships,
  type DatasetScope,
  type RelationshipEndpoint,
} from "@/repositories/relationships";
import { getSectorById } from "@/repositories/sectors";

export type TopologyNode = {
  id: string;
  kind: "presentation_sector" | "supporting_sector" | "economic_activity";
  label_bg: string;
  label_en?: string;
  indicator_id?: string;
  indicator_label_bg?: string;
  role: "focal" | "neighbor";
};

export type TopologyEdge = {
  id: string;
  type: string;
  status: string;
  scenario_supported: boolean;
  weight: number | null;
  weight_unit: string | null;
  source_node_id: string;
  target_node_id: string;
  description_bg: string;
  description_en: string;
};

export type TopologyGraph = {
  focal: TopologyNode | null;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
};

export function endpointNodeId(endpoint: RelationshipEndpoint): string {
  return `${endpoint.entity_kind}:${endpoint.entity_id}:${endpoint.indicator_id}`;
}

async function labelForEndpoint(
  db: Db,
  endpoint: RelationshipEndpoint,
): Promise<{ label_bg: string; label_en?: string }> {
  const coll = db.collection<{ id: string; label_bg: string; label_en?: string }>(
    endpoint.entity_kind === "economic_activity" ? "economic_activities" : "sectors",
  );
  const doc = await coll.findOne({ id: endpoint.entity_id }, { projection: { label_bg: 1, label_en: 1 } });
  if (doc) {
    return { label_bg: doc.label_bg, label_en: doc.label_en };
  }
  return { label_bg: endpoint.entity_id };
}

async function indicatorLabel(db: Db, indicatorId: string): Promise<string | undefined> {
  const ind = await db
    .collection<{ id: string; label_bg: string }>("indicators")
    .findOne({ id: indicatorId }, { projection: { label_bg: 1 } });
  return ind?.label_bg;
}

async function endpointToNode(
  db: Db,
  endpoint: RelationshipEndpoint,
  role: "focal" | "neighbor",
): Promise<TopologyNode> {
  const labels = await labelForEndpoint(db, endpoint);
  const indLabel = await indicatorLabel(db, endpoint.indicator_id);
  return {
    id: endpointNodeId(endpoint),
    kind: endpoint.entity_kind,
    label_bg: labels.label_bg,
    label_en: labels.label_en,
    indicator_id: endpoint.indicator_id,
    indicator_label_bg: indLabel,
    role,
  };
}

export async function buildTopologyGraph(
  db: Db,
  params: { datasetScope: DatasetScope; sectorId: string },
): Promise<TopologyGraph> {
  const sector = await getSectorById(db, params.sectorId);
  const focal: TopologyNode | null = sector
    ? {
        id: `presentation_sector:${sector.id}`,
        kind: "presentation_sector",
        label_bg: sector.label_bg,
        label_en: sector.label_en,
        role: "focal",
      }
    : null;

  const relationships = await listRelationships(db, {
    datasetScope: params.datasetScope,
    sectorId: params.sectorId,
  });

  const nodeMap = new Map<string, TopologyNode>();
  if (focal) {
    nodeMap.set(focal.id, focal);
  }

  const edges: TopologyEdge[] = [];

  for (const rel of relationships) {
    const sourceId = endpointNodeId(rel.source);
    const targetId = endpointNodeId(rel.target);
    if (!nodeMap.has(sourceId)) {
      nodeMap.set(sourceId, await endpointToNode(db, rel.source, "neighbor"));
    }
    if (!nodeMap.has(targetId)) {
      nodeMap.set(targetId, await endpointToNode(db, rel.target, "neighbor"));
    }
    edges.push({
      id: rel.id,
      type: rel.type,
      status: rel.status,
      scenario_supported: rel.scenario_supported,
      weight: rel.weight,
      weight_unit: rel.weight_unit,
      source_node_id: sourceId,
      target_node_id: targetId,
      description_bg: rel.description_bg,
      description_en: rel.description_en,
    });
  }

  const nodes = [...nodeMap.values()];
  return { focal, nodes, edges };
}