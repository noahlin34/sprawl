/** Camera offset in world-pixel space. Only one entity should have this. */
export class Camera {
  static readonly tag = "Camera" as const;
  constructor(
    public x: number,
    public y: number,
    public zoom: number,
  ) {}
}
