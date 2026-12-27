// Zero-dependency browser Resource Pack (.zip) loader using native DecompressionStream('deflate-raw')
// Users can legally load their own CC0/CC-BY or personal Minecraft Java resource pack .zip directly in browser!

const MC_TEX_MAP = {
  grass_block_top: 'grass_top',
  grass_top: 'grass_top',
  grass_block_side: 'grass_side',
  grass_side: 'grass_side',
  grass_block_snow: 'grass_snow_side',
  dirt: 'dirt',
  stone: 'stone',
  cobblestone: 'cobblestone',
  mossy_cobblestone: 'mossy_cobblestone',
  bedrock: 'bedrock',
  sand: 'sand',
  gravel: 'gravel',
  clay: 'clay',
  oak_log: 'oak_log',
  log_oak: 'oak_log',
  oak_log_top: 'oak_log_top',
  oak_planks: 'oak_planks',
  planks_oak: 'oak_planks',
  oak_leaves: 'oak_leaves',
  birch_log: 'birch_log',
  birch_log_top: 'birch_log_top',
  birch_planks: 'birch_planks',
  birch_leaves: 'birch_leaves',
  spruce_log: 'spruce_log',
  spruce_log_top: 'spruce_log_top',
  spruce_planks: 'spruce_planks',
  water_still: 'water',
  lava_still: 'lava',
  glass: 'glass',
  coal_ore: 'coal_ore',
  iron_ore: 'iron_ore',
  gold_ore: 'gold_ore',
  diamond_ore: 'diamond_ore',
  emerald_ore: 'emerald_ore',
  bricks: 'bricks',
  stone_bricks: 'stone_bricks',
  crafting_table_top: 'crafting_top',
  crafting_table_front: 'crafting_side',
  crafting_table_side: 'crafting_side',
  furnace_top: 'furnace_top',
  furnace_side: 'furnace_side',
  furnace_front: 'furnace_front',
  bookshelf: 'bookshelf',
  tnt_top: 'tnt_top',
  tnt_side: 'tnt_side',
  tnt_bottom: 'tnt_bottom',
  obsidian: 'obsidian',
  glowstone: 'glowstone',
  netherrack: 'netherrack',
  snow: 'snow',
  ice: 'ice',
  sandstone_top: 'sandstone_top',
  sandstone: 'sandstone_side',
  cactus_top: 'cactus_top',
  cactus_side: 'cactus_side',
  deepslate: 'deepslate',
  andesite: 'andesite',
  granite: 'granite',
  diorite: 'diorite',
  gold_block: 'gold_block',
  iron_block: 'iron_block',
  diamond_block: 'diamond_block',
  white_wool: 'wool_white',
  red_wool: 'wool_red',
  blue_wool: 'wool_blue',
  green_wool: 'wool_green',
  yellow_wool: 'wool_yellow',
  poppy: 'poppy',
  dandelion: 'dandelion',
  short_grass: 'tall_grass',
  grass: 'tall_grass',
  torch: 'torch',
};

async function inflateRawBytes(bytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Trình duyệt không hỗ trợ DecompressionStream để giải nén .zip.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

// Parse Central Directory of a standard ZIP file
function parseZipEntries(view) {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  // Locate End of Central Directory (EOCD)
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('File không phải định dạng .zip hợp lệ.');

  const cdCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const decoder = new TextDecoder('utf-8');
  const entries = [];
  let pos = cdOffset;

  for (let i = 0; i < cdCount && pos + 46 <= bytes.length; i++) {
    if (view.getUint32(pos, true) !== 0x02014b50) break;
    const method = view.getUint16(pos + 10, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    const localOffset = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    entries.push({ name, method, compSize, localOffset });
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function readLocalFileData(view, entry) {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  const off = entry.localOffset;
  if (view.getUint32(off, true) !== 0x04034b50) return null;
  const nameLen = view.getUint16(off + 26, true);
  const extraLen = view.getUint16(off + 28, true);
  const dataStart = off + 30 + nameLen + extraLen;
  return bytes.subarray(dataStart, dataStart + entry.compSize);
}

export async function loadResourcePackZip(file) {
  const arrayBuf = await file.arrayBuffer();
  const view = new DataView(arrayBuf);
  const entries = parseZipEntries(view);
  const tileImages = new Map();

  for (const entry of entries) {
    // Support both modern (assets/minecraft/textures/block/*.png) and legacy (blocks/*.png)
    const m = entry.name.match(/textures\/blocks?\/([a-z0-9_]+)\.png$/i);
    if (!m) continue;
    const mcTexName = m[1].toLowerCase();
    const targetTile = MC_TEX_MAP[mcTexName];
    if (!targetTile) continue;

    const raw = readLocalFileData(view, entry);
    if (!raw) continue;
    let pngBytes;
    if (entry.method === 0) {
      pngBytes = raw;
    } else if (entry.method === 8) {
      pngBytes = await inflateRawBytes(raw);
    } else {
      continue;
    }

    const blob = new Blob([pngBytes], { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      tileImages.set(targetTile, img);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return {
    count: tileImages.size,
    tileImages,
  };
}
