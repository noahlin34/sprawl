import type { System } from "../core/Engine";
import type { World } from "../core/World";
import type { Input } from "../core/Input";
import { Camera } from "../components/Camera";
import {
  CAM_SPEED,
  MAP_SIZE,
  TILE_WIDTH_HALF,
  TILE_HEIGHT_HALF,
} from "../Constants";

/**
 * Handles camera panning (WASD + mouse drag) and projects the mouse
 * position from screen-space into grid-space each frame.
 */
export class InputSystem implements System {
  /** Accumulated drag delta for smooth camera dragging. */
  private prevScreenX = 0;
  private prevScreenY = 0;

  update(
    dt: number,
    world: World,
    input: Input,
    ctx: CanvasRenderingContext2D,
  ): void {
    const camEntity = world.querySingle([Camera]);
    if (camEntity === undefined) return;
    const cam = world.getComponent(camEntity, Camera)!;

    // ---- WASD panning ----
    const speed = CAM_SPEED * dt;
    if (input.keysDown.has("w") || input.keysDown.has("W")) cam.y += speed;
    if (input.keysDown.has("s") || input.keysDown.has("S")) cam.y -= speed;
    if (input.keysDown.has("a") || input.keysDown.has("A")) cam.x += speed;
    if (input.keysDown.has("d") || input.keysDown.has("D")) cam.x -= speed;

    // ---- mouse drag panning ----
    if (input.isDragging) {
      cam.x += input.screenPos.x - this.prevScreenX;
      cam.y += input.screenPos.y - this.prevScreenY;
    }
    this.prevScreenX = input.screenPos.x;
    this.prevScreenY = input.screenPos.y;

    // ---- screen → world → grid projection ----
    // Undo camera offset to get world-pixel position.
    const halfW = ctx.canvas.width / 2;
    const halfH = ctx.canvas.height / 2;
    const worldX = input.screenPos.x - halfW - cam.x;
    const worldY = input.screenPos.y - halfH - cam.y;

    input.worldPos.x = worldX;
    input.worldPos.y = worldY;

    // Isometric → cartesian (grid) inverse.
    // Forward: screenX = (gx - gy) * TW/2,  screenY = (gx + gy) * TH/2
    // Inverse: gx = (worldX/TW_HALF + worldY/TH_HALF) / 2
    //          gy = (worldY/TH_HALF - worldX/TW_HALF) / 2
    const gx = Math.floor(
      (worldX / TILE_WIDTH_HALF + worldY / TILE_HEIGHT_HALF) / 2,
    );
    const gy = Math.floor(
      (worldY / TILE_HEIGHT_HALF - worldX / TILE_WIDTH_HALF) / 2,
    );

    // Clamp to map bounds (or mark out-of-bounds as -1).
    if (gx >= 0 && gx < MAP_SIZE && gy >= 0 && gy < MAP_SIZE) {
      input.gridPos.x = gx;
      input.gridPos.y = gy;
    } else {
      input.gridPos.x = -1;
      input.gridPos.y = -1;
    }
  }
}
