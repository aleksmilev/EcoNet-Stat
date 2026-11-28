import type { Db } from "mongodb";

export type SectorDoc = {
  id: string;
  label_bg: string;
  label_en: string;
  kind: string;
  enabled: boolean;
};

export async function listPresentationSectors(db: Db): Promise<SectorDoc[]> {
  return db
    .collection<SectorDoc>("sectors")
    .find({ kind: "presentation", enabled: true })
    .sort({ display_order: 1 })
    .toArray();
}