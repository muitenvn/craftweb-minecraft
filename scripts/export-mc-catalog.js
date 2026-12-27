// Exports all 1,168 blocks from open-source minecraft-data (26.1) into public/js/mc-catalog.js
// No proprietary Mojang assets or code — metadata + procedural tint mapping only!
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const minecraftData = require('minecraft-data');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const MC_VERSION = '26.1';
const md = minecraftData(MC_VERSION);

if (!md) {
  throw new Error(`minecraft-data missing version ${MC_VERSION}`);
}

// Accurate Minecraft-style RGB tints for color-family blocks
const DYE_COLORS = {
  white: 0xe9ecec,
  light_gray: 0x8e8e86,
  gray: 0x3f4447,
  black: 0x1a1a1f,
  brown: 0x724728,
  red: 0xa12722,
  orange: 0xf07613,
  yellow: 0xf8c627,
  lime: 0x70b919,
  green: 0x546d1b,
  cyan: 0x158991,
  light_blue: 0x3aaFD9,
  blue: 0x35399d,
  purple: 0x792aac,
  magenta: 0xbd44b3,
  pink: 0xed8dac,
};

const DYE_NAMES_SORTED = Object.keys(DYE_COLORS).sort((a, b) => b.length - a.length);

function findDyeColor(name) {
  for (const c of DYE_NAMES_SORTED) {
    if (name === c || name.startsWith(c + '_') || name.includes('_' + c + '_')) {
      return DYE_COLORS[c];
    }
  }
  return null;
}

const WOOD_TINTS = {
  oak: null,
  birch: 0xdfcfa0,
  spruce: 0x7b5b3a,
  jungle: 0xb68660,
  acacia: 0xc26e3c,
  dark_oak: 0x4f351e,
  mangrove: 0x873f38,
  cherry: 0xe8b5ba,
  pale_oak: 0xe2dfd9,
  bamboo: 0xd4be55,
  crimson: 0x7c3650,
  warped: 0x2c837d,
};

const LEAF_TINTS = {
  oak: null,
  birch: 0x89ba5a,
  spruce: 0x4c7351,
  jungle: 0x48a828,
  acacia: 0x759e30,
  dark_oak: 0x3c7524,
  mangrove: 0x5b8a2f,
  cherry: 0xf7b8d0,
  pale_oak: 0x8a9188,
  azalea: 0x62a33a,
  flowering_azalea: 0x88b552,
};

function findPrefix(name, map) {
  const keys = Object.keys(map).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (name === k || name.startsWith(k + '_') || name.includes('_' + k + '_')) {
      return k;
    }
  }
  return null;
}

function classifySound(name, mat = '') {
  if (/water|kelp|bubble/.test(name)) return 'water';
  if (/snow|powder_snow/.test(name)) return 'snow';
  if (/glass|ice|pane|lantern|glowstone|sea_lantern|amethyst/.test(name)) return 'glass';
  if (/sand|gravel|concrete_powder|soul_sand/.test(name)) return 'sand';
  if (/wood|plank|log|stem|chest|barrel|book|table|door|fence|trapdoor|sign|bamboo/.test(name) || mat.includes('axe')) return 'wood';
  if (/grass|dirt|leaf|leaves|moss|flower|fern|tulip|poppy|dandelion|wool|carpet|crop|sapling|bush|vine|lily|mud|clay|podzol|mycelium/.test(name) || mat.includes('hoe') || mat.includes('shovel')) return 'grass';
  return 'stone';
}

function classifyVisual(name) {
  const dye = findDyeColor(name);
  const wood = findPrefix(name, WOOD_TINTS);
  const leaf = findPrefix(name, LEAF_TINTS);

  // Special exact / iconic blocks
  if (name === 'air' || name === 'cave_air' || name === 'void_air') return { tiles: null };
  if (name === 'grass_block') return { tiles: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' } };
  if (name === 'dirt_path' || name === 'grass_path') return { tiles: { top: 'sand', side: 'grass_side', bottom: 'dirt' }, tint: 0xc2ab6f };
  if (name === 'podzol') return { tiles: { top: 'dirt', side: 'grass_side', bottom: 'dirt' }, tint: 0x875832 };
  if (name === 'mycelium') return { tiles: { top: 'dirt', side: 'grass_side', bottom: 'dirt' }, tint: 0x846c7d };
  if (name === 'coarse_dirt' || name === 'rooted_dirt' || name === 'farmland') return { tiles: { all: 'dirt' }, tint: 0x855a3b };
  if (name === 'dirt') return { tiles: { all: 'dirt' } };
  if (name === 'mud' || name === 'packed_mud') return { tiles: { all: 'clay' }, tint: name === 'packed_mud' ? 0x8c6d52 : 0x3c393e };
  if (name === 'mud_bricks' || name.includes('mud_brick')) return { tiles: { all: 'stone_bricks' }, tint: 0x8f6b4e };
  if (name === 'stone') return { tiles: { all: 'stone' } };
  if (name === 'cobblestone' || name.startsWith('cobblestone_')) return { tiles: { all: 'cobblestone' } };
  if (name.includes('mossy_cobble')) return { tiles: { all: 'mossy_cobblestone' } };
  if (name.includes('mossy_stone_brick')) return { tiles: { all: 'mossy_cobblestone' } };
  if (name === 'bedrock') return { tiles: { all: 'bedrock' } };
  if (name.includes('red_sandstone')) return { tiles: { top: 'sandstone_top', side: 'sandstone_side', bottom: 'sandstone_top' }, tint: 0xba6330 };
  if (name === 'red_sand') return { tiles: { all: 'sand' }, tint: 0xbe662d };
  if (name.includes('sandstone')) return { tiles: { top: 'sandstone_top', side: 'sandstone_side', bottom: 'sandstone_top' } };
  if (name === 'sand') return { tiles: { all: 'sand' } };
  if (name === 'soul_sand' || name === 'soul_soil') return { tiles: { all: 'dirt' }, tint: 0x523e32 };
  if (name === 'gravel') return { tiles: { all: 'gravel' } };
  if (name === 'clay') return { tiles: { all: 'clay' } };
  if (name === 'snow' || name === 'snow_block' || name === 'powder_snow') return { tiles: { all: 'snow' } };
  if (name.includes('ice')) return { tiles: { all: 'ice' }, trans: true, tint: name.includes('blue') ? 0x7ab4ff : 0xc0e2ff };
  if (name.includes('water') || name === 'bubble_column') return { tiles: { all: 'water' }, liquid: true, trans: true };
  if (name.includes('lava')) return { tiles: { all: 'lava' }, liquid: true, trans: true };
  if (name === 'magma_block') return { tiles: { all: 'lava' }, tint: 0xba481e };
  if (name.includes('obsidian')) return { tiles: { all: 'obsidian' }, tint: name.includes('crying') ? 0x6236a8 : null };
  if (name === 'glowstone') return { tiles: { all: 'glowstone' } };
  if (name === 'sea_lantern') return { tiles: { all: 'iron_block' }, tint: 0xc2f2ec };
  if (name === 'shroomlight') return { tiles: { all: 'glowstone' }, tint: 0xf2994a };
  if (name === 'tnt') return { tiles: { top: 'tnt_top', side: 'tnt_side', bottom: 'tnt_bottom' } };
  if (name === 'crafting_table') return { tiles: { top: 'crafting_top', side: 'crafting_side', bottom: 'oak_planks' } };
  if (name === 'furnace' || name === 'blast_furnace' || name === 'smoker' || name === 'dispenser' || name === 'dropper' || name === 'observer') {
    return { tiles: { top: 'furnace_top', side: 'furnace_side', bottom: 'furnace_top', front: 'furnace_front' } };
  }
  if (name === 'bookshelf' || name === 'chiseled_bookshelf') return { tiles: { top: 'oak_planks', side: 'bookshelf', bottom: 'oak_planks' } };
  if (name.includes('chest') || name === 'barrel' || name === 'ender_chest') {
    return { tiles: { top: 'chest_top', side: 'chest_side', bottom: 'chest_top', front: 'chest_front' }, tint: name === 'ender_chest' ? 0x264b4b : null };
  }

  // Ores & metal blocks
  if (name.includes('diamond_ore')) return { tiles: { all: 'diamond_ore' } };
  if (name.includes('emerald_ore')) return { tiles: { all: 'emerald_ore' } };
  if (name.includes('gold_ore')) return { tiles: { all: 'gold_ore' } };
  if (name.includes('iron_ore')) return { tiles: { all: 'iron_ore' } };
  if (name.includes('coal_ore')) return { tiles: { all: 'coal_ore' } };
  if (name.includes('lapis_ore')) return { tiles: { all: 'diamond_ore' }, tint: 0x6280d6 };
  if (name.includes('redstone_ore')) return { tiles: { all: 'gold_ore' }, tint: 0xdc5a5a };
  if (name.includes('copper_ore')) return { tiles: { all: 'iron_ore' }, tint: 0xc98b63 };
  if (name === 'diamond_block') return { tiles: { all: 'diamond_block' } };
  if (name === 'gold_block' || name === 'raw_gold_block') return { tiles: { all: 'gold_block' } };
  if (name === 'iron_block' || name === 'raw_iron_block') return { tiles: { all: 'iron_block' } };
  if (name === 'emerald_block') return { tiles: { all: 'iron_block' }, tint: 0x28c75e };
  if (name === 'lapis_block') return { tiles: { all: 'iron_block' }, tint: 0x2448a8 };
  if (name === 'redstone_block') return { tiles: { all: 'iron_block' }, tint: 0xb8241d };
  if (name === 'coal_block') return { tiles: { all: 'stone' }, tint: 0x232326 };
  if (name === 'netherite_block' || name === 'ancient_debris') return { tiles: { all: 'deepslate' }, tint: 0x4f3d3b };
  if (name.includes('copper')) {
    const tint = name.includes('oxidized') ? 0x52a285 : name.includes('weathered') ? 0x6c996e : name.includes('exposed') ? 0xa37e63 : 0xc06b4f;
    return { tiles: { all: 'iron_block' }, tint };
  }
  if (name.includes('amethyst')) return { tiles: { all: 'diorite' }, tint: 0x9b66cc };
  if (name.includes('quartz')) return { tiles: { all: 'diorite' }, tint: 0xf4f0e8 };

  // Stones & Nether/End
  if (name.includes('deepslate')) return { tiles: { all: 'deepslate' } };
  if (name.includes('blackstone') || name.includes('basalt')) return { tiles: { all: 'deepslate' }, tint: 0x38343a };
  if (name.includes('andesite')) return { tiles: { all: 'andesite' } };
  if (name.includes('granite')) return { tiles: { all: 'granite' } };
  if (name.includes('diorite') || name.includes('calcite')) return { tiles: { all: 'diorite' } };
  if (name.includes('tuff') || name.includes('dripstone')) return { tiles: { all: 'andesite' }, tint: name.includes('dripstone') ? 0x8a6d56 : 0x6d7066 };
  if (name.includes('prismarine')) return { tiles: { all: 'stone_bricks' }, tint: name.includes('dark') ? 0x345c50 : 0x60a396 };
  if (name.includes('end_stone')) return { tiles: { all: 'sand' }, tint: 0xdedfa8 };
  if (name.includes('purpur')) return { tiles: { all: 'stone_bricks' }, tint: 0xb080b0 };
  if (name.includes('nether_brick')) return { tiles: { all: 'bricks' }, tint: name.includes('red') ? 0x5c191b : 0x361c22 };
  if (name === 'netherrack' || name === 'crimson_nylium') return { tiles: { all: 'netherrack' } };
  if (name === 'warped_nylium') return { tiles: { all: 'netherrack' }, tint: 0x2c837d };
  if (name.includes('stone_brick')) return { tiles: { all: 'stone_bricks' } };
  if (name.includes('brick')) return { tiles: { all: 'bricks' } };

  // Colored blocks (wool, concrete, terracotta, glass)
  if (name.includes('stained_glass') || name === 'glass' || name.includes('glass_pane') || name === 'tinted_glass') {
    return { tiles: { all: 'glass' }, trans: true, cutout: true, tint: dye ?? (name === 'tinted_glass' ? 0x45354c : null) };
  }
  if (name.includes('wool') || name.includes('carpet') || name.includes('bed')) {
    return { tiles: { all: 'wool_white' }, tint: dye ?? 0xeaeaea };
  }
  if (name.includes('concrete_powder')) return { tiles: { all: 'sand' }, tint: dye ?? 0xd8d8d8 };
  if (name.includes('concrete')) return { tiles: { all: 'clay' }, tint: dye ?? 0xcfcfcf };
  if (name.includes('terracotta')) return { tiles: { all: 'clay' }, tint: dye ?? 0x9c5e46 };
  if (name.includes('shulker_box')) return { tiles: { all: 'wool_white' }, tint: dye ?? 0x92689c };

  // Nature & foliage
  if (name.includes('leaves')) {
    const t = leaf ? LEAF_TINTS[leaf] : null;
    return { tiles: { all: 'oak_leaves' }, trans: true, cutout: true, tint: t };
  }
  if (name.includes('moss')) return { tiles: { all: 'grass_top' }, tint: 0x628238 };
  if (name.includes('cactus') || name === 'sugar_cane' || name === 'bamboo') return { tiles: { top: 'cactus_top', side: 'cactus_side', bottom: 'cactus_top' } };
  if (name.includes('hay')) return { tiles: { all: 'sand' }, tint: 0xc29e28 };
  if (name.includes('sponge')) return { tiles: { all: 'sand' }, tint: 0xc9c242 };
  if (name === 'slime_block') return { tiles: { all: 'ice' }, trans: true, tint: 0x76c963 };
  if (name === 'honey_block') return { tiles: { all: 'ice' }, trans: true, tint: 0xf2b538 };
  if (name.includes('melon')) return { tiles: { all: 'cactus_side' }, tint: 0x8cc23c };
  if (name.includes('pumpkin')) return { tiles: { all: 'oak_planks' }, tint: 0xd97d1e };

  // Cross plants / torches / flowers
  if (name.includes('torch') || name.includes('candle') || name.includes('lantern')) {
    return { tiles: { all: 'torch' }, cross: true, cutout: true, trans: true };
  }
  if (/poppy|rose|red_tulip|crimson_fungus/.test(name)) {
    return { tiles: { all: 'poppy' }, cross: true, cutout: true, trans: true };
  }
  if (/dandelion|sunflower|allium|orchid|daisy|cornflower|lily|bluet|tulip|flower|blossom|mushroom|sapling|fungus/.test(name)) {
    return { tiles: { all: 'dandelion' }, cross: true, cutout: true, trans: true, tint: /blue|cornflower|warped/.test(name) ? 0x5aa8ff : /pink|allium|cherry/.test(name) ? 0xf595c8 : /white|daisy|lily/.test(name) ? 0xf5f5f5 : null };
  }
  if (/grass|fern|seagrass|kelp|dead_bush|vine|sprout|root|crop|wheat|carrot|potato|beetroot|rail|wire|repeater|comparator|lever/.test(name)) {
    return { tiles: { all: 'tall_grass' }, cross: true, cutout: true, trans: true };
  }

  // Woods
  if (name.includes('log') || name.includes('stem') || name.includes('hyphae') || (name.endsWith('_wood') && wood)) {
    const base = wood === 'birch' ? 'birch_log' : wood === 'spruce' ? 'spruce_log' : 'oak_log';
    const baseTop = wood === 'birch' ? 'birch_log_top' : wood === 'spruce' ? 'spruce_log_top' : 'oak_log_top';
    const tint = (wood && wood !== 'oak' && wood !== 'birch' && wood !== 'spruce') ? WOOD_TINTS[wood] : null;
    return { tiles: { top: baseTop, side: base, bottom: baseTop }, tint };
  }
  if (wood || /plank|door|trapdoor|fence|gate|sign|slab|stair/.test(name) && !/stone|brick|cobble|quartz|copper|prismarine|purpur|deepslate|sandstone|blackstone|tuff|andesite|granite|diorite/.test(name)) {
    const base = wood === 'birch' ? 'birch_planks' : wood === 'spruce' ? 'spruce_planks' : 'oak_planks';
    const tint = (wood && wood !== 'oak' && wood !== 'birch' && wood !== 'spruce') ? WOOD_TINTS[wood] : null;
    return { tiles: { all: base }, tint };
  }

  // Default fallback
  if (dye) return { tiles: { all: 'wool_white' }, tint: dye };
  return { tiles: { all: 'stone' } };
}

// Keep core IDs 0..56 reserved for Singleplayer & backwards compatibility, then append all remaining MC 26.1 blocks!
const output = [];
for (const b of md.blocksArray) {
  if (!b || !b.name) continue;
  const vis = classifyVisual(b.name);
  const isLiquid = Boolean(vis.liquid);
  const isCross = Boolean(vis.cross);
  const isSolid = b.boundingBox === 'block' && !isLiquid && !isCross;
  const isOpaque = isSolid && !b.transparent && !vis.trans && !vis.cutout;
  output.push([
    b.name,
    b.displayName || b.name,
    Number.isFinite(b.hardness) ? Number(b.hardness.toFixed(2)) : 1.0,
    isSolid ? 1 : 0,
    isOpaque ? 1 : 0,
    (b.transparent || vis.trans) ? 1 : 0,
    vis.cutout ? 1 : 0,
    isLiquid ? 1 : 0,
    isCross ? 1 : 0,
    b.emitLight || 0,
    classifySound(b.name, b.material),
    vis.tiles?.all || vis.tiles?.side || 'stone',
    vis.tiles?.top || vis.tiles?.all || vis.tiles?.side || 'stone',
    vis.tiles?.bottom || vis.tiles?.all || vis.tiles?.side || 'stone',
    vis.tiles?.front || vis.tiles?.all || vis.tiles?.side || 'stone',
    vis.tint ?? 0,
  ]);
}

const outPath = path.join(root, 'public', 'js', 'mc-catalog.js');
const content = `// Auto-generated from open-source minecraft-data (${MC_VERSION}) — ${output.length} blocks\n` +
  `// Run: node scripts/export-mc-catalog.js\n` +
  `// Tuple: [name, displayName, hardness, solid, opaque, transparent, cutout, liquid, cross, light, sound, sideTile, topTile, bottomTile, frontTile, tintHex]\n` +
  `export const MC_CATALOG_VERSION = '${MC_VERSION}';\n` +
  `export const MC_CATALOG = ${JSON.stringify(output)};\n`;

fs.writeFileSync(outPath, content, 'utf8');
console.log(`Exported ${output.length} blocks (${(content.length / 1024).toFixed(1)} KB) from minecraft-data ${MC_VERSION} to ${outPath}`);
