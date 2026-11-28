import type { Db } from "mongodb";

export type SectorDoc = {
  id: string;
  label_bg: string;
  label_en: string;
  kind: string;
  enabled: boolean;
  category?: string;
  coverage_status?: string;
  display_order?: number;
  description_bg?: string;
  description_en?: string;
};

export async function listPresentationSectors(db: Db): Promise<SectorDoc[]> {
  return db
    .collection<SectorDoc>("sectors")
    .find(
      { kind: "presentation", enabled: true },
      { projection: { _id: 0 } },
    )
    .sort({ display_order: 1 })
    .toArray();
}

export async function getSectorById(db: Db, id: string): Promise<SectorDoc | null> {
  return db
    .collection<SectorDoc>("sectors")
    .findOne({ id, kind: "presentation", enabled: true }, { projection: { _id: 0 } });
}