// Minecraft-style Crafting (2x2 & 3x3) and Furnace Smelting recipes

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

  // Utility blocks (3x3)
  { id: 'furnace', out: { name: 'furnace', count: 1 }, in: { cobblestone: 8 }, tier: 3 },
  { id: 'chest', out: { name: 'chest', count: 1 }, in: { oak_planks: 8 }, tier: 3 },
  { id: 'bread', out: { name: 'bread', count: 1 }, in: { wheat: 3 }, tier: 3 },
  { id: 'bookshelf', out: { name: 'bookshelf', count: 1 }, in: { oak_planks: 6, stick: 3 }, tier: 3 },
  { id: 'tnt', out: { name: 'tnt', count: 1 }, in: { gunpowder: 5, sand: 4 }, tier: 3 },
  { id: 'stone_bricks', out: { name: 'stone_bricks', count: 4 }, in: { stone: 4 }, tier: 2 },
  { id: 'diamond_block', out: { name: 'diamond_block', count: 1 }, in: { diamond: 9 }, tier: 3 },
  { id: 'diamond_from_block', out: { name: 'diamond', count: 9 }, in: { diamond_block: 1 }, tier: 2 },
  { id: 'iron_block', out: { name: 'iron_block', count: 1 }, in: { iron_ingot: 9 }, tier: 3 },
  { id: 'gold_block', out: { name: 'gold_block', count: 1 }, in: { gold_ingot: 9 }, tier: 3 },

  // Wooden Tools (3x3)
  { id: 'wooden_pickaxe', out: { name: 'wooden_pickaxe', count: 1 }, in: { oak_planks: 3, stick: 2 }, tier: 3 },
  { id: 'wooden_axe', out: { name: 'wooden_axe', count: 1 }, in: { oak_planks: 3, stick: 2 }, tier: 3 },
  { id: 'wooden_shovel', out: { name: 'wooden_shovel', count: 1 }, in: { oak_planks: 1, stick: 2 }, tier: 3 },
  { id: 'wooden_sword', out: { name: 'wooden_sword', count: 1 }, in: { oak_planks: 2, stick: 1 }, tier: 3 },

  // Stone Tools (3x3)
  { id: 'stone_pickaxe', out: { name: 'stone_pickaxe', count: 1 }, in: { cobblestone: 3, stick: 2 }, tier: 3 },
  { id: 'stone_axe', out: { name: 'stone_axe', count: 1 }, in: { cobblestone: 3, stick: 2 }, tier: 3 },
  { id: 'stone_shovel', out: { name: 'stone_shovel', count: 1 }, in: { cobblestone: 1, stick: 2 }, tier: 3 },
  { id: 'stone_sword', out: { name: 'stone_sword', count: 1 }, in: { cobblestone: 2, stick: 1 }, tier: 3 },

  // Iron Tools (3x3)
  { id: 'iron_pickaxe', out: { name: 'iron_pickaxe', count: 1 }, in: { iron_ingot: 3, stick: 2 }, tier: 3 },
  { id: 'iron_axe', out: { name: 'iron_axe', count: 1 }, in: { iron_ingot: 3, stick: 2 }, tier: 3 },
  { id: 'iron_shovel', out: { name: 'iron_shovel', count: 1 }, in: { iron_ingot: 1, stick: 2 }, tier: 3 },
  { id: 'iron_sword', out: { name: 'iron_sword', count: 1 }, in: { iron_ingot: 2, stick: 1 }, tier: 3 },

  // Diamond Tools (3x3)
  { id: 'diamond_pickaxe', out: { name: 'diamond_pickaxe', count: 1 }, in: { diamond: 3, stick: 2 }, tier: 3 },
  { id: 'diamond_axe', out: { name: 'diamond_axe', count: 1 }, in: { diamond: 3, stick: 2 }, tier: 3 },
  { id: 'diamond_sword', out: { name: 'diamond_sword', count: 1 }, in: { diamond: 2, stick: 1 }, tier: 3 },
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
