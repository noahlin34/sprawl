import { World } from "./World";
import { Input } from "./Input";

/**
 * Minimal game-loop driver.
 *
 * Owns the World, the Input manager, and the ordered list of Systems.
 * Each frame: poll input → update systems → reset per-frame input state.
 */

export interface System {
  /** Called once when the engine starts. */
  init?(world: World, input: Input, ctx: CanvasRenderingContext2D): void;
  /** Called every frame. `dt` is seconds since last frame (capped). */
  update(
    dt: number,
    world: World,
    input: Input,
    ctx: CanvasRenderingContext2D,
  ): void;
}

export class Engine {
  readonly world = new World();
  readonly input: Input;
  readonly ctx: CanvasRenderingContext2D;
  private systems: System[] = [];
  private running = false;
  private lastTime = 0;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2d context");
    this.ctx = ctx;
    this.input = new Input(canvas);
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  addSystem(system: System): this {
    this.systems.push(system);
    return this;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    for (const sys of this.systems) {
      sys.init?.(this.world, this.input, this.ctx);
    }
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private loop(now: number): void {
    if (!this.running) return;
    const dt = Math.min((now - this.lastTime) / 1000, 0.05); // cap at 50 ms
    this.lastTime = now;

    for (const sys of this.systems) {
      sys.update(dt, this.world, this.input, this.ctx);
    }

    this.input.endFrame();
    requestAnimationFrame((t) => this.loop(t));
  }

  private resize(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
}
