// Complete Minecraft-style Crafting (2x2 & 3x3 shaped + quick recipe book) and Furnace Smelting

export const CRAFT_RECIPES = [
  // Basics (2x2)
  { id: 'oak_planks', out: { name: 'oak_planks', count: 4 }, in: { oak_log: 1 }, tier: 2 },
  { id: 'birch_planks', out: { name: 'birch_planks', count: 4 }, in: { birch_log: 1 }, tier: 2 },
  { id: 'spruce_planks', out: { name: 'spruce_planks', count: 4 }, in: { spruce_log: 1 }, tier: 2 },
  { id: 'sticks', out: { name: 'stick', count: 4 }, in: { oak_planks: 2 }, tier: 2 },
  { id: 'sticks_birch', out: { name: 'stick', count: 4 }, in: { birch_planks: 2 }, tier: 2 },
  { id: 'sticks_spruce', out: { name: 'stick', count: 4 }, in: { spruce_planks: 2 }, tier: 2 },
  { id: 'crafting_table', out: { name: 'crafting_table', count: 1 }, in: { oak_planks: 4 }, tier: 2 },
  { id: 'torch', out: { name: 'torch', count: 4 }, in: { coal: 1, stick: 1 }, tier: 2 },
  { id: 'flint_and_steel', out: { name: 'flint_and_steel', count: 1 }, in: { iron_ingot: 1, flint: 1 }, tier: 2 },
  { id: 'shears', out: { name: 'shears', count: 1 }, in: { iron_ingot: 2 }, tier: 2 },
  { id: 'stone_bricks', out: { name: 'stone_bricks', count: 4 }, in: { stone: 4 }, tier: 2 },

  // Utility Blocks (3x3)
  { id: 'furnace', out: { name: 'furnace', count: 1 }, in: { cobblestone: 8 }, tier: 3 },
  { id: 'chest', out: { name: 'chest', count: 1 }, in: { oak_planks: 8 }, tier: 3 },
  { id: 'bucket', out: { name: 'bucket', count: 1 }, in: { iron_ingot: 3 }, tier: 3 },
  { id: 'shield', out: { name: 'shield', count: 1 }, in: { oak_planks: 6, iron_ingot: 1 }, tier: 3 },
  { id: 'bow', out: { name: 'bow', count: 1 }, in: { stick: 3, string: 3 }, tier: 3 },
  { id: 'arrow', out: { name: 'arrow', count: 4 }, in: { flint: 1, stick: 1, feather: 1 }, tier: 3 },
  { id: 'bread', out: { name: 'bread', count: 1 }, in: { wheat: 3 }, tier: 3 },
  { id: 'golden_apple', out: { name: 'golden_apple', count: 1 }, in: { apple: 1, gold_ingot: 8 }, tier: 3 },
  { id: 'bookshelf', out: { name: 'bookshelf', count: 1 }, in: { oak_planks: 6, stick: 3 }, tier: 3 },
  { id: 'tnt', out: { name: 'tnt', count: 1 }, in: { gunpowder: 5, sand: 4 }, tier: 3 },
  { id: 'red_bed', out: { name: 'red_bed', count: 1 }, in: { white_wool: 3, oak_planks: 3 }, tier: 3 },
  { id: 'red_bed_2', out: { name: 'red_bed', count: 1 }, in: { red_wool: 3, oak_planks: 3 }, tier: 3 },
  { id: 'oak_fence', out: { name: 'oak_fence', count: 3 }, in: { oak_planks: 4, stick: 2 }, tier: 3 },
  { id: 'oak_slab', out: { name: 'oak_slab', count: 6 }, in: { oak_planks: 3 }, tier: 3 },
  { id: 'diamond_block', out: { name: 'diamond_block', count: 1 }, in: { diamond: 9 }, tier: 3 },
  { id: 'diamond_from_block', out: { name: 'diamond', count: 9 }, in: { diamond_block: 1 }, tier: 2 },
  { id: 'iron_block', out: { name: 'iron_block', count: 1 }, in: { iron_ingot: 9 }, tier: 3 },
  { id: 'gold_block', out: { name: 'gold_block', count: 1 }, in: { gold_ingot: 9 }, tier: 3 },

  // Wooden Tools
  { id: 'wooden_pickaxe', out: { name: 'wooden_pickaxe', count: 1 }, in: { oak_planks: 3, stick: 2 }, tier: 3 },
  { id: 'wooden_axe', out: { name: 'wooden_axe', count: 1 }, in: { oak_planks: 3, stick: 2 }, tier: 3 },
  { id: 'wooden_shovel', out: { name: 'wooden_shovel', count: 1 }, in: { oak_planks: 1, stick: 2 }, tier: 3 },
  { id: 'wooden_sword', out: { name: 'wooden_sword', count: 1 }, in: { oak_planks: 2, stick: 1 }, tier: 3 },
  { id: 'wooden_hoe', out: { name: 'wooden_hoe', count: 1 }, in: { oak_planks: 2, stick: 2 }, tier: 3 },

  // Stone Tools
  { id: 'stone_pickaxe', out: { name: 'stone_pickaxe', count: 1 }, in: { cobblestone: 3, stick: 2 }, tier: 3 },
  { id: 'stone_axe', out: { name: 'stone_axe', count: 1 }, in: { cobblestone: 3, stick: 2 }, tier: 3 },
  { id: 'stone_shovel', out: { name: 'stone_shovel', count: 1 }, in: { cobblestone: 1, stick: 2 }, tier: 3 },
  { id: 'stone_sword', out: { name: 'stone_sword', count: 1 }, in: { cobblestone: 2, stick: 1 }, tier: 3 },
  { id: 'stone_hoe', out: { name: 'stone_hoe', count: 1 }, in: { cobblestone: 2, stick: 2 }, tier: 3 },

  // Iron Tools
  { id: 'iron_pickaxe', out: { name: 'iron_pickaxe', count: 1 }, in: { iron_ingot: 3, stick: 2 }, tier: 3 },
  { id: 'iron_axe', out: { name: 'iron_axe', count: 1 }, in: { iron_ingot: 3, stick: 2 }, tier: 3 },
  { id: 'iron_shovel', out: { name: 'iron_shovel', count: 1 }, in: { iron_ingot: 1, stick: 2 }, tier: 3 },
  { id: 'iron_sword', out: { name: 'iron_sword', count: 1 }, in: { iron_ingot: 2, stick: 1 }, tier: 3 },
  { id: 'iron_hoe', out: { name: 'iron_hoe', count: 1 }, in: { iron_ingot: 2, stick: 2 }, tier: 3 },

  // Gold Tools
  { id: 'golden_pickaxe', out: { name: 'golden_pickaxe', count: 1 }, in: { gold_ingot: 3, stick: 2 }, tier: 3 },
  { id: 'golden_axe', out: { name: 'golden_axe', count: 1 }, in: { gold_ingot: 3, stick: 2 }, tier: 3 },
  { id: 'golden_shovel', out: { name: 'golden_shovel', count: 1 }, in: { gold_ingot: 1, stick: 2 }, tier: 3 },
  { id: 'golden_sword', out: { name: 'golden_sword', count: 1 }, in: { gold_ingot: 2, stick: 1 }, tier: 3 },
  { id: 'golden_hoe', out: { name: 'golden_hoe', count: 1 }, in: { gold_ingot: 2, stick: 2 }, tier: 3 },

  // Diamond Tools
  { id: 'diamond_pickaxe', out: { name: 'diamond_pickaxe', count: 1 }, in: { diamond: 3, stick: 2 }, tier: 3 },
  { id: 'diamond_axe', out: { name: 'diamond_axe', count: 1 }, in: { diamond: 3, stick: 2 }, tier: 3 },
  { id: 'diamond_shovel', out: { name: 'diamond_shovel', count: 1 }, in: { diamond: 1, stick: 2 }, tier: 3 },
  { id: 'diamond_sword', out: { name: 'diamond_sword', count: 1 }, in: { diamond: 2, stick: 1 }, tier: 3 },
  { id: 'diamond_hoe', out: { name: 'diamond_hoe', count: 1 }, in: { diamond: 2, stick: 2 }, tier: 3 },

  // Armor Sets (Leather, Iron, Gold, Diamond)
  { id: 'leather_helmet', out: { name: 'leather_helmet', count: 1 }, in: { leather: 5 }, tier: 3 },
  { id: 'leather_chestplate', out: { name: 'leather_chestplate', count: 1 }, in: { leather: 8 }, tier: 3 },
  { id: 'leather_leggings', out: { name: 'leather_leggings', count: 1 }, in: { leather: 7 }, tier: 3 },
  { id: 'leather_boots', out: { name: 'leather_boots', count: 1 }, in: { leather: 4 }, tier: 3 },

  { id: 'iron_helmet', out: { name: 'iron_helmet', count: 1 }, in: { iron_ingot: 5 }, tier: 3 },
  { id: 'iron_chestplate', out: { name: 'iron_chestplate', count: 1 }, in: { iron_ingot: 8 }, tier: 3 },
  { id: 'iron_leggings', out: { name: 'iron_leggings', count: 1 }, in: { iron_ingot: 7 }, tier: 3 },
  { id: 'iron_boots', out: { name: 'iron_boots', count: 1 }, in: { iron_ingot: 4 }, tier: 3 },

  { id: 'golden_helmet', out: { name: 'golden_helmet', count: 1 }, in: { gold_ingot: 5 }, tier: 3 },
  { id: 'golden_chestplate', out: { name: 'golden_chestplate', count: 1 }, in: { gold_ingot: 8 }, tier: 3 },
  { id: 'golden_leggings', out: { name: 'golden_leggings', count: 1 }, in: { gold_ingot: 7 }, tier: 3 },
  { id: 'golden_boots', out: { name: 'golden_boots', count: 1 }, in: { gold_ingot: 4 }, tier: 3 },

  { id: 'diamond_helmet', out: { name: 'diamond_helmet', count: 1 }, in: { diamond: 5 }, tier: 3 },
  { id: 'diamond_chestplate', out: { name: 'diamond_chestplate', count: 1 }, in: { diamond: 8 }, tier: 3 },
  { id: 'diamond_leggings', out: { name: 'diamond_leggings', count: 1 }, in: { diamond: 7 }, tier: 3 },
  { id: 'diamond_boots', out: { name: 'diamond_boots', count: 1 }, in: { diamond: 4 }, tier: 3 },
];

export const SMELT_RECIPES = [
  { in: 'raw_iron', out: 'iron_ingot', fuel: 'coal', label: 'Nung sắt thô → Thỏi sắt' },
  { in: 'raw_gold', out: 'gold_ingot', fuel: 'coal', label: 'Nung vàng thô → Thỏi vàng' },
  { in: 'cobblestone', out: 'stone', fuel: 'coal', label: 'Nung đá cuội → Đá' },
  { in: 'sand', out: 'glass', fuel: 'coal', label: 'Nung cát → Kính' },
  { in: 'raw_pork', out: 'cooked_pork', fuel: 'coal', label: 'Nướng thịt heo chín' },
  { in: 'raw_beef', out: 'cooked_beef', fuel: 'coal', label: 'Nướng bít tết chín' },
  { in: 'raw_chicken', out: 'cooked_chicken', fuel: 'coal', label: 'Nướng thịt gà chín' },
  { in: 'oak_log', out: 'coal', fuel: 'oak_planks', label: 'Đốt gỗ sồi → Than' },
];

// Match an actual 2x2 or 3x3 crafting grid (array of item names or null) to the matching recipe
export function matchGridRecipe(gridNames, tier = 3) {
  const counts = {};
  let total = 0;
  for (const nm of gridNames) {
    if (!nm) continue;
    counts[nm] = (counts[nm] || 0) + 1;
    total++;
  }
  if (total === 0) return null;

  for (const r of CRAFT_RECIPES) {
    if (r.tier > tier) continue;
    const reqKeys = Object.keys(r.in);
    const haveKeys = Object.keys(counts);
    if (reqKeys.length !== haveKeys.length) continue;
    const ok = reqKeys.every((k) => counts[k] === r.in[k]);
    if (ok) return r;
  }
  return null;
}
