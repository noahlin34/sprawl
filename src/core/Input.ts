/**
 * Centralised input state polled once per frame by systems.
 *
 * Owns all DOM event listeners and exposes clean, frame-coherent snapshots
 * so systems never touch the DOM directly.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export class Input {
  /* ---- keyboard ---- */
  readonly keysDown = new Set<string>();
  /** Keys that transitioned to "down" THIS frame. Cleared each frame. */
  readonly keysPressed = new Set<string>();

  /* ---- mouse ---- */
  /** Position relative to the canvas, in CSS pixels. */
  readonly screenPos: Vec2 = { x: 0, y: 0 };
  /** Position in world-space (set by InputSystem after projection). */
  readonly worldPos: Vec2 = { x: 0, y: 0 };
  /** Grid cell the mouse maps to (set by InputSystem). */
  readonly gridPos: Vec2 = { x: -1, y: -1 };

  /** True for the single frame a click completes. */
  clicked = false;
  /** True while the primary button is held. */
  isDown = false;
  /** True once a drag threshold is exceeded while button is held. */
  isDragging = false;

  // Internal drag bookkeeping
  private dragOrigin: Vec2 = { x: 0, y: 0 };
  private static readonly DRAG_THRESHOLD = 4; // px

  constructor(canvas: HTMLCanvasElement) {
    // --- keyboard ---
    window.addEventListener("keydown", (e) => {
      if (!this.keysDown.has(e.key)) this.keysPressed.add(e.key);
      this.keysDown.add(e.key);
    });
    window.addEventListener("keyup", (e) => {
      this.keysDown.delete(e.key);
    });

    // --- mouse ---
    canvas.addEventListener("mousemove", (e) => {
      this.screenPos.x = e.offsetX;
      this.screenPos.y = e.offsetY;
      if (this.isDown && !this.isDragging) {
        const dx = this.screenPos.x - this.dragOrigin.x;
        const dy = this.screenPos.y - this.dragOrigin.y;
        if (dx * dx + dy * dy > Input.DRAG_THRESHOLD * Input.DRAG_THRESHOLD) {
          this.isDragging = true;
        }
      }
    });
    canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0) {
        this.isDown = true;
        this.dragOrigin.x = e.offsetX;
        this.dragOrigin.y = e.offsetY;
      }
    });
    canvas.addEventListener("mouseup", (e) => {
      if (e.button === 0) {
        if (!this.isDragging) this.clicked = true;
        this.isDown = false;
        this.isDragging = false;
      }
    });
    canvas.addEventListener("mouseleave", () => {
      this.isDown = false;
      this.isDragging = false;
    });

    // Prevent context menu on the canvas
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /** Call at the END of each frame to reset per-frame flags. */
  endFrame(): void {
    this.clicked = false;
    this.keysPressed.clear();
  }
}
