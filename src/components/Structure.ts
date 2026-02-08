export type StructureType = "road" | "house" | "commercial";

/** Marks an entity as a placed building / infrastructure piece. */
export class Structure {
  static readonly tag = "Structure" as const;
  constructor(
    public type: StructureType,
    public footprint: number, // tiles (1 = 1x1)
  ) {}
}
