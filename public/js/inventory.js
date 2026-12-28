// Pure state model for full Minecraft Inventory:
// 9-slot hotbar, 27-slot backpack, 4 armor slots, interactive 2x2/3x3 craft grid, and persistent chests

import { getItemDef, isItemId } from './items.js';

export class PlayerInventory {
  constructor() {
    this.hotbar = new Array(9).fill(null);
    this.backpack = new Array(27).fill(null);
    this.armor = new Array(4).fill(null); // 0: helmet, 1: chestplate, 2: leggings, 3: boots
    this.craftGrid = new Array(9).fill(null); // 2x2 uses indices [0,1,3,4], 3x3 uses [0..8]
    this.chests = new Map(); // "x,y,z" -> Array(27)
  }

  clearAll() {
    this.hotbar.fill(null);
    this.backpack.fill(null);
    this.armor.fill(null);
    this.craftGrid.fill(null);
  }

  getListAndIdx(container, idx, chestKey = null) {
    if (container === 'hotbar') return { list: this.hotbar, idx };
    if (container === 'backpack') return { list: this.backpack, idx };
    if (container === 'armor') return { list: this.armor, idx };
    if (container === 'craft') return { list: this.craftGrid, idx };
    if (container === 'chest' && chestKey) {
      return { list: this.getChest(chestKey), idx };
    }
    return null;
  }

  getChest(key) {
    if (!this.chests.has(key)) {
      this.chests.set(key, new Array(27).fill(null));
    }
    return this.chests.get(key);
  }

  getSlotMaxStack(id) {
    if (!id) return 64;
    return isItemId(id) ? (getItemDef(id)?.stack ?? 64) : 64;
  }

  // Add item into hotbar first, then backpack (exact Minecraft pickup behavior)
  addItem(id, count = 1, dur = undefined) {
    if (!id || count <= 0) return count;
    const maxStack = this.getSlotMaxStack(id);

    const tryStack = (arr) => {
      for (let i = 0; i < arr.length && count > 0; i++) {
        const s = arr[i];
        if (s && s.id === id && s.count < maxStack && dur === undefined && s.dur === undefined) {
          const add = Math.min(maxStack - s.count, count);
          s.count += add;
          count -= add;
        }
      }
    };
    const tryEmpty = (arr) => {
      for (let i = 0; i < arr.length && count > 0; i++) {
        if (!arr[i] || arr[i].id === 0) {
          const add = Math.min(maxStack, count);
          const obj = { id, count: add };
          if (dur !== undefined) obj.dur = dur;
          else if (isItemId(id) && getItemDef(id)?.maxDur) obj.dur = getItemDef(id).maxDur;
          arr[i] = obj;
          count -= add;
        }
      }
    };

    tryStack(this.hotbar);
    tryStack(this.backpack);
    tryEmpty(this.hotbar);
    tryEmpty(this.backpack);
    return count; // leftover if totally full
  }

  countById(id) {
    let total = 0;
    for (const s of this.hotbar) if (s?.id === id) total += s.count;
    for (const s of this.backpack) if (s?.id === id) total += s.count;
    return total;
  }

  countByMatcher(matchFn) {
    let total = 0;
    for (const s of this.hotbar) if (s && s.id > 0 && matchFn(s.id)) total += s.count;
    for (const s of this.backpack) if (s && s.id > 0 && matchFn(s.id)) total += s.count;
    return total;
  }

  consumeByMatcher(matchFn, count = 1) {
    if (this.countByMatcher(matchFn) < count) return false;
    let rem = count;
    for (const arr of [this.hotbar, this.backpack]) {
      for (let i = 0; i < arr.length && rem > 0; i++) {
        const s = arr[i];
        if (s && s.id > 0 && matchFn(s.id)) {
          const take = Math.min(s.count, rem);
          s.count -= take;
          rem -= take;
          if (s.count <= 0) arr[i] = null;
        }
      }
    }
    return true;
  }

  getArmorPoints() {
    let total = 0;
    for (const s of this.armor) {
      if (s && isItemId(s.id)) {
        total += getItemDef(s.id)?.armor || 0;
      }
    }
    return Math.min(20, total);
  }

  damageHeldTool(slotIdx, amount = 1) {
    const s = this.hotbar[slotIdx];
    if (!s || !isItemId(s.id)) return false;
    const def = getItemDef(s.id);
    if (!def?.maxDur) return false;
    s.dur = (s.dur ?? def.maxDur) - amount;
    if (s.dur <= 0) {
      this.hotbar[slotIdx] = null;
      return true; // broke!
    }
    return false;
  }

  damageArmor(amount = 1) {
    for (let i = 0; i < 4; i++) {
      const s = this.armor[i];
      if (!s || !isItemId(s.id)) continue;
      const def = getItemDef(s.id);
      if (!def?.maxDur) continue;
      s.dur = (s.dur ?? def.maxDur) - amount;
      if (s.dur <= 0) this.armor[i] = null;
    }
  }

  serialize() {
    return {
      hotbar: this.hotbar,
      backpack: this.backpack,
      armor: this.armor,
      chests: Array.from(this.chests.entries()),
    };
  }

  deserialize(data) {
    if (!data) return false;
    if (Array.isArray(data.hotbar) && data.hotbar.length === 9) {
      this.hotbar = data.hotbar.map((s) => (s && s.id > 0 ? { ...s } : null));
    }
    if (Array.isArray(data.backpack) && data.backpack.length === 27) {
      this.backpack = data.backpack.map((s) => (s && s.id > 0 ? { ...s } : null));
    }
    if (Array.isArray(data.armor) && data.armor.length === 4) {
      this.armor = data.armor.map((s) => (s && s.id > 0 ? { ...s } : null));
    }
    if (Array.isArray(data.chests)) {
      this.chests = new Map(data.chests);
    }
    return true;
  }
}
