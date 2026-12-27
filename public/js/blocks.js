// Shared voxel block registry and Minecraft Java name mapper

export const BLOCK_DEFS = [
  { id: 0, name: 'air', label: 'Không khí', solid: false, opaque: false, transparent: true, placeable: false },
  { id: 1, name: 'grass_block', label: 'Khối cỏ', solid: true, opaque: true, textures: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' }, hardness: 0.6, sound: 'grass', placeable: true },
  { id: 2, name: 'dirt', label: 'Đất', solid: true, opaque: true, textures: { all: 'dirt' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 3, name: 'stone', label: 'Đá', solid: true, opaque: true, textures: { all: 'stone' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 4, name: 'cobblestone', label: 'Đá cuội', solid: true, opaque: true, textures: { all: 'cobblestone' }, hardness: 1.8, sound: 'stone', placeable: true },
  { id: 5, name: 'bedrock', label: 'Đá nền', solid: true, opaque: true, textures: { all: 'bedrock' }, hardness: 999, sound: 'stone', placeable: true },
  { id: 6, name: 'sand', label: 'Cát', solid: true, opaque: true, textures: { all: 'sand' }, hardness: 0.5, sound: 'sand', placeable: true },
  { id: 7, name: 'gravel', label: 'Sỏi', solid: true, opaque: true, textures: { all: 'gravel' }, hardness: 0.6, sound: 'sand', placeable: true },
  { id: 8, name: 'oak_log', label: 'Gỗ sồi', solid: true, opaque: true, textures: { top: 'oak_log_top', side: 'oak_log', bottom: 'oak_log_top' }, hardness: 1.2, sound: 'wood', placeable: true },
  { id: 9, name: 'oak_planks', label: 'Ván gỗ sồi', solid: true, opaque: true, textures: { all: 'oak_planks' }, hardness: 1.0, sound: 'wood', placeable: true },
  { id: 10, name: 'oak_leaves', label: 'Lá sồi', solid: true, opaque: false, transparent: true, cutout: true, textures: { all: 'oak_leaves' }, hardness: 0.25, sound: 'grass', placeable: true },
  { id: 11, name: 'birch_log', label: 'Gỗ bạch dương', solid: true, opaque: true, textures: { top: 'birch_log_top', side: 'birch_log', bottom: 'birch_log_top' }, hardness: 1.2, sound: 'wood', placeable: true },
  { id: 12, name: 'birch_planks', label: 'Ván bạch dương', solid: true, opaque: true, textures: { all: 'birch_planks' }, hardness: 1.0, sound: 'wood', placeable: true },
  { id: 13, name: 'birch_leaves', label: 'Lá bạch dương', solid: true, opaque: false, transparent: true, cutout: true, textures: { all: 'birch_leaves' }, hardness: 0.25, sound: 'grass', placeable: true },
  { id: 14, name: 'spruce_log', label: 'Gỗ vân sam', solid: true, opaque: true, textures: { top: 'spruce_log_top', side: 'spruce_log', bottom: 'spruce_log_top' }, hardness: 1.2, sound: 'wood', placeable: true },
  { id: 15, name: 'spruce_planks', label: 'Ván vân sam', solid: true, opaque: true, textures: { all: 'spruce_planks' }, hardness: 1.0, sound: 'wood', placeable: true },
  { id: 16, name: 'water', label: 'Nước', solid: false, opaque: false, transparent: true, liquid: true, textures: { all: 'water' }, hardness: 999, sound: 'water', placeable: false },
  { id: 17, name: 'lava', label: 'Dung nham', solid: false, opaque: false, transparent: true, liquid: true, textures: { all: 'lava' }, hardness: 999, sound: 'water', placeable: false },
  { id: 18, name: 'glass', label: 'Kính', solid: true, opaque: false, transparent: true, cutout: true, textures: { all: 'glass' }, hardness: 0.35, sound: 'glass', placeable: true },
  { id: 19, name: 'coal_ore', label: 'Quặng than', solid: true, opaque: true, textures: { all: 'coal_ore' }, hardness: 2.0, sound: 'stone', placeable: true },
  { id: 20, name: 'iron_ore', label: 'Quặng sắt', solid: true, opaque: true, textures: { all: 'iron_ore' }, hardness: 2.2, sound: 'stone', placeable: true },
  { id: 21, name: 'gold_ore', label: 'Quặng vàng', solid: true, opaque: true, textures: { all: 'gold_ore' }, hardness: 2.5, sound: 'stone', placeable: true },
  { id: 22, name: 'diamond_ore', label: 'Quặng kim cương', solid: true, opaque: true, textures: { all: 'diamond_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 23, name: 'emerald_ore', label: 'Quặng ngọc lục bảo', solid: true, opaque: true, textures: { all: 'emerald_ore' }, hardness: 3.0, sound: 'stone', placeable: true },
  { id: 24, name: 'bricks', label: 'Gạch đỏ', solid: true, opaque: true, textures: { all: 'bricks' }, hardness: 1.8, sound: 'stone', placeable: true },
  { id: 25, name: 'stone_bricks', label: 'Gạch đá', solid: true, opaque: true, textures: { all: 'stone_bricks' }, hardness: 1.6, sound: 'stone', placeable: true },
  { id: 26, name: 'crafting_table', label: 'Bàn chế tạo', solid: true, opaque: true, textures: { top: 'crafting_top', side: 'crafting_side', bottom: 'oak_planks' }, hardness: 1.2, sound: 'wood', placeable: true },
  { id: 27, name: 'furnace', label: 'Lò nung', solid: true, opaque: true, textures: { top: 'furnace_top', side: 'furnace_side', bottom: 'furnace_top', front: 'furnace_front' }, hardness: 1.8, sound: 'stone', placeable: true },
  { id: 28, name: 'bookshelf', label: 'Kệ sách', solid: true, opaque: true, textures: { top: 'oak_planks', side: 'bookshelf', bottom: 'oak_planks' }, hardness: 1.0, sound: 'wood', placeable: true },
  { id: 29, name: 'tnt', label: 'TNT', solid: true, opaque: true, textures: { top: 'tnt_top', side: 'tnt_side', bottom: 'tnt_bottom' }, hardness: 0.3, sound: 'grass', placeable: true },
  { id: 30, name: 'obsidian', label: 'Hắc diện thạch', solid: true, opaque: true, textures: { all: 'obsidian' }, hardness: 6.0, sound: 'stone', placeable: true },
  { id: 31, name: 'glowstone', label: 'Đá phát sáng', solid: true, opaque: true, textures: { all: 'glowstone' }, hardness: 0.4, sound: 'glass', placeable: true },
  { id: 32, name: 'netherrack', label: 'Đá địa ngục', solid: true, opaque: true, textures: { all: 'netherrack' }, hardness: 0.6, sound: 'stone', placeable: true },
  { id: 33, name: 'snow_block', label: 'Khối tuyết', solid: true, opaque: true, textures: { all: 'snow' }, hardness: 0.3, sound: 'snow', placeable: true },
  { id: 34, name: 'ice', label: 'Băng', solid: true, opaque: false, transparent: true, textures: { all: 'ice' }, hardness: 0.5, sound: 'glass', placeable: true },
  { id: 35, name: 'clay', label: 'Đất sét', solid: true, opaque: true, textures: { all: 'clay' }, hardness: 0.6, sound: 'grass', placeable: true },
  { id: 36, name: 'sandstone', label: 'Đá cát', solid: true, opaque: true, textures: { top: 'sandstone_top', side: 'sandstone_side', bottom: 'sandstone_top' }, hardness: 1.2, sound: 'stone', placeable: true },
  { id: 37, name: 'cactus', label: 'Xương rồng', solid: true, opaque: false, cutout: true, textures: { top: 'cactus_top', side: 'cactus_side', bottom: 'cactus_top' }, hardness: 0.4, sound: 'grass', placeable: true },
  { id: 38, name: 'deepslate', label: 'Đá phiến sâu', solid: true, opaque: true, textures: { all: 'deepslate' }, hardness: 2.2, sound: 'stone', placeable: true },
  { id: 39, name: 'andesite', label: 'Đá Andesite', solid: true, opaque: true, textures: { all: 'andesite' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 40, name: 'granite', label: 'Đá Granite', solid: true, opaque: true, textures: { all: 'granite' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 41, name: 'diorite', label: 'Đá Diorite', solid: true, opaque: true, textures: { all: 'diorite' }, hardness: 1.5, sound: 'stone', placeable: true },
  { id: 42, name: 'gold_block', label: 'Khối vàng', solid: true, opaque: true, textures: { all: 'gold_block' }, hardness: 2.2, sound: 'stone', placeable: true },
  { id: 43, name: 'iron_block', label: 'Khối sắt', solid: true, opaque: true, textures: { all: 'iron_block' }, hardness: 2.4, sound: 'stone', placeable: true },
  { id: 44, name: 'diamond_block', label: 'Khối kim cương', solid: true, opaque: true, textures: { all: 'diamond_block' }, hardness: 2.8, sound: 'stone', placeable: true },
  { id: 45, name: 'wool_white', label: 'Len trắng', solid: true, opaque: true, textures: { all: 'wool_white' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 46, name: 'wool_red', label: 'Len đỏ', solid: true, opaque: true, textures: { all: 'wool_red' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 47, name: 'wool_blue', label: 'Len xanh dương', solid: true, opaque: true, textures: { all: 'wool_blue' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 48, name: 'wool_green', label: 'Len xanh lá', solid: true, opaque: true, textures: { all: 'wool_green' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 49, name: 'wool_yellow', label: 'Len vàng', solid: true, opaque: true, textures: { all: 'wool_yellow' }, hardness: 0.5, sound: 'grass', placeable: true },
  { id: 50, name: 'chest', label: 'Rương', solid: true, opaque: true, textures: { top: 'chest_top', side: 'chest_side', bottom: 'chest_top', front: 'chest_front' }, hardness: 1.2, sound: 'wood', placeable: true },
  { id: 51, name: 'grass_snow', label: 'Cỏ phủ tuyết', solid: true, opaque: true, textures: { top: 'snow', side: 'grass_snow_side', bottom: 'dirt' }, hardness: 0.6, sound: 'snow', placeable: true },
  { id: 52, name: 'poppy', label: 'Hoa anh túc', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'poppy' }, hardness: 0.05, sound: 'grass', placeable: true },
  { id: 53, name: 'dandelion', label: 'Hoa bồ công anh', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'dandelion' }, hardness: 0.05, sound: 'grass', placeable: true },
  { id: 54, name: 'tall_grass', label: 'Cỏ cao', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'tall_grass' }, hardness: 0.05, sound: 'grass', placeable: true },
  { id: 55, name: 'torch', label: 'Đuốc', solid: false, opaque: false, transparent: true, cross: true, cutout: true, textures: { all: 'torch' }, hardness: 0.05, sound: 'wood', placeable: true },
  { id: 56, name: 'mossy_cobblestone', label: 'Đá cuội rêu', solid: true, opaque: true, textures: { all: 'mossy_cobblestone' }, hardness: 1.8, sound: 'stone', placeable: true },
];

export const BLOCKS_BY_ID = new Array(256).fill(BLOCK_DEFS[0]);
export const BLOCK_BY_NAME = new Map();
for (const def of BLOCK_DEFS) {
  BLOCKS_BY_ID[def.id] = def;
  BLOCK_BY_NAME.set(def.name, def);
}

export const PLACEABLE_BLOCKS = BLOCK_DEFS.filter((b) => b.placeable);

export const DEFAULT_HOTBAR = [1, 2, 3, 4, 9, 8, 18, 24, 31];

// Maps real Minecraft Java block names (1.8–1.21+) to our closest local voxel block ID
export function resolveMcBlockId(mcName) {
  if (!mcName) return 0;
  const n = String(mcName).toLowerCase().replace(/^minecraft:/, '');
  if (n === 'air' || n === 'cave_air' || n === 'void_air') return 0;

  const exact = BLOCK_BY_NAME.get(n);
  if (exact) return exact.id;

  // Common aliases across versions
  if (n === 'grass') return 54;
  if (n === 'short_grass' || n === 'fern' || n === 'large_fern' || n === 'seagrass' || n === 'tall_seagrass' || n === 'dead_bush') return 54;
  if (n === 'podzol' || n === 'mycelium' || n === 'coarse_dirt' || n === 'rooted_dirt' || n === 'farmland' || n === 'dirt_path' || n === 'grass_path' || n === 'mud') return 2;
  if (n.includes('grass_block')) return 1;
  if (n.includes('snow')) return 33;
  if (n.includes('ice')) return 34;
  if (n.includes('water') || n.includes('kelp')) return 16;
  if (n.includes('lava') || n.includes('magma')) return 17;
  if (n.includes('bedrock')) return 5;
  if (n.includes('sandstone')) return 36;
  if (n.includes('sand')) return 6;
  if (n.includes('gravel')) return 7;
  if (n.includes('clay') || n.includes('terracotta')) return 35;
  if (n.includes('obsidian') || n.includes('crying_obsidian')) return 30;
  if (n.includes('glowstone') || n.includes('sea_lantern') || n.includes('shroomlight') || n.includes('lantern')) return 31;
  if (n.includes('nether') || n.includes('crimson_nylium')) return 32;
  if (n.includes('diamond_ore')) return 22;
  if (n.includes('emerald_ore')) return 23;
  if (n.includes('gold_ore')) return 21;
  if (n.includes('iron_ore') || n.includes('copper_ore') || n.includes('lapis_ore')) return 20;
  if (n.includes('coal_ore') || n.includes('redstone_ore')) return 19;
  if (n.includes('diamond_block')) return 44;
  if (n.includes('gold_block')) return 42;
  if (n.includes('iron_block') || n.includes('quartz')) return 43;
  if (n.includes('deepslate') || n.includes('basalt') || n.includes('blackstone') || n.includes('tuff')) return 38;
  if (n.includes('andesite')) return 39;
  if (n.includes('granite')) return 40;
  if (n.includes('diorite')) return 41;
  if (n.includes('mossy')) return 56;
  if (n.includes('stone_brick') || n.includes('brick_wall')) return 25;
  if (n.includes('brick')) return 24;
  if (n.includes('cobble')) return 4;
  if (n.includes('glass') || n.includes('pane')) return 18;
  if (n.includes('birch_log') || n.includes('birch_wood')) return 11;
  if (n.includes('birch_plank') || n.includes('birch_slab') || n.includes('birch_stair')) return 12;
  if (n.includes('birch_leaves')) return 13;
  if (n.includes('spruce_log') || n.includes('dark_oak_log') || n.includes('spruce_wood')) return 14;
  if (n.includes('spruce_plank') || n.includes('dark_oak_plank') || n.includes('spruce_slab') || n.includes('spruce_stair')) return 15;
  if (n.includes('log') || n.includes('wood') || n.includes('stem') || n.includes('hyphae')) return 8;
  if (n.includes('leaves') || n.includes('azalea') || n.includes('moss_block')) return 10;
  if (n.includes('plank') || n.includes('slab') && n.includes('oak') || n.includes('fence') || n.includes('door') || n.includes('trapdoor') || n.includes('sign')) return 9;
  if (n.includes('crafting')) return 26;
  if (n.includes('furnace') || n.includes('smoker') || n.includes('dispenser') || n.includes('observer')) return 27;
  if (n.includes('bookshelf') || n.includes('lectern')) return 28;
  if (n.includes('chest') || n.includes('barrel')) return 50;
  if (n.includes('tnt')) return 29;
  if (n.includes('cactus') || n.includes('sugar_cane') || n.includes('bamboo')) return 37;
  if (n.includes('torch')) return 55;
  if (n.includes('poppy') || n.includes('rose') || n.includes('tulip') || n.includes('peony')) return 52;
  if (n.includes('dandelion') || n.includes('sunflower') || n.includes('flower') || n.includes('bluet') || n.includes('orchid')) return 53;
  if (n.includes('red_wool') || n.includes('red_concrete') || n.includes('red_carpet')) return 46;
  if (n.includes('blue_wool') || n.includes('blue_concrete') || n.includes('cyan_') || n.includes('light_blue_')) return 47;
  if (n.includes('green_wool') || n.includes('green_concrete') || n.includes('lime_')) return 48;
  if (n.includes('yellow_wool') || n.includes('yellow_concrete') || n.includes('orange_') || n.includes('gold')) return 49;
  if (n.includes('wool') || n.includes('concrete') || n.includes('carpet') || n.includes('bed')) return 45;
  if (n.includes('stone') || n.includes('slab') || n.includes('stair') || n.includes('wall')) return 3;

  // Deterministic solid block fallback so unknown terrain stays visible & walkable
  return 3;
}

export function getBlockDef(id) {
  return BLOCKS_BY_ID[id] || BLOCK_DEFS[0];
}
