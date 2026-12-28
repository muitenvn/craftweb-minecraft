// Complete Survival & Creative item catalog:
// 5 tool tiers x 5 tools (25) + 4 armor tiers x 4 pieces (16) + utility + food + materials (~70 items)
// IDs start at 2000 so they never collide with voxel block IDs (0..1999)

export const ITEM_DEFS = [
  // Materials
  { id: 2001, name: 'stick', label: 'Gậy gỗ', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2002, name: 'coal', label: 'Than', stack: 64, kind: 'mat', fuel: 80, cat: 'items' },
  { id: 2003, name: 'raw_iron', label: 'Quặng sắt thô', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2004, name: 'iron_ingot', label: 'Thỏi sắt', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2005, name: 'raw_gold', label: 'Quặng vàng thô', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2006, name: 'gold_ingot', label: 'Thỏi vàng', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2007, name: 'diamond', label: 'Kim cương', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2008, name: 'emerald', label: 'Ngọc lục bảo', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2009, name: 'string', label: 'Sợi chỉ', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2010, name: 'gunpowder', label: 'Thuốc súng', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2011, name: 'rotten_flesh', label: 'Thịt thối', stack: 64, kind: 'food', food: 4, cat: 'food' },
  { id: 2012, name: 'wheat', label: 'Lúa mì', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2013, name: 'wheat_seeds', label: 'Hạt lúa mì', stack: 64, kind: 'seed', cat: 'items' },
  { id: 2014, name: 'leather', label: 'Da thuộc', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2015, name: 'feather', label: 'Lông gà', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2016, name: 'bone', label: 'Xương', stack: 64, kind: 'mat', cat: 'items' },
  { id: 2017, name: 'flint', label: 'Đá lửa', stack: 64, kind: 'mat', cat: 'items' },

  // Food
  { id: 2020, name: 'apple', label: 'Táo đỏ', stack: 64, kind: 'food', food: 4, cat: 'food' },
  { id: 2021, name: 'bread', label: 'Bánh mì', stack: 64, kind: 'food', food: 5, cat: 'food' },
  { id: 2022, name: 'raw_pork', label: 'Thịt heo sống', stack: 64, kind: 'food', food: 3, cat: 'food' },
  { id: 2023, name: 'cooked_pork', label: 'Thịt heo chín', stack: 64, kind: 'food', food: 8, cat: 'food' },
  { id: 2024, name: 'raw_beef', label: 'Thịt bò sống', stack: 64, kind: 'food', food: 3, cat: 'food' },
  { id: 2025, name: 'cooked_beef', label: 'Bít tết chín', stack: 64, kind: 'food', food: 8, cat: 'food' },
  { id: 2026, name: 'raw_chicken', label: 'Thịt gà sống', stack: 64, kind: 'food', food: 2, cat: 'food' },
  { id: 2027, name: 'cooked_chicken', label: 'Thịt gà chín', stack: 64, kind: 'food', food: 6, cat: 'food' },
  { id: 2028, name: 'golden_apple', label: 'Táo vàng', stack: 64, kind: 'food', food: 6, heal: 8, cat: 'food' },

  // Utility & Ranged
  { id: 2050, name: 'bucket', label: 'Xô sắt', stack: 16, kind: 'utility', cat: 'tools' },
  { id: 2051, name: 'water_bucket', label: 'Xô nước', stack: 1, kind: 'utility', cat: 'tools' },
  { id: 2052, name: 'lava_bucket', label: 'Xô dung nham', stack: 1, kind: 'utility', cat: 'tools' },
  { id: 2053, name: 'flint_and_steel', label: 'Bật lửa', stack: 1, kind: 'utility', maxDur: 64, cat: 'tools' },
  { id: 2054, name: 'shears', label: 'Kéo cắt lông', stack: 1, kind: 'utility', maxDur: 238, cat: 'tools' },
  { id: 2055, name: 'bow', label: 'Cung tên', stack: 1, kind: 'utility', maxDur: 384, cat: 'tools' },
  { id: 2056, name: 'arrow', label: 'Mũi tên', stack: 64, kind: 'mat', cat: 'tools' },
  { id: 2057, name: 'shield', label: 'Khiên', stack: 1, kind: 'utility', maxDur: 336, cat: 'armor' },

  // Pickaxes
  { id: 2101, name: 'wooden_pickaxe', label: 'Cuốc gỗ', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 2.2, atk: 2, maxDur: 59, color: '#a87d44', cat: 'tools' },
  { id: 2102, name: 'stone_pickaxe', label: 'Cuốc đá', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 4.0, atk: 3, maxDur: 131, color: '#8f9396', cat: 'tools' },
  { id: 2103, name: 'iron_pickaxe', label: 'Cuốc sắt', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 6.2, atk: 4, maxDur: 250, color: '#e2e6ea', cat: 'tools' },
  { id: 2104, name: 'golden_pickaxe', label: 'Cuốc vàng', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 10.5, atk: 2, maxDur: 32, color: '#f5cb38', cat: 'tools' },
  { id: 2105, name: 'diamond_pickaxe', label: 'Cuốc kim cương', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 9.0, atk: 5, maxDur: 1561, color: '#4ee6df', cat: 'tools' },

  // Axes
  { id: 2111, name: 'wooden_axe', label: 'Rìu gỗ', stack: 1, kind: 'tool', tool: 'axe', speed: 2.2, atk: 5, maxDur: 59, color: '#a87d44', cat: 'tools' },
  { id: 2112, name: 'stone_axe', label: 'Rìu đá', stack: 1, kind: 'tool', tool: 'axe', speed: 4.0, atk: 7, maxDur: 131, color: '#8f9396', cat: 'tools' },
  { id: 2113, name: 'iron_axe', label: 'Rìu sắt', stack: 1, kind: 'tool', tool: 'axe', speed: 6.2, atk: 8, maxDur: 250, color: '#e2e6ea', cat: 'tools' },
  { id: 2114, name: 'golden_axe', label: 'Rìu vàng', stack: 1, kind: 'tool', tool: 'axe', speed: 10.0, atk: 5, maxDur: 32, color: '#f5cb38', cat: 'tools' },
  { id: 2115, name: 'diamond_axe', label: 'Rìu kim cương', stack: 1, kind: 'tool', tool: 'axe', speed: 8.5, atk: 9, maxDur: 1561, color: '#4ee6df', cat: 'tools' },

  // Shovels
  { id: 2121, name: 'wooden_shovel', label: 'Xẻng gỗ', stack: 1, kind: 'tool', tool: 'shovel', speed: 2.5, atk: 2, maxDur: 59, color: '#a87d44', cat: 'tools' },
  { id: 2122, name: 'stone_shovel', label: 'Xẻng đá', stack: 1, kind: 'tool', tool: 'shovel', speed: 4.5, atk: 3, maxDur: 131, color: '#8f9396', cat: 'tools' },
  { id: 2123, name: 'iron_shovel', label: 'Xẻng sắt', stack: 1, kind: 'tool', tool: 'shovel', speed: 6.8, atk: 4, maxDur: 250, color: '#e2e6ea', cat: 'tools' },
  { id: 2124, name: 'golden_shovel', label: 'Xẻng vàng', stack: 1, kind: 'tool', tool: 'shovel', speed: 10.5, atk: 2, maxDur: 32, color: '#f5cb38', cat: 'tools' },
  { id: 2125, name: 'diamond_shovel', label: 'Xẻng kim cương', stack: 1, kind: 'tool', tool: 'shovel', speed: 8.8, atk: 5, maxDur: 1561, color: '#4ee6df', cat: 'tools' },

  // Swords
  { id: 2131, name: 'wooden_sword', label: 'Kiếm gỗ', stack: 1, kind: 'tool', tool: 'sword', speed: 1.4, atk: 4, maxDur: 59, color: '#a87d44', cat: 'tools' },
  { id: 2132, name: 'stone_sword', label: 'Kiếm đá', stack: 1, kind: 'tool', tool: 'sword', speed: 1.5, atk: 5, maxDur: 131, color: '#8f9396', cat: 'tools' },
  { id: 2133, name: 'iron_sword', label: 'Kiếm sắt', stack: 1, kind: 'tool', tool: 'sword', speed: 1.6, atk: 6, maxDur: 250, color: '#e2e6ea', cat: 'tools' },
  { id: 2134, name: 'golden_sword', label: 'Kiếm vàng', stack: 1, kind: 'tool', tool: 'sword', speed: 1.5, atk: 4, maxDur: 32, color: '#f5cb38', cat: 'tools' },
  { id: 2135, name: 'diamond_sword', label: 'Kiếm kim cương', stack: 1, kind: 'tool', tool: 'sword', speed: 1.8, atk: 8, maxDur: 1561, color: '#4ee6df', cat: 'tools' },

  // Hoes
  { id: 2141, name: 'wooden_hoe', label: 'Cuốc đất gỗ', stack: 1, kind: 'tool', tool: 'hoe', speed: 2.0, atk: 1, maxDur: 59, color: '#a87d44', cat: 'tools' },
  { id: 2142, name: 'stone_hoe', label: 'Cuốc đất đá', stack: 1, kind: 'tool', tool: 'hoe', speed: 3.0, atk: 1, maxDur: 131, color: '#8f9396', cat: 'tools' },
  { id: 2143, name: 'iron_hoe', label: 'Cuốc đất sắt', stack: 1, kind: 'tool', tool: 'hoe', speed: 4.5, atk: 1, maxDur: 250, color: '#e2e6ea', cat: 'tools' },
  { id: 2144, name: 'golden_hoe', label: 'Cuốc đất vàng', stack: 1, kind: 'tool', tool: 'hoe', speed: 6.0, atk: 1, maxDur: 32, color: '#f5cb38', cat: 'tools' },
  { id: 2145, name: 'diamond_hoe', label: 'Cuốc đất kim cương', stack: 1, kind: 'tool', tool: 'hoe', speed: 6.5, atk: 1, maxDur: 1561, color: '#4ee6df', cat: 'tools' },

  // Armor Sets (slot: 0 helmet, 1 chestplate, 2 leggings, 3 boots)
  { id: 2201, name: 'leather_helmet', label: 'Mũ da', stack: 1, kind: 'armor', slot: 0, armor: 1, maxDur: 55, color: '#9c6238', cat: 'armor' },
  { id: 2202, name: 'leather_chestplate', label: 'Áo giáp da', stack: 1, kind: 'armor', slot: 1, armor: 3, maxDur: 80, color: '#9c6238', cat: 'armor' },
  { id: 2203, name: 'leather_leggings', label: 'Quần da', stack: 1, kind: 'armor', slot: 2, armor: 2, maxDur: 75, color: '#9c6238', cat: 'armor' },
  { id: 2204, name: 'leather_boots', label: 'Ủng da', stack: 1, kind: 'armor', slot: 3, armor: 1, maxDur: 65, color: '#9c6238', cat: 'armor' },

  { id: 2211, name: 'iron_helmet', label: 'Mũ sắt', stack: 1, kind: 'armor', slot: 0, armor: 2, maxDur: 165, color: '#d8dce0', cat: 'armor' },
  { id: 2212, name: 'iron_chestplate', label: 'Áo giáp sắt', stack: 1, kind: 'armor', slot: 1, armor: 6, maxDur: 240, color: '#d8dce0', cat: 'armor' },
  { id: 2213, name: 'iron_leggings', label: 'Quần sắt', stack: 1, kind: 'armor', slot: 2, armor: 5, maxDur: 225, color: '#d8dce0', cat: 'armor' },
  { id: 2214, name: 'iron_boots', label: 'Ủng sắt', stack: 1, kind: 'armor', slot: 3, armor: 2, maxDur: 195, color: '#d8dce0', cat: 'armor' },

  { id: 2221, name: 'golden_helmet', label: 'Mũ vàng', stack: 1, kind: 'armor', slot: 0, armor: 2, maxDur: 77, color: '#f5cb38', cat: 'armor' },
  { id: 2222, name: 'golden_chestplate', label: 'Áo giáp vàng', stack: 1, kind: 'armor', slot: 1, armor: 5, maxDur: 112, color: '#f5cb38', cat: 'armor' },
  { id: 2223, name: 'golden_leggings', label: 'Quần vàng', stack: 1, kind: 'armor', slot: 2, armor: 3, maxDur: 105, color: '#f5cb38', cat: 'armor' },
  { id: 2224, name: 'golden_boots', label: 'Ủng vàng', stack: 1, kind: 'armor', slot: 3, armor: 1, maxDur: 91, color: '#f5cb38', cat: 'armor' },

  { id: 2231, name: 'diamond_helmet', label: 'Mũ kim cương', stack: 1, kind: 'armor', slot: 0, armor: 3, maxDur: 363, color: '#4ee6df', cat: 'armor' },
  { id: 2232, name: 'diamond_chestplate', label: 'Áo kim cương', stack: 1, kind: 'armor', slot: 1, armor: 8, maxDur: 528, color: '#4ee6df', cat: 'armor' },
  { id: 2233, name: 'diamond_leggings', label: 'Quần kim cương', stack: 1, kind: 'armor', slot: 2, armor: 6, maxDur: 495, color: '#4ee6df', cat: 'armor' },
  { id: 2234, name: 'diamond_boots', label: 'Ủng kim cương', stack: 1, kind: 'armor', slot: 3, armor: 3, maxDur: 429, color: '#4ee6df', cat: 'armor' },
];

export const ITEMS_BY_ID = new Map();
export const ITEM_BY_NAME = new Map();
for (const it of ITEM_DEFS) {
  ITEMS_BY_ID.set(it.id, it);
  ITEM_BY_NAME.set(it.name, it);
}

export function isItemId(id) {
  return id >= 2000;
}

export function getItemDef(id) {
  return ITEMS_BY_ID.get(id) || null;
}

export function getItemIdByName(name) {
  return ITEM_BY_NAME.get(name)?.id ?? 0;
}

export function getBlockCategory(name) {
  if (/wool|concrete|terracotta|stained_glass|carpet|dye|shulker/.test(name)) return 'colors';
  if (/log|plank|wood|leaves|sapling|cherry|bamboo|birch|spruce|acacia|mangrove|pale_oak/.test(name)) return 'wood';
  if (/stone|ore|cobble|deepslate|granite|diorite|andesite|tuff|coal|iron|gold|diamond|emerald|copper|amethyst|prismarine|quartz/.test(name)) return 'ores';
  return 'building';
}

export function getBlockDrops(blockName) {
  switch (blockName) {
    case 'air':
    case 'water':
    case 'lava':
    case 'bedrock':
    case 'glass':
      return [];
    case 'grass_block':
    case 'grass_snow':
      return [{ name: 'dirt', count: 1 }];
    case 'stone':
      return [{ name: 'cobblestone', count: 1 }];
    case 'gravel':
      return [{ name: Math.random() < 0.16 ? 'flint' : 'gravel', count: 1 }];
    case 'coal_ore':
      return [{ name: 'coal', count: 1 }];
    case 'iron_ore':
      return [{ name: 'raw_iron', count: 1 }];
    case 'gold_ore':
      return [{ name: 'raw_gold', count: 1 }];
    case 'diamond_ore':
      return [{ name: 'diamond', count: 1 }];
    case 'emerald_ore':
      return [{ name: 'emerald', count: 1 }];
    case 'oak_leaves':
    case 'birch_leaves':
      return [
        ...(Math.random() < 0.16 ? [{ name: 'apple', count: 1 }] : []),
        ...(Math.random() < 0.2 ? [{ name: 'stick', count: 1 }] : []),
      ];
    case 'short_grass':
    case 'tall_grass':
      return Math.random() < 0.28 ? [{ name: 'wheat_seeds', count: 1 }] : [];
    default:
      return [{ name: blockName, count: 1 }];
  }
}

export function getToolBreakSpeed(heldItemId, blockDef) {
  const tool = getItemDef(heldItemId);
  if (!tool || !tool.tool) return 1.0;
  const s = blockDef.sound || 'stone';
  if (tool.tool === 'pickaxe' && (s === 'stone' || blockDef.name.includes('ore') || blockDef.name.includes('brick') || blockDef.name === 'obsidian')) {
    return tool.speed;
  }
  if (tool.tool === 'axe' && s === 'wood') return tool.speed;
  if (tool.tool === 'shovel' && (s === 'grass' || s === 'sand' || s === 'snow')) return tool.speed;
  if (tool.tool === 'hoe' && (blockDef.name.includes('leaves') || blockDef.name.includes('hay') || blockDef.name.includes('moss'))) return tool.speed;
  return 1.1;
}

export function getAttackDamage(heldItemId) {
  const tool = getItemDef(heldItemId);
  return tool?.atk ?? 1;
}

// Procedural 16x16 crisp pixel-art icons
const itemIconCache = new Map();

function drawToolPixels(ctx, tool, color) {
  const handle = '#7a522c';
  const darkHandle = '#4e3116';
  const draw = (pts, col) => {
    ctx.fillStyle = col;
    for (const [x, y] of pts) ctx.fillRect(x, y, 1, 1);
  };

  if (tool === 'sword') {
    draw([[2, 13], [3, 12], [4, 11]], handle);
    draw([[1, 14], [2, 14], [1, 13]], darkHandle);
    draw([[3, 9], [4, 10], [5, 11], [6, 12], [4, 9], [5, 10]], '#5c3c22');
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = color;
      ctx.fillRect(5 + i, 10 - i, 2, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(6 + i, 9 - i, 1, 1);
    }
    return;
  }

  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 3 === 0 ? darkHandle : handle;
    ctx.fillRect(2 + i, 13 - i, 2, 2);
  }

  if (tool === 'pickaxe') {
    draw([[5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3], [12, 3], [11, 4], [12, 4], [13, 4], [12, 5], [13, 5], [13, 6], [13, 7], [13, 8], [13, 9], [12, 6], [12, 7], [12, 8]], color);
    draw([[5, 2], [6, 2], [7, 2], [13, 4], [13, 5], [13, 6]], 'rgba(255,255,255,0.42)');
  } else if (tool === 'axe') {
    draw([[7, 2], [8, 2], [9, 2], [10, 2], [11, 2], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3], [12, 3], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4], [12, 4], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [10, 6], [11, 6], [12, 6], [11, 7], [12, 7]], color);
    draw([[7, 2], [6, 3], [6, 4], [7, 5]], 'rgba(255,255,255,0.4)');
  } else if (tool === 'shovel') {
    draw([[10, 2], [11, 2], [12, 2], [13, 2], [9, 3], [10, 3], [11, 3], [12, 3], [13, 3], [14, 3], [9, 4], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4], [10, 5], [11, 5], [12, 5], [13, 5], [11, 6], [12, 6]], color);
    draw([[10, 2], [11, 2], [9, 3]], 'rgba(255,255,255,0.45)');
  } else if (tool === 'hoe') {
    draw([[6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2], [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3], [12, 3], [10, 4], [11, 4], [12, 4]], color);
    draw([[6, 2], [7, 2], [8, 2]], 'rgba(255,255,255,0.45)');
  }
}

function drawArmorPixels(ctx, slot, color) {
  ctx.fillStyle = color;
  if (slot === 0) {
    // Helmet
    ctx.fillRect(3, 4, 10, 4);
    ctx.fillRect(2, 6, 12, 5);
    ctx.clearRect(5, 8, 6, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(4, 5, 4, 1);
  } else if (slot === 1) {
    // Chestplate
    ctx.fillRect(2, 3, 4, 4);
    ctx.fillRect(10, 3, 4, 4);
    ctx.fillRect(3, 5, 10, 8);
    ctx.clearRect(6, 3, 4, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(4, 6, 3, 2);
  } else if (slot === 2) {
    // Leggings
    ctx.fillRect(3, 2, 10, 4);
    ctx.fillRect(3, 6, 4, 8);
    ctx.fillRect(9, 6, 4, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(4, 3, 4, 1);
  } else {
    // Boots
    ctx.fillRect(2, 8, 5, 5);
    ctx.fillRect(9, 8, 5, 5);
    ctx.fillRect(2, 11, 6, 2);
    ctx.fillRect(8, 11, 6, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.fillRect(3, 9, 2, 1);
    ctx.fillRect(10, 9, 2, 1);
  }
}

export function getItemThumbnail(id) {
  if (itemIconCache.has(id)) return itemIconCache.get(id);
  const def = getItemDef(id);
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (!def) return '';

  if (def.tool) {
    drawToolPixels(ctx, def.tool, def.color || '#ccc');
  } else if (def.kind === 'armor') {
    drawArmorPixels(ctx, def.slot, def.color || '#ccc');
  } else {
    switch (def.name) {
      case 'stick':
        for (let i = 0; i < 11; i++) {
          ctx.fillStyle = i % 2 ? '#7a522c' : '#9c6e3f';
          ctx.fillRect(3 + i, 12 - i, 2, 2);
        }
        break;
      case 'coal':
        ctx.fillStyle = '#1f1f22'; ctx.fillRect(4, 4, 8, 8); ctx.fillRect(3, 6, 10, 5);
        ctx.fillStyle = '#404048'; ctx.fillRect(5, 5, 3, 2);
        break;
      case 'raw_iron':
        ctx.fillStyle = '#b99374'; ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#e2be9e'; ctx.fillRect(5, 5, 4, 3);
        ctx.fillStyle = '#7b5d46'; ctx.fillRect(8, 8, 3, 3);
        break;
      case 'raw_gold':
        ctx.fillStyle = '#d9a120'; ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#ffe159'; ctx.fillRect(5, 5, 4, 3);
        break;
      case 'iron_ingot':
      case 'gold_ingot': {
        const base = def.name === 'gold_ingot' ? '#f2c12e' : '#d5dade';
        const hi = def.name === 'gold_ingot' ? '#fff3a1' : '#ffffff';
        const dark = def.name === 'gold_ingot' ? '#a6740d' : '#8a9199';
        ctx.fillStyle = dark; ctx.fillRect(2, 8, 12, 4);
        ctx.fillStyle = base; ctx.fillRect(3, 5, 10, 5);
        ctx.fillStyle = hi; ctx.fillRect(4, 6, 7, 2);
        break;
      }
      case 'diamond':
        ctx.fillStyle = '#1da5a8'; ctx.fillRect(5, 2, 6, 12); ctx.fillRect(3, 5, 10, 6);
        ctx.fillStyle = '#4ee6df'; ctx.fillRect(5, 3, 6, 9); ctx.fillRect(4, 6, 8, 4);
        ctx.fillStyle = '#d4fffd'; ctx.fillRect(5, 4, 3, 3);
        break;
      case 'emerald':
        ctx.fillStyle = '#128032'; ctx.fillRect(5, 2, 6, 12); ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#2de062'; ctx.fillRect(5, 3, 6, 10);
        ctx.fillStyle = '#bfffd1'; ctx.fillRect(6, 4, 2, 3);
        break;
      case 'apple':
      case 'golden_apple': {
        const isGold = def.name === 'golden_apple';
        ctx.fillStyle = '#5c3b1e'; ctx.fillRect(7, 2, 2, 3);
        ctx.fillStyle = '#4ea632'; ctx.fillRect(9, 2, 3, 2);
        ctx.fillStyle = isGold ? '#e8b923' : '#c42424'; ctx.fillRect(4, 4, 8, 9); ctx.fillRect(3, 6, 10, 5);
        ctx.fillStyle = isGold ? '#fff399' : '#ff6961'; ctx.fillRect(5, 6, 2, 3);
        break;
      }
      case 'bread':
        ctx.fillStyle = '#9e6220'; ctx.fillRect(2, 6, 12, 6);
        ctx.fillStyle = '#d49539'; ctx.fillRect(3, 5, 10, 5);
        ctx.fillStyle = '#f0c06c'; ctx.fillRect(4, 6, 3, 1); ctx.fillRect(9, 6, 3, 1);
        break;
      case 'wheat':
        ctx.fillStyle = '#c49b2d'; ctx.fillRect(4, 4, 2, 9); ctx.fillRect(7, 3, 2, 10); ctx.fillRect(10, 5, 2, 8);
        ctx.fillStyle = '#f0cc54'; ctx.fillRect(4, 4, 1, 5); ctx.fillRect(7, 3, 1, 6);
        break;
      case 'wheat_seeds':
        ctx.fillStyle = '#6da635'; ctx.fillRect(4, 6, 2, 2); ctx.fillRect(8, 5, 2, 2); ctx.fillRect(6, 9, 2, 2); ctx.fillRect(10, 9, 2, 2);
        break;
      case 'bucket':
      case 'water_bucket':
      case 'lava_bucket': {
        ctx.fillStyle = '#b4b9bd'; ctx.fillRect(3, 5, 10, 8); ctx.fillRect(4, 12, 8, 2);
        ctx.fillStyle = '#73787d'; ctx.fillRect(3, 5, 1, 8); ctx.fillRect(12, 5, 1, 8);
        ctx.fillStyle = def.name === 'water_bucket' ? '#3687e8' : def.name === 'lava_bucket' ? '#f26518' : '#3a3d40';
        ctx.fillRect(4, 5, 8, 3);
        break;
      }
      case 'flint_and_steel':
        ctx.fillStyle = '#404044'; ctx.fillRect(3, 7, 5, 6);
        ctx.fillStyle = '#d4d8dc'; ctx.fillRect(8, 3, 5, 4); ctx.fillRect(9, 7, 3, 2);
        ctx.fillStyle = '#ff9922'; ctx.fillRect(8, 5, 2, 2);
        break;
      case 'shears':
        ctx.fillStyle = '#c8cdd1'; ctx.fillRect(4, 4, 3, 6); ctx.fillRect(9, 4, 3, 6);
        ctx.fillStyle = '#80858a'; ctx.fillRect(6, 9, 4, 2);
        ctx.fillStyle = '#8a5530'; ctx.fillRect(3, 10, 3, 4); ctx.fillRect(10, 10, 3, 4);
        break;
      case 'bow':
        ctx.fillStyle = '#7a522c';
        ctx.fillRect(9, 2, 2, 2); ctx.fillRect(10, 4, 2, 8); ctx.fillRect(9, 12, 2, 2);
        ctx.fillRect(7, 3, 2, 1); ctx.fillRect(7, 12, 2, 1);
        ctx.fillStyle = '#dedede';
        ctx.fillRect(6, 3, 1, 10);
        break;
      case 'arrow':
        ctx.fillStyle = '#7a522c'; for (let i = 0; i < 9; i++) ctx.fillRect(3 + i, 12 - i, 1, 1);
        ctx.fillStyle = '#c8d0d6'; ctx.fillRect(11, 2, 3, 3);
        ctx.fillStyle = '#f2ede4'; ctx.fillRect(2, 11, 2, 3);
        break;
      case 'shield':
        ctx.fillStyle = '#7a522c'; ctx.fillRect(3, 2, 10, 11); ctx.fillRect(5, 13, 6, 2);
        ctx.fillStyle = '#b4bcc2'; ctx.fillRect(3, 2, 10, 2); ctx.fillRect(3, 2, 1, 11); ctx.fillRect(12, 2, 1, 11);
        break;
      case 'leather':
        ctx.fillStyle = '#9c5a2c'; ctx.fillRect(3, 4, 10, 8); ctx.fillRect(4, 3, 8, 10);
        ctx.fillStyle = '#ba7440'; ctx.fillRect(5, 5, 5, 4);
        break;
      case 'flint':
        ctx.fillStyle = '#333338'; ctx.fillRect(4, 5, 8, 8); ctx.fillRect(6, 3, 4, 3);
        ctx.fillStyle = '#5c5c64'; ctx.fillRect(5, 6, 3, 3);
        break;
      case 'feather':
        ctx.fillStyle = '#efefef'; ctx.fillRect(4, 4, 7, 7); ctx.fillRect(6, 2, 5, 4);
        ctx.fillStyle = '#c5c5c5'; ctx.fillRect(3, 11, 2, 3);
        break;
      case 'bone':
        ctx.fillStyle = '#e8e4d8'; ctx.fillRect(4, 6, 8, 4); ctx.fillRect(2, 4, 3, 3); ctx.fillRect(11, 4, 3, 3); ctx.fillRect(2, 9, 3, 3); ctx.fillRect(11, 9, 3, 3);
        break;
      case 'string':
        ctx.fillStyle = '#ecece8'; ctx.fillRect(3, 4, 2, 8); ctx.fillRect(5, 3, 6, 2); ctx.fillRect(9, 5, 2, 7); ctx.fillRect(5, 10, 4, 2);
        break;
      case 'gunpowder':
        ctx.fillStyle = '#555'; ctx.fillRect(5, 5, 6, 6); ctx.fillRect(4, 7, 8, 4);
        ctx.fillStyle = '#888'; ctx.fillRect(6, 6, 3, 2);
        break;
      case 'rotten_flesh':
        ctx.fillStyle = '#75352b'; ctx.fillRect(3, 5, 10, 6);
        ctx.fillStyle = '#527834'; ctx.fillRect(6, 6, 3, 3);
        break;
      default:
        ctx.fillStyle = '#d9b54c'; ctx.fillRect(4, 4, 8, 8);
        break;
    }
  }

  const url = c.toDataURL();
  itemIconCache.set(id, url);
  return url;
}
