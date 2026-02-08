/**
 * Minimal ECS World.
 *
 * Entities are plain numeric IDs. Components are stored in per-type Maps keyed
 * by entity ID, giving O(1) add/get and straightforward iteration.
 */

// Every component class must be identifiable at runtime via a static `tag`.
export interface ComponentClass<T = unknown> {
  new (...args: never[]): T;
  readonly tag: string;
}

export type Entity = number;

export class World {
  private nextId = 0;
  // componentTag -> (entityId -> componentInstance)
  private stores = new Map<string, Map<Entity, unknown>>();
  // Track living entities so we can iterate / remove them.
  private alive = new Set<Entity>();

  /* -------------------------------------------------- entities -- */

  createEntity(): Entity {
    const id = this.nextId++;
    this.alive.add(id);
    return id;
  }

  destroyEntity(id: Entity): void {
    this.alive.delete(id);
    for (const store of this.stores.values()) {
      store.delete(id);
    }
  }

  entityCount(): number {
    return this.alive.size;
  }

  /* ------------------------------------------------- components -- */

  addComponent<T>(entity: Entity, ctor: ComponentClass<T>, instance: T): void {
    let store = this.stores.get(ctor.tag);
    if (!store) {
      store = new Map<Entity, unknown>();
      this.stores.set(ctor.tag, store);
    }
    store.set(entity, instance);
  }

  getComponent<T>(entity: Entity, ctor: ComponentClass<T>): T | undefined {
    return this.stores.get(ctor.tag)?.get(entity) as T | undefined;
  }

  hasComponent<T>(entity: Entity, ctor: ComponentClass<T>): boolean {
    return this.stores.get(ctor.tag)?.has(entity) === true;
  }

  removeComponent<T>(entity: Entity, ctor: ComponentClass<T>): void {
    this.stores.get(ctor.tag)?.delete(entity);
  }

  /* ---------------------------------------------------- queries -- */

  /**
   * Return every entity that owns *all* of the listed component types.
   * The result is a generator to avoid allocating arrays on hot paths.
   */
  *query(required: ComponentClass[]): Generator<Entity> {
    if (required.length === 0) return;

    // Pick the smallest store as the driver to minimise iterations.
    let smallest: Map<Entity, unknown> | undefined;
    let smallestSize = Infinity;
    for (const ctor of required) {
      const store = this.stores.get(ctor.tag);
      if (!store || store.size === 0) return; // can't match anything
      if (store.size < smallestSize) {
        smallest = store;
        smallestSize = store.size;
      }
    }

    for (const entity of smallest!.keys()) {
      if (!this.alive.has(entity)) continue;
      let match = true;
      for (const ctor of required) {
        if (!this.stores.get(ctor.tag)!.has(entity)) {
          match = false;
          break;
        }
      }
      if (match) yield entity;
    }
  }

  /**
   * Convenience: return the *first* entity matching the query, or undefined.
   */
  querySingle(required: ComponentClass[]): Entity | undefined {
    for (const e of this.query(required)) return e;
    return undefined;
  }
}
