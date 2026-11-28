import type { Db } from "mongodb";

export type SectorMappingDoc = {
  id: string;
  presentation_sector_id: string;
  economic_activity_id: string;
  coverage_status?: string;
};

export async function listMappingsForSector(
  db: Db,
  presentationSectorId: string,
): Promise<SectorMappingDoc[]> {
  return db
    .collection<SectorMappingDoc>("sector_mappings")
    .find({ presentation_sector_id: presentationSectorId })
    .toArray();
}