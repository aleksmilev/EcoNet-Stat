import type { Db } from "mongodb";

export type IndicatorDoc = {
  id: string;
  label_bg: string;
  label_en: string;
  priority: string;
};

export async function listIndicators(db: Db, priority?: string): Promise<IndicatorDoc[]> {
  const filter = priority ? { priority } : {};
  return db.collection<IndicatorDoc>("indicators").find(filter).sort({ id: 1 }).toArray();
}