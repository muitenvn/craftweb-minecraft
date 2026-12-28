// Persistent Singleplayer world delta save/load (localStorage)
const SAVE_KEY = 'craftweb_sp_world_v2';

export class WorldSave {
  constructor() {
    this.deltas = new Map(); // "x,y,z" -> blockId
    this.seed = 2026;
    this.timer = null;
    this.meta = null;
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (Number.isFinite(data.seed)) this.seed = data.seed;
      this.deltas = new Map();
      if (Array.isArray(data.deltas)) {
        for (const [k, v] of data.deltas) this.deltas.set(k, v);
      }
      this.meta = data.meta || null;
      return data;
    } catch {
      return null;
    }
  }

  recordBlock(x, y, z, id) {
    const key = `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
    this.deltas.set(key, id);
    this.scheduleSave();
  }

  applyDeltas(world) {
    for (const [key, id] of this.deltas.entries()) {
      const [x, y, z] = key.split(',').map(Number);
      if ([x, y, z].every(Number.isFinite)) {
        world.setBlockRaw(x, y, z, id);
      }
    }
  }

  setMeta(meta) {
    this.meta = { ...(this.meta || {}), ...(meta || {}) };
    this.scheduleSave();
  }

  scheduleSave() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 500);
  }

  flush() {
    try {
      const payload = {
        seed: this.seed,
        meta: this.meta,
        deltas: Array.from(this.deltas.entries()).slice(-12000),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Storage quota exceeded — ignore gracefully
    }
  }

  reset(newSeed) {
    this.seed = newSeed;
    this.deltas.clear();
    this.meta = null;
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
  }
}
