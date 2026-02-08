import type { System } from "../core/Engine";
import type { World, Entity } from "../core/World";
import type { Input } from "../core/Input";
import { Camera } from "../components/Camera";
import { Transform } from "../components/Transform";
import { Renderable } from "../components/Renderable";
import { Structure } from "../components/Structure";
import {
  TILE_HEIGHT,
  TILE_WIDTH_HALF,
  TILE_HEIGHT_HALF,
  MAP_SIZE,
} from "../Constants";

/**
 * Isometric renderer using the Painter's Algorithm.
 *
 * Draw order: iterate rows then columns (top-left to bottom-right in
 * iso space) so closer tiles paint over farther ones.
 */
export class RenderSystem implements System {
  /**
   * Look-up: grid index → entity placed there (or undefined).
   * Rebuilt every frame from ECS queries so it stays in sync.
   */
  private structureAt: (Entity | undefined)[] = new Array(
    MAP_SIZE * MAP_SIZE,
  );

  /* ================================================ main update === */

  update(
    _dt: number,
    world: World,
    input: Input,
    ctx: CanvasRenderingContext2D,
  ): void {
    const canvas = ctx.canvas;

    // ---- clear ----
    ctx.fillStyle = "#1a1a2e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // ---- camera ----
    const camEntity = world.querySingle([Camera]);
    if (camEntity === undefined) return;
    const cam = world.getComponent(camEntity, Camera)!;
    const offsetX = canvas.width / 2 + cam.x;
    const offsetY = canvas.height / 2 + cam.y;

    // ---- rebuild per-tile structure index ----
    this.structureAt.fill(undefined);
    for (const e of world.query([Transform, Renderable, Structure])) {
      const t = world.getComponent(e, Transform)!;
      const idx = t.y * MAP_SIZE + t.x;
      if (idx >= 0 && idx < MAP_SIZE * MAP_SIZE) {
        this.structureAt[idx] = e;
      }
    }

    // ---- z-sorted draw (painter's algorithm) ----
    // Iterate in isometric depth order: row by row, column by column.
    for (let gy = 0; gy < MAP_SIZE; gy++) {
      for (let gx = 0; gx < MAP_SIZE; gx++) {
        const sx = (gx - gy) * TILE_WIDTH_HALF + offsetX;
        const sy = (gx + gy) * TILE_HEIGHT_HALF + offsetY;

        // --- ground tile ---
        this.drawDiamond(ctx, sx, sy, "#3a6b35", "#2d5a2a");

        // --- cursor highlight ---
        if (gx === input.gridPos.x && gy === input.gridPos.y) {
          this.drawCursor(ctx, sx, sy);
        }

        // --- structure on this tile ---
        const idx = gy * MAP_SIZE + gx;
        const entity = this.structureAt[idx];
        if (entity !== undefined) {
          const rend = world.getComponent(entity, Renderable)!;
          switch (rend.shape) {
            case "road":
              this.drawRoad(ctx, sx, sy);
              break;
            case "block":
              this.drawBlock(ctx, sx, sy, rend.color, rend.height);
              break;
            case "flat":
              this.drawDiamond(ctx, sx, sy, rend.color, rend.color);
              break;
          }
        }
      }
    }
  }

  /* =========================================== drawing helpers === */

  /** Iso diamond (ground tile). `sx, sy` is the top vertex. */
  private drawDiamond(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    fillTop: string,
    stroke: string,
  ): void {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF);
    ctx.lineTo(sx, sy + TILE_HEIGHT);
    ctx.lineTo(sx - TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF);
    ctx.closePath();
    ctx.fillStyle = fillTop;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /** Semi-transparent highlight over the hovered tile. */
  private drawCursor(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF);
    ctx.lineTo(sx, sy + TILE_HEIGHT);
    ctx.lineTo(sx - TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /** Road: a slightly raised, flat dark-gray surface. */
  private drawRoad(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
  ): void {
    const lift = 2; // subtle raise
    // Top face
    ctx.beginPath();
    ctx.moveTo(sx, sy - lift);
    ctx.lineTo(sx + TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF - lift);
    ctx.lineTo(sx, sy + TILE_HEIGHT - lift);
    ctx.lineTo(sx - TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF - lift);
    ctx.closePath();
    ctx.fillStyle = "#6b6b6b";
    ctx.fill();
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /**
   * Isometric block (building).
   *
   * Draws three faces: top (light), left (medium), right (dark).
   * `h` is the block height in pixels.
   */
  private drawBlock(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    baseColor: string,
    h: number,
  ): void {
    // Derive face shades from the base colour.
    const top = baseColor;
    const left = this.shadeColor(baseColor, -30);
    const right = this.shadeColor(baseColor, -55);

    // -- top face --
    ctx.beginPath();
    ctx.moveTo(sx, sy - h);
    ctx.lineTo(sx + TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF - h);
    ctx.lineTo(sx, sy + TILE_HEIGHT - h);
    ctx.lineTo(sx - TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF - h);
    ctx.closePath();
    ctx.fillStyle = top;
    ctx.fill();

    // -- left face --
    ctx.beginPath();
    ctx.moveTo(sx - TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF - h);
    ctx.lineTo(sx, sy + TILE_HEIGHT - h);
    ctx.lineTo(sx, sy + TILE_HEIGHT);
    ctx.lineTo(sx - TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF);
    ctx.closePath();
    ctx.fillStyle = left;
    ctx.fill();

    // -- right face --
    ctx.beginPath();
    ctx.moveTo(sx + TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF - h);
    ctx.lineTo(sx, sy + TILE_HEIGHT - h);
    ctx.lineTo(sx, sy + TILE_HEIGHT);
    ctx.lineTo(sx + TILE_WIDTH_HALF, sy + TILE_HEIGHT_HALF);
    ctx.closePath();
    ctx.fillStyle = right;
    ctx.fill();
  }

  /** Darken or lighten a hex colour by `amount` (negative = darker). */
  private shadeColor(hex: string, amount: number): string {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  }
}
