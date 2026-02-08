import type { System } from "../core/Engine";
import type { World } from "../core/World";
import type { Input } from "../core/Input";
import { Transform } from "../components/Transform";
import { Renderable } from "../components/Renderable";
import { Structure, type StructureType } from "../components/Structure";
import { MAP_SIZE } from "../Constants";

export type ToolType = StructureType | "none";

/**
 * Reads number-key presses to select a tool, and on click places a
 * structure entity on the grid if the target tile is unoccupied.
 */
export class BuildingSystem implements System {
  activeTool: ToolType = "none";

  /**
   * Flat occupancy grid. `true` means the cell is already built on.
   * Index: `y * MAP_SIZE + x`.
   */
  private occupied: boolean[] = new Array(MAP_SIZE * MAP_SIZE).fill(false);

  update(
    _dt: number,
    world: World,
    input: Input,
    _ctx: CanvasRenderingContext2D,
  ): void {
    // ---- tool selection ----
    if (input.keysPressed.has("1")) this.activeTool = "road";
    if (input.keysPressed.has("2")) this.activeTool = "house";
    if (input.keysPressed.has("Escape")) this.activeTool = "none";

    // Update HUD
    const el = document.getElementById("tool-display");
    if (el) el.textContent = `Tool: ${this.activeTool}`;

    // ---- placement ----
    if (!input.clicked) return;
    if (this.activeTool === "none") return;

    const gx = input.gridPos.x;
    const gy = input.gridPos.y;
    if (gx < 0 || gy < 0) return; // out of bounds

    const idx = gy * MAP_SIZE + gx;
    if (this.occupied[idx]) return; // already occupied

    // Mark occupied
    this.occupied[idx] = true;

    // Create the structure entity
    const entity = world.createEntity();
    world.addComponent(entity, Transform, new Transform(gx, gy));

    switch (this.activeTool) {
      case "road":
        world.addComponent(
          entity,
          Renderable,
          new Renderable("#6b6b6b", 2, "road"),
        );
        world.addComponent(entity, Structure, new Structure("road", 1));
        break;
      case "house":
        world.addComponent(
          entity,
          Renderable,
          new Renderable("#c0392b", 20, "block"),
        );
        world.addComponent(entity, Structure, new Structure("house", 1));
        break;
      case "commercial":
        world.addComponent(
          entity,
          Renderable,
          new Renderable("#2980b9", 30, "block"),
        );
        world.addComponent(entity, Structure, new Structure("commercial", 1));
        break;
    }
  }
}
