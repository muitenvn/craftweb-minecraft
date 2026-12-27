// Shared voxel block registry powered by open-source minecraft-data (26.1 — 1,168 blocks)
import { MC_CATALOG, MC_CATALOG_VERSION } from './mc-catalog.js';

export { MC_CATALOG_VERSION };

// Core IDs 0..56 preserved for deterministic Singleplayer terrain & default hotbar
export const BLOCK_DEFS = [
  { id: 0, name: 'air', label: 'Không khí', solid: false, opaque: false, transparent: true, placeable: false, hardness: 0 },
  { id: 1, name: 'grass_block', label: 'Khối cỏ', solid: true, opaque: true, textures: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, hardness: 0.6, sound: 'grass', placeable: true },
  { id: 2, name: 'dirt', label: 'Đất', solid: true, opaque: true, textures: { all: 'dirt' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 3, name: 'stone', label: 'Đá', solid: true, opaque: true, textures: { all: 'stone' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 4, name: 'cobblestone', label: 'Đá cuội', solid: true, opaque: true, textures: { all: 'cobblestone' }, hardness: 2.0, sound: 'stone', placeable: true },
  { id: 5, name: 'bedrock', label: 'Đá nền', solid: true, opaque: true, textures: { all: 'bedrock' }, hardness: -1, sound: 'stone', placeable: true },
  { id: 6, name: 'sand', label: 'Cát', solid: true, opaque: true, textures: { all: 'sand' }, hardness: 0.5, sound: 'sand', placeable: true },
  { id: 7, name: 'gravel', label: 'Sỏi', solid: true, opaque: true, textures: { all: 'gravel' }, hardness: 0.6, sound: 'sand', placeable: true },
  { id: 8, name: 'oak_log', label: 'Gỗ sồi', solid: true, opaque: true, textures: { top: 'oak_log_top', side: 'oak_log', bottom: 'oak_log_top' }, hardness: 2.0, sound: 'wood', placeable: true },
  { id: 9, name: 'oak_planks', label: 'Ván gỗ sồi', solid: true, opaque: true, textures: { all: 'oak_planks' }, hardness: 2.0, sound: 'wood', placeable: true },
  { id: 10, name: 'oak_leaves', label: 'Lá sồi', solid: true, opaque: false, transparent: true, cutout: true, textures: { all: 'oak_leaves' }, hardness: 0.2, sound: 'grass', placeable: true },
  { id: 11, name: 'birch_log', label: 'Gỗ bạch dương', solid: true, opaque: true, textures: { top: 'birch_log_top', side: 'birch_log', bottom: 'birch_log_top' }, hardness: 2.0, sound: 'wood', placeable: true },
  { id: 12, name: 'birch_planks', label: 'Ván bạch dương', solid: true, opaque: true, textures: { all: 'birch_planks' }, hardness: 2.0, sound: 'wood', placeable: true },
  { id: 13, name: 'birch_leaves', label: 'Lá bạch dương', solid: true, opaque: false, transparent: true, cutout: true, textures: { all: 'birch_leaves' }, hardness: 0.2, sound: 'grass', placeable: true },
  { id: 14, name: 'spruce_log', label: 'Gỗ vân sam', solid: true, opaque: true, textures: { top: 'spruce_log_top', side: 'spruce_log', bottom: 'spruce_log_top' }, hardness: 2.0, sound: 'wood', placeable: true },
  { id: 15, name: 'spruce_planks', label: 'Ván vân sam', solid: true, opaque: true, textures: { all: 'spruce_planks' }, hardness: 2.0, sound: 'wood', placeable: true },
  { id: 16, name: 'water', label: 'Nước', solid: false, opaque: false, transparent: true, liquid: true, textures: { all: 'water' }, hardness: 100, sound: 'water', placeable: false },
  { id: 17, name: 'lava', label: 'Dung nham', solid: false, opaque: false, transparent: true, liquid: true, textures: { all: 'lava' }, hardness: 100, sound: 'water', light: 15, placeable: false },
  { id: 18, name: 'glass', label: 'Kính', solid: true, opaque: false, transparent: true, cutout: true, textures: { all: 'glass' }, hardness: 0.3, sound: 'glass', placeable: true },
  { id: 19, name: 'coal_ore', label: 'Quặng than', solid: true, opaque: true, textures: { all: 'coal_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 20, name: 'iron_ore', label: 'Quặng sắt', solid: true, opaque: true, textures: { all: 'iron_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 21, name: 'gold_ore', label: 'Quặng vàng', solid: true, opaque: true, textures: { all: 'gold_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 22, name: 'diamond_ore', label: 'Quặng kim cương', solid: true, opaque: true, textures: { all: 'diamond_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 23, name: 'emerald_ore', label: 'Quặng ngọc lục bảo', solid: true, opaque: true, textures: { all: 'emerald_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 24, name: 'bricks', label: 'Gạch đỏ', solid: true, opaque: true, textures: { all: 'bricks' }, hardness: 2.0, sound: 'stone', placeable: true },
  { id: 25, name: 'stone_bricks', label: 'Gạch đá', solid: true, opaque: true, textures: { all: 'stone_bricks' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 26, name: 'crafting_table', label: 'Bàn chế tạo', solid: true, opaque: true, textures: { top: 'crafting_top', side: 'crafting_side', bottom: 'oak_planks' }, hardness: 2.5, sound: 'wood', placeable: true },
  { id: 27, name: 'furnace', label: 'Lò nung', solid: true, opaque: true, textures: { top: 'furnace_top', side: 'furnace_side', bottom: 'furnace_top', front: 'furnace_front' }, hardness: 3.5, sound: 'stone', placeable: true },
  { id: 28, name: 'bookshelf', label: 'Kệ sách', solid: true, opaque: true, textures: { top: 'oak_planks', side: 'bookshelf', bottom: 'oak_planks' }, hardness: 1.5, sound: 'wood', placeable: true },
  { id: 29, name: 'tnt', label: 'TNT', solid: true, opaque: true, textures: { top: 'tnt_top', side: 'tnt_side', bottom: 'tnt_bottom' }, hardness: 0.0, sound: 'grass', placeable: true },
  { id: 30, name: 'obsidian', label: 'Hắc diện thạch', solid: true, opaque: true, textures: { all: 'obsidian' }, hardness: 50.0, sound: 'stone', placeable: true },
  { id: 31, name: 'glowstone', label: 'Đá phát sáng', solid: true, opaque: true, textures: { all: 'glowstone' }, hardness: 0.3, sound: 'glass', light: 15, placeable: true },
  { id: 32, name: 'netherrack', label: 'Đá địa ngục', solid: true, opaque: true, textures: { all: 'netherrack' }, hardness: 0.4, sound: 'stone', placeable: true },
  { id: 33, name: 'snow_block', label: 'Khối tuyết', solid: true, opaque: true, textures: { all: 'snow' }, hardness: 0.2, sound: 'snow', placeable: true },
  { id: 34, name: 'ice', label: 'Băng', solid: true, opaque: false, transparent: true, textures: { all: 'ice' }, hardness: 0.5, sound: 'glass', placeable: true },
  { id: 35, name: 'clay', label: 'Đất sét', solid: true, opaque: true, textures: { all: 'clay' }, hardness: 0.6, sound: 'grass', placeable: true },
  { id: 36, name: 'sandstone', label: 'Đá cát', solid: true, opaque: true, textures: { top: 'sandstone_top', side: 'sandstone_side', bottom: 'sandstone_top' }, hardness: 0.8, sound: 'stone', placeable: true },
  { id: 37, name: 'cactus', label: 'Xương rồng', solid: true, opaque: false, cutout: true, textures: { top: 'cactus_top', side: 'cactus_side', bottom: 'cactus_top' }, hardness: 0.4, sound: 'grass', placeable: true },
  { id: 38, name: 'deepslate', label: 'Đá phiến sâu', solid: true, opaque: true, textures: { all: 'deepslate' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 39, name: 'andesite', label: 'Đá Andesite', solid: true, opaque: true, textures: { all: 'andesite' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 40, name: 'granite', label: 'Đá Granite', solid: true, opaque: true, textures: { all: 'granite' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 41, name: 'diorite', label: 'Đá Diorite', solid: true, opaque: true, textures: { all: 'diorite' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 42, name: 'gold_block', label: 'Khối vàng', solid: true, opaque: true, textures: { all: 'gold_block' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 43, name: 'iron_block', label: 'Khối sắt', solid: true, opaque: true, textures: { all: 'iron_block' }, hardness: 5.0, sound: 'stone', placeable: true },
  { id: 44, name: 'diamond_block', label: 'Khối kim cương', solid: true, opaque: true, textures: { all: 'diamond_block' }, hardness: 5.0, sound: 'stone', placeable: true },
  { id: 45, name: 'white_wool', label: 'Len trắng', solid: true, opaque: true, textures: { all: 'wool_white' }, hardness: 0.8, sound: 'grass', placeable: true },
  { id: 46, name: 'red_wool', label: 'Len đỏ', solid: true, opaque: true, textures: { all: 'wool_red' }, hardness: 0.8, sound: 'grass', placeable: true },
  { id: 47, name: 'blue_wool', label: 'Len xanh dương', solid: true, opaque: true, textures: { all: 'wool_blue' }, hardness: 0.8, sound: 'grass', placeable: true },
  { id: 48, name: 'green_wool', label: 'Len xanh lá', solid: true, opaque: true, textures: { all: 'wool_green' }, hardness: 0.8, sound: 'grass', placeable: true },
  { id: 49, name: 'yellow_wool', label: 'Len vàng', solid: true, opaque: true, textures: { all: 'wool_yellow' }, hardness: 0.8, sound: 'grass', placeable: true },
  { id: 50, name: 'chest', label: 'Rương', solid: true, opaque: true, textures: { top: 'chest_top', side: 'chest_side', bottom: 'chest_top', front: 'chest_front' }, hardness: 2.5, sound: 'wood', placeable: true },
  { id: 51, name: 'grass_snow', label: 'Cỏ phủ tuyết', solid: true, opaque: true, textures: { top: 'snow', side: 'grass_snow_side', bottom: 'dirt' }, hardness: 0.6, sound: 'snow', placeable: true },
  { id: 52, name: 'poppy', label: 'Hoa anh túc', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'poppy' }, hardness: 0.0, sound: 'grass', placeable: true },
  { id: 53, name: 'dandelion', label: 'Hoa bồ công anh', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'dandelion' }, hardness: 0.0, sound: 'grass', placeable: true },
  { id: 54, name: 'short_grass', label: 'Cỏ cao', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'tall_grass' }, hardness: 0.0, sound: 'grass', placeable: true },
  { id: 55, name: 'torch', label: 'Đuốc', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'torch' }, hardness: 0.0, sound: 'wood', light: 14, placeable: true },
  { id: 56, name: 'mossy_cobblestone', label: 'Đá cuội rêu', solid: true, opaque: true, textures: { all: 'mossy_cobblestone' }, hardness: 2.0, sound: 'stone', placeable: true },
];

export const BLOCK_BY_NAME = new Map();
export const BLOCKS_BY_ID = [];

function registerDef(def) {
  BLOCKS_BY_ID[def.id] = def;
  BLOCK_BY_NAME.set(def.name, def);
}

for (const def of BLOCK_DEFS) registerDef(def);

// Legacy aliases
BLOCK_BY_NAME.set('wool_white', BLOCK_BY_NAME.get('white_wool'));
BLOCK_BY_NAME.set('wool_red', BLOCK_BY_NAME.get('red_wool'));
BLOCK_BY_NAME.set('wool_blue', BLOCK_BY_NAME.get('blue_wool'));
BLOCK_BY_NAME.set('wool_green', BLOCK_BY_NAME.get('green_wool'));
BLOCK_BY_NAME.set('wool_yellow', BLOCK_BY_NAME.get('yellow_wool'));
BLOCK_BY_NAME.set('tall_grass', BLOCK_BY_NAME.get('short_grass'));
BLOCK_BY_NAME.set('grass', BLOCK_BY_NAME.get('short_grass'));
BLOCK_BY_NAME.set('cave_air', BLOCK_DEFS[0]);
BLOCK_BY_NAME.set('void_air', BLOCK_DEFS[0]);

// Register ALL remaining 1,100+ blocks from open-source minecraft-data 26.1!
let nextId = BLOCK_DEFS.length;
for (const row of MC_CATALOG) {
  const [name, displayName, hardness, solid, opaque, transparent, cutout, liquid, cross, light, sound, sideTile, topTile, bottomTile, frontTile, tint] = row;
  if (BLOCK_BY_NAME.has(name)) {
    // Backfill displayName / light if missing on core def
    const existing = BLOCK_BY_NAME.get(name);
    if (existing.id !== 0 && !existing.light && light) existing.light = light;
    continue;
  }
  const def = {
    id: nextId++,
    name,
    label: displayName,
    solid: Boolean(solid),
    opaque: Boolean(opaque),
    transparent: Boolean(transparent),
    cutout: Boolean(cutout),
    liquid: Boolean(liquid),
    cross: Boolean(cross),
    light: light || 0,
    hardness: Number.isFinite(hardness) ? hardness : 1.0,
    sound: sound || 'stone',
    textures: sideTile === topTile && sideTile === bottomTile && sideTile === frontTile
      ? { all: sideTile }
      : { side: sideTile, top: topTile, bottom: bottomTile, front: frontTile },
    tint: tint || 0,
    placeable: !liquid && name !== 'moving_piston' && name !== 'piston_head' && !name.includes('portal') && !name.includes('command_block') && !name.includes('barrier') && !name.includes('structure_void') && !name.includes('light'),
  };
  BLOCK_DEFS.push(def);
  registerDef(def);
}

export const TOTAL_REGISTERED_BLOCKS = BLOCK_DEFS.length;
export const PLACEABLE_BLOCKS = BLOCK_DEFS.filter((b) => b.placeable);

export const DEFAULT_HOTBAR = [1, 2, 3, 4, 9, 8, 18, 24, 31];

export function resolveMcBlockId(mcName) {
  if (!mcName) return 0;
  const n = String(mcName).toLowerCase().replace(/^minecraft:/, '');
  if (n === 'air' || n === 'cave_air' || n === 'void_air') return 0;
  const exact = BLOCK_BY_NAME.get(n);
  if (exact) return exact.id;
  // Soft fallback for older/newer block names not exact in 26.1
  if (n.includes('grass_block')) return 1;
  if (n.includes('dirt')) return 2;
  if (n.includes('water')) return 16;
  if (n.includes('lava')) return 17;
  if (n.includes('leaves')) return 10;
  if (n.includes('log')) return 8;
  if (n.includes('plank')) return 9;
  if (n.includes('glass')) return 18;
  return 3; // stone fallback
}

export function getBlockDef(id) {
  return BLOCKS_BY_ID[id] || BLOCK_DEFS[0];
}
