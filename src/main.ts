import { Engine } from "./core/Engine";
import { Camera } from "./components/Camera";
import { InputSystem } from "./systems/InputSystem";
import { BuildingSystem } from "./systems/BuildingSystem";
import { RenderSystem } from "./systems/RenderSystem";

/* ---- bootstrap ---- */

const canvas = document.getElementById("game") as HTMLCanvasElement;
if (!canvas) throw new Error("Canvas #game not found");

const engine = new Engine(canvas);

/* ---- camera entity ---- */

const cam = engine.world.createEntity();
engine.world.addComponent(cam, Camera, new Camera(0, 0, 1));

/* ---- register systems (order matters) ---- */

engine.addSystem(new InputSystem());
engine.addSystem(new BuildingSystem());
engine.addSystem(new RenderSystem());

/* ---- go ---- */

engine.start();
