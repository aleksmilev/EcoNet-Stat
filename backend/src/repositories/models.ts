import type { Db } from "mongodb";

import { evaluateAst, validateAst, type AstNode } from "@/lib/formula";

export type RelationshipModel = {
  id: string;
  version: number;
  dataset_scope: "LIVE" | "DEMO";
  relationship_id: string;
  status: string;
  expression: AstNode;
  inputs: { id: string; unit?: string; indicator_id?: string; entity_id?: string }[];
  output_unit?: string;
  engine_version?: string;
  assumptions_en?: string[];
  limitations_en?: string[];
};

export async function getApprovedModel(
  db: Db,
  modelId: string,
  datasetScope: "LIVE" | "DEMO",
): Promise<RelationshipModel | null> {
  const doc = await db
    .collection<RelationshipModel>("relationship_models")
    .find({ id: modelId, dataset_scope: datasetScope, status: "approved" }, { projection: { _id: 0 } })
    .sort({ version: -1 })
    .limit(1)
    .next();
  if (!doc) {
    return null;
  }
  const allowed = new Set(doc.inputs.map((row) => row.id));
  validateAst(doc.expression, allowed);
  return doc;
}

export function evaluateApprovedModel(model: RelationshipModel, bindings: Record<string, number>): number {
  return evaluateAst(model.expression, bindings);
}