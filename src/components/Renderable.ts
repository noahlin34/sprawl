export type Shape = "flat" | "block" | "road";

/** Visual appearance data. */
export class Renderable {
  static readonly tag = "Renderable" as const;
  constructor(
    public color: string,
    public height: number,
    public shape: Shape,
  ) {}
}
