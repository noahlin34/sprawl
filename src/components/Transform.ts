/** Grid-space position (integer coordinates). */
export class Transform {
  static readonly tag = "Transform" as const;
  constructor(
    public x: number,
    public y: number,
  ) {}
}
