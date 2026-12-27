// Tools, food, ores, and non-block items for Survival crafting, mining speeds, and combat
// IDs start at 2000 so they never collide with voxel block IDs (0..1999)

export const ITEM_DEFS = [
  // Materials
  { id: 2001, name: 'stick', label: 'Gậy gỗ', stack: 64, kind: 'mat' },
  { id: 2002, name: 'coal', label: 'Than', stack: 64, kind: 'mat', fuel: 80 },
  { id: 2003, name: 'raw_iron', label: 'Quặng sắt thô', stack: 64, kind: 'mat' },
  { id: 2004, name: 'iron_ingot', label: 'Thỏi sắt', stack: 64, kind: 'mat' },
  { id: 2005, name: 'raw_gold', label: 'Quặng vàng thô', stack: 64, kind: 'mat' },
  { id: 2006, name: 'gold_ingot', label: 'Thỏi vàng', stack: 64, kind: 'mat' },
  { id: 2007, name: 'diamond', label: 'Kim cương', stack: 64, kind: 'mat' },
  { id: 2008, name: 'emerald', label: 'Ngọc lục bảo', stack: 64, kind: 'mat' },
  { id: 2009, name: 'string', label: 'Sợi chỉ', stack: 64, kind: 'mat' },
  { id: 2010, name: 'gunpowder', label: 'Thuốc súng', stack: 64, kind: 'mat' },
  { id: 2011, name: 'rotten_flesh', label: 'Thịt thối', stack: 64, kind: 'food', food: 4, damage: 0 },
  { id: 2012, name: 'wheat', label: 'Lúa mì', stack: 64, kind: 'mat' },

  // Food
  { id: 2020, name: 'apple', label: 'Táo đỏ', stack: 64, kind: 'food', food: 4 },
  { id: 2021, name: 'bread', label: 'Bánh mì', stack: 64, kind: 'food', food: 5 },
  { id: 2022, name: 'raw_pork', label: 'Thịt heo sống', stack: 64, kind: 'food', food: 3 },
  { id: 2023, name: 'cooked_pork', label: 'Thịt heo chín', stack: 64, kind: 'food', food: 8 },
  { id: 2024, name: 'raw_beef', label: 'Thịt bò sống', stack: 64, kind: 'food', food: 3 },
  { id: 2025, name: 'cooked_beef', label: 'Bít tết chín', stack: 64, kind: 'food', food: 8 },
  { id: 2026, name: 'raw_chicken', label: 'Thịt gà sống', stack: 64, kind: 'food', food: 2 },
  { id: 2027, name: 'cooked_chicken', label: 'Thịt gà chín', stack: 64, kind: 'food', food: 6 },

  // Pickaxes (fast on stone/ore/brick)
  { id: 2101, name: 'wooden_pickaxe', label: 'Cuốc gỗ', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 2.2, atk: 2, color: '#a87d44' },
  { id: 2102, name: 'stone_pickaxe', label: 'Cuốc đá', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 4.0, atk: 3, color: '#8f9396' },
  { id: 2103, name: 'iron_pickaxe', label: 'Cuốc sắt', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 6.2, atk: 4, color: '#e2e6ea' },
  { id: 2104, name: 'diamond_pickaxe', label: 'Cuốc kim cương', stack: 1, kind: 'tool', tool: 'pickaxe', speed: 9.0, atk: 5, color: '#4ee6df' },

  // Axes (fast on wood/planks/logs)
  { id: 2111, name: 'wooden_axe', label: 'Rìu gỗ', stack: 1, kind: 'tool', tool: 'axe', speed: 2.2, atk: 5, color: '#a87d44' },
  { id: 2112, name: 'stone_axe', label: 'Rìu đá', stack: 1, kind: 'tool', tool: 'axe', speed: 4.0, atk: 7, color: '#8f9396' },
  { id: 2113, name: 'iron_axe', label: 'Rìu sắt', stack: 1, kind: 'tool', tool: 'axe', speed: 6.2, atk: 8, color: '#e2e6ea' },
  { id: 2114, name: 'diamond_axe', label: 'Rìu kim cương', stack: 1, kind: 'tool', tool: 'axe', speed: 8.5, atk: 9, color: '#4ee6df' },

  // Shovels (fast on dirt/grass/sand/gravel/snow)
  { id: 2121, name: 'wooden_shovel', label: 'Xẻng gỗ', stack: 1, kind: 'tool', tool: 'shovel', speed: 2.5, atk: 2, color: '#a87d44' },
  { id: 2122, name: 'stone_shovel', label: 'Xẻng đá', stack: 1, kind: 'tool', tool: 'shovel', speed: 4.5, atk: 3, color: '#8f9396' },
  { id: 2123, name: 'iron_shovel', label: 'Xẻng sắt', stack: 1, kind: 'tool', tool: 'shovel', speed: 6.8, atk: 4, color: '#e2e6ea' },

  // Swords (strong combat damage)
  { id: 2131, name: 'wooden_sword', label: 'Kiếm gỗ', stack: 1, kind: 'tool', tool: 'sword', speed: 1.4, atk: 4, color: '#a87d44' },
  { id: 2132, name: 'stone_sword', label: 'Kiếm đá', stack: 1, kind: 'tool', tool: 'sword', speed: 1.5, atk: 5, color: '#8f9396' },
  { id: 2133, name: 'iron_sword', label: 'Kiếm sắt', stack: 1, kind: 'tool', tool: 'sword', speed: 1.6, atk: 6, color: '#e2e6ea' },
  { id: 2134, name: 'diamond_sword', label: 'Kiếm kim cương', stack: 1, kind: 'tool', tool: 'sword', speed: 1.8, atk: 8, color: '#4ee6df' },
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

// Survival block drop table: block name -> [{ name, count, chance }]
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
        ...(Math.random() < 0.14 ? [{ name: 'apple', count: 1 }] : []),
        ...(Math.random() < 0.18 ? [{ name: 'stick', count: 1 }] : []),
      ];
    case 'short_grass':
    case 'tall_grass':
      return Math.random() < 0.2 ? [{ name: 'wheat', count: 1 }] : [];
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
  return 1.1;
}

export function getAttackDamage(heldItemId) {
  const tool = getItemDef(heldItemId);
  return tool?.atk ?? 1;
}

// Procedural 16x16 crisp pixel-art icons for non-block items (tools, ores, ingots, food)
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

  // Shared diagonal handle
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 3 === 0 ? darkHandle : handle;
    ctx.fillRect(2 + i, 13 - i, 2, 2);
  }

  if (tool === 'pickaxe') {
    const head = [
      [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 2],
      [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3], [12, 3],
      [11, 4], [12, 4], [13, 4], [12, 5], [13, 5], [13, 6], [13, 7], [13, 8], [13, 9],
      [12, 6], [12, 7], [12, 8], [11, 3],
    ];
    draw(head, color);
    draw([[5, 2], [6, 2], [7, 2], [13, 4], [13, 5], [13, 6]], 'rgba(255,255,255,0.42)');
  } else if (tool === 'axe') {
    const head = [
      [7, 2], [8, 2], [9, 2], [10, 2], [11, 2],
      [6, 3], [7, 3], [8, 3], [9, 3], [10, 3], [11, 3], [12, 3],
      [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [11, 4], [12, 4],
      [7, 5], [8, 5], [9, 5], [10, 5], [11, 5],
      [10, 6], [11, 6], [12, 6],
      [11, 7], [12, 7],
    ];
    draw(head, color);
    draw([[7, 2], [6, 3], [6, 4], [7, 5]], 'rgba(255,255,255,0.4)');
  } else if (tool === 'shovel') {
    const head = [
      [10, 2], [11, 2], [12, 2], [13, 2],
      [9, 3], [10, 3], [11, 3], [12, 3], [13, 3], [14, 3],
      [9, 4], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4],
      [10, 5], [11, 5], [12, 5], [13, 5],
      [11, 6], [12, 6],
    ];
    draw(head, color);
    draw([[10, 2], [11, 2], [9, 3]], 'rgba(255,255,255,0.45)');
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
  } else {
    switch (def.name) {
      case 'stick':
        for (let i = 0; i < 11; i++) {
          ctx.fillStyle = i % 2 ? '#7a522c' : '#9c6e3f';
          ctx.fillRect(3 + i, 12 - i, 2, 2);
        }
        break;
      case 'coal':
        ctx.fillStyle = '#1f1f22';
        ctx.fillRect(4, 4, 8, 8);
        ctx.fillRect(3, 6, 10, 5);
        ctx.fillStyle = '#404048';
        ctx.fillRect(5, 5, 3, 2);
        break;
      case 'raw_iron':
        ctx.fillStyle = '#b99374';
        ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#e2be9e';
        ctx.fillRect(5, 5, 4, 3);
        ctx.fillStyle = '#7b5d46';
        ctx.fillRect(8, 8, 3, 3);
        break;
      case 'raw_gold':
        ctx.fillStyle = '#d9a120';
        ctx.fillRect(4, 4, 8, 8);
        ctx.fillStyle = '#ffe159';
        ctx.fillRect(5, 5, 4, 3);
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
        ctx.fillStyle = '#5c3b1e'; ctx.fillRect(7, 2, 2, 3);
        ctx.fillStyle = '#4ea632'; ctx.fillRect(9, 2, 3, 2);
        ctx.fillStyle = '#c42424'; ctx.fillRect(4, 4, 8, 9); ctx.fillRect(3, 6, 10, 5);
        ctx.fillStyle = '#ff6961'; ctx.fillRect(5, 6, 2, 3);
        break;
      case 'bread':
        ctx.fillStyle = '#9e6220'; ctx.fillRect(2, 6, 12, 6);
        ctx.fillStyle = '#d49539'; ctx.fillRect(3, 5, 10, 5);
        ctx.fillStyle = '#f0c06c'; ctx.fillRect(4, 6, 3, 1); ctx.fillRect(9, 6, 3, 1);
        break;
      case 'raw_pork':
      case 'cooked_pork':
      case 'raw_beef':
      case 'cooked_beef':
      case 'raw_chicken':
      case 'cooked_chicken': {
        const isCooked = def.name.startsWith('cooked');
        const col = def.name.includes('pork')
          ? (isCooked ? '#d98f66' : '#f29ea6')
          : def.name.includes('chicken')
            ? (isCooked ? '#c97b36' : '#f0c9ba')
            : (isCooked ? '#753f24' : '#bf3636');
        const edge = isCooked ? '#522814' : '#fff0f0';
        ctx.fillStyle = edge; ctx.fillRect(3, 5, 10, 7);
        ctx.fillStyle = col; ctx.fillRect(4, 6, 8, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(5, 7, 3, 1);
        break;
      }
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
