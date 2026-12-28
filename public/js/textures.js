// Procedural 16x16 Minecraft-style pixel-art texture atlas + isometric hotbar thumbnails
import * as THREE from '../vendor/three/three.module.js';
import { getBlockDef } from './blocks.js';

const TILE_SIZE = 16;
const ATLAS_COLS = 16;
const ATLAS_ROWS = 8;

const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'cobblestone', 'bedrock', 'sand', 'gravel',
  'oak_log', 'oak_log_top', 'oak_planks', 'oak_leaves', 'birch_log', 'birch_log_top', 'birch_planks', 'birch_leaves',
  'spruce_log', 'spruce_log_top', 'spruce_planks', 'water', 'lava', 'glass', 'coal_ore', 'iron_ore',
  'gold_ore', 'diamond_ore', 'emerald_ore', 'bricks', 'stone_bricks', 'mossy_cobblestone', 'crafting_top', 'crafting_side',
  'furnace_top', 'furnace_side', 'furnace_front', 'bookshelf', 'tnt_top', 'tnt_side', 'tnt_bottom', 'obsidian',
  'glowstone', 'netherrack', 'snow', 'grass_snow_side', 'ice', 'clay', 'sandstone_top', 'sandstone_side',
  'cactus_top', 'cactus_side', 'deepslate', 'andesite', 'granite', 'diorite', 'gold_block', 'iron_block',
  'diamond_block', 'wool_white', 'wool_red', 'wool_blue', 'wool_green', 'wool_yellow', 'chest_top', 'chest_side',
  'chest_front', 'poppy', 'dandelion', 'tall_grass', 'torch',
];

const tileIndexMap = new Map();
TILE_NAMES.forEach((name, idx) => tileIndexMap.set(name, idx));

function hash2(x, y, seed = 1) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function clamp(v, a = 0, b = 255) {
  return v < a ? a : v > b ? b : v | 0;
}

function shade(hex, delta) {
  const r = clamp(((hex >> 16) & 255) + delta);
  const g = clamp(((hex >> 8) & 255) + delta);
  const b = clamp((hex & 255) + delta);
  return `rgb(${r},${g},${b})`;
}

function shadeRgba(hex, delta, alpha) {
  const r = clamp(((hex >> 16) & 255) + delta);
  const g = clamp(((hex >> 8) & 255) + delta);
  const b = clamp((hex & 255) + delta);
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawNoise(ctx, ox, oy, baseHex, spread, seed, alpha = 1) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = (hash2(x, y, seed) - 0.5) * 2 * spread;
      ctx.fillStyle = alpha < 1 ? shadeRgba(baseHex, n, alpha) : shade(baseHex, n);
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function drawSpecks(ctx, ox, oy, color, count, seed, minY = 2, maxY = 13) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = Math.floor(hash2(i, 3, seed) * 14) + 1;
    const y = Math.floor(hash2(i, 7, seed) * (maxY - minY + 1)) + minY;
    ctx.fillRect(ox + x, oy + y, 1 + (hash2(i, 11, seed) > 0.6 ? 1 : 0), 1 + (hash2(i, 13, seed) > 0.7 ? 1 : 0));
  }
}

// Helper: paint a cozy clustered 4-tone seamless pixel-art base (no harsh TV-static noise)
function drawClustered(ctx, ox, oy, palette, seed, clumpBias = 0.65) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      // Smooth wrap-around value lookup using 2x2 neighborhood weighting
      const gx = x >> 1;
      const gy = y >> 1;
      const coarse = hash2(gx & 7, gy & 7, seed);
      const fine = hash2(x, y, seed + 17);
      const v = coarse * clumpBias + fine * (1 - clumpBias);
      const idx = Math.min(palette.length - 1, Math.floor(v * palette.length));
      ctx.fillStyle = palette[idx];
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function drawTile(ctx, name, ox, oy) {
  const s = TILE_SIZE;
  ctx.clearRect(ox, oy, s, s);

  switch (name) {
    case 'grass_top':
      drawClustered(ctx, ox, oy, ['#5e943a', '#68a241', '#71ae47', '#7ab64f'], 11, 0.62);
      // Soft little grass blade tufts
      ctx.fillStyle = '#538632';
      [[2, 3], [9, 6], [13, 12], [5, 13]].forEach(([x, y]) => ctx.fillRect(ox + x, oy + y, 2, 1));
      ctx.fillStyle = '#84bf57';
      [[4, 2], [11, 4], [1, 10], [8, 11]].forEach(([x, y]) => ctx.fillRect(ox + x, oy + y, 1, 2));
      break;
    case 'dirt':
      drawClustered(ctx, ox, oy, ['#725036', '#815c3f', '#8e6647', '#9b7251'], 21, 0.68);
      ctx.fillStyle = '#68472e';
      [[3, 4], [10, 2], [13, 10], [5, 12]].forEach(([x, y]) => ctx.fillRect(ox + x, oy + y, 2, 1));
      ctx.fillStyle = '#a88160';
      [[7, 5], [2, 11], [11, 8]].forEach(([x, y]) => ctx.fillRect(ox + x, oy + y, 1, 1));
      break;
    case 'grass_side':
      drawTile(ctx, 'dirt', ox, oy);
      {
        const drops = [3, 4, 4, 3, 2, 3, 4, 5, 4, 3, 2, 3, 4, 4, 3, 3];
        for (let x = 0; x < 16; x++) {
          const d = drops[x];
          // Subtle shadow pixel under hanging grass edge
          ctx.fillStyle = 'rgba(42, 26, 16, 0.32)';
          ctx.fillRect(ox + x, oy + d, 1, 1);
          for (let y = 0; y < d; y++) {
            const p = y === 0 ? '#7ab64f' : y === d - 1 ? '#578b35' : '#69a342';
            ctx.fillStyle = (x + y) % 5 === 0 && y > 0 && y < d - 1 ? '#5e963b' : p;
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'grass_snow_side':
      drawTile(ctx, 'dirt', ox, oy);
      {
        const drops = [3, 4, 5, 4, 3, 4, 5, 4, 3, 3, 4, 5, 4, 3, 4, 3];
        for (let x = 0; x < 16; x++) {
          const d = drops[x];
          ctx.fillStyle = 'rgba(60, 72, 88, 0.25)';
          ctx.fillRect(ox + x, oy + d, 1, 1);
          for (let y = 0; y < d; y++) {
            ctx.fillStyle = y === 0 ? '#f4f8fc' : y === d - 1 ? '#cfdce8' : '#e5eef5';
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'stone':
      drawClustered(ctx, ox, oy, ['#727477', '#7d7f82', '#87898c', '#919396'], 41, 0.72);
      // Soft horizontal geological strata (subtle, calm on eyes)
      ctx.fillStyle = 'rgba(92,94,98,0.35)';
      ctx.fillRect(ox + 2, oy + 4, 5, 1);
      ctx.fillRect(ox + 9, oy + 10, 5, 1);
      ctx.fillRect(ox + 1, oy + 13, 4, 1);
      ctx.fillStyle = 'rgba(215,218,222,0.22)';
      ctx.fillRect(ox + 3, oy + 3, 4, 1);
      ctx.fillRect(ox + 8, oy + 9, 4, 1);
      break;
    case 'deepslate':
      drawClustered(ctx, ox, oy, ['#3e4148', '#484b53', '#52565f', '#5d616b'], 44, 0.7);
      for (let y = 0; y < 16; y += 3) {
        ctx.fillStyle = 'rgba(20,22,28,0.28)';
        ctx.fillRect(ox + ((y * 3) % 8), oy + y, 7, 1);
      }
      break;
    case 'andesite':
      drawClustered(ctx, ox, oy, ['#76787a', '#858789', '#949698', '#a3a5a7'], 45, 0.65);
      break;
    case 'granite':
      drawClustered(ctx, ox, oy, ['#805a4c', '#946a5a', '#a67b6a', '#b68e7e'], 48, 0.65);
      break;
    case 'diorite':
      drawClustered(ctx, ox, oy, ['#9fa2a0', '#b8bab8', '#d0d2d0', '#e3e5e2'], 51, 0.65);
      break;
    case 'cobblestone':
    case 'mossy_cobblestone':
      ctx.fillStyle = '#5c5e61';
      ctx.fillRect(ox, oy, 16, 16);
      {
        const stones = [
          [1, 1, 6, 4], [8, 1, 7, 3], [0, 6, 4, 4], [5, 5, 5, 5], [11, 5, 5, 5],
          [1, 11, 5, 4], [7, 11, 5, 4], [13, 11, 3, 4],
        ];
        const tone = ['#7c7e82', '#87898d', '#737579', '#8f9194'];
        stones.forEach(([rx, ry, rw, rh], i) => {
          const base = tone[i % tone.length];
          ctx.fillStyle = base;
          ctx.fillRect(ox + rx, oy + ry, rw, rh);
          // Soft top highlight & bottom shade (cozy rounded pebble feel)
          ctx.fillStyle = 'rgba(235,238,242,0.28)';
          ctx.fillRect(ox + rx, oy + ry, Math.max(1, rw - 1), 1);
          ctx.fillStyle = 'rgba(40,42,46,0.28)';
          ctx.fillRect(ox + rx, oy + ry + rh - 1, rw, 1);
        });
        if (name === 'mossy_cobblestone') {
          ctx.fillStyle = '#527f37';
          [[0, 4, 3, 2], [7, 9, 4, 2], [11, 0, 3, 2], [2, 13, 3, 2]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
          ctx.fillStyle = '#6da149';
          [[1, 4, 2, 1], [8, 9, 2, 1], [12, 0, 1, 1]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
        }
      }
      break;
    case 'bedrock':
      drawClustered(ctx, ox, oy, ['#26272a', '#3b3d42', '#52555c', '#696c73'], 71, 0.58);
      break;
    case 'sand':
      drawClustered(ctx, ox, oy, ['#ccb882', '#d7c48e', '#e2d09c', '#ead9aa'], 81, 0.72);
      ctx.fillStyle = 'rgba(176,154,96,0.25)';
      ctx.fillRect(ox + 2, oy + 5, 6, 1);
      ctx.fillRect(ox + 9, oy + 12, 5, 1);
      break;
    case 'gravel':
      drawClustered(ctx, ox, oy, ['#6b6765', '#7e7a78', '#908c89', '#a5a09c'], 91, 0.55);
      break;
    case 'clay':
      drawClustered(ctx, ox, oy, ['#9199a8', '#9ea6b5', '#aab2c0', '#b5bcc9'], 94, 0.72);
      break;
    case 'sandstone_top':
      drawClustered(ctx, ox, oy, ['#ccb782', '#d9c692', '#e4d3a1'], 95, 0.72);
      ctx.strokeStyle = 'rgba(155,134,82,0.32)';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;
    case 'sandstone_side':
      drawClustered(ctx, ox, oy, ['#ccb782', '#d9c692', '#e4d3a1'], 96, 0.72);
      ctx.fillStyle = '#e9daa9';
      ctx.fillRect(ox, oy, 16, 3);
      ctx.fillStyle = '#bba46b';
      ctx.fillRect(ox, oy + 3, 16, 1);
      ctx.fillRect(ox, oy + 10, 16, 1);
      break;
    case 'oak_log':
    case 'spruce_log':
      {
        const cols = name === 'spruce_log'
          ? ['#342314', '#402c1a', '#4d3621', '#5a4028']
          : ['#523c24', '#60472b', '#6d5132', '#7a5c3a'];
        for (let x = 0; x < 16; x++) {
          const ridge = Math.floor(hash2(x, 0, name === 'spruce_log' ? 105 : 101) * cols.length);
          for (let y = 0; y < 16; y++) {
            const v = (ridge + (hash2(x, y >> 1, 102) > 0.65 ? 1 : 0)) % cols.length;
            ctx.fillStyle = cols[v];
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'oak_log_top':
    case 'spruce_log_top':
    case 'birch_log_top':
      {
        const bark = name === 'spruce_log_top' ? '#3d2916' : name === 'birch_log_top' ? '#d9d7d0' : '#5e4628';
        const ringA = name === 'spruce_log_top' ? '#8c6540' : name === 'birch_log_top' ? '#d2be90' : '#ba9662';
        const ringB = name === 'spruce_log_top' ? '#704f30' : name === 'birch_log_top' ? '#bca575' : '#9d7b4b';
        ctx.fillStyle = bark;
        ctx.fillRect(ox, oy, 16, 16);
        for (let y = 1; y < 15; y++) {
          for (let x = 1; x < 15; x++) {
            const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
            ctx.fillStyle = Math.round(d) % 2 === 0 ? ringB : ringA;
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'birch_log':
      drawClustered(ctx, ox, oy, ['#d6d4cd', '#e2e0da', '#eceae4'], 111, 0.72);
      ctx.fillStyle = '#474541';
      ctx.fillRect(ox + 2, oy + 3, 5, 1);
      ctx.fillRect(ox + 9, oy + 9, 5, 2);
      ctx.fillRect(ox + 1, oy + 12, 4, 1);
      ctx.fillStyle = '#6c6a64';
      ctx.fillRect(ox + 10, oy + 4, 3, 1);
      ctx.fillRect(ox + 4, oy + 8, 3, 1);
      break;
    case 'oak_planks':
    case 'birch_planks':
    case 'spruce_planks':
      {
        const pal = name === 'birch_planks'
          ? { fill: '#cbb57f', hi: '#d9c694', grain: '#bfa76e', seam: '#9d8754' }
          : name === 'spruce_planks'
            ? { fill: '#755333', hi: '#84603c', grain: '#6a4a2d', seam: '#4f351e' }
            : { fill: '#a98552', hi: '#b89460', grain: '#9b7745', seam: '#7a5b32' };
        ctx.fillStyle = pal.fill;
        ctx.fillRect(ox, oy, 16, 16);
        for (let row = 0; row < 4; row++) {
          const y = row * 4;
          // Soft top edge highlight
          ctx.fillStyle = pal.hi;
          ctx.fillRect(ox, oy + y + 1, 16, 1);
          // Subtle wood grain streak
          ctx.fillStyle = pal.grain;
          ctx.fillRect(ox + ((row * 5 + 2) % 10), oy + y + 2, 6, 1);
          // Clean muted seam
          ctx.fillStyle = pal.seam;
          ctx.fillRect(ox, oy + y, 16, 1);
          const joint = ((row * 7) + 4) % 14 + 1;
          ctx.fillRect(ox + joint, oy + y, 1, 4);
        }
      }
      break;
    case 'oak_leaves':
    case 'birch_leaves':
      {
        const pal = name === 'birch_leaves'
          ? ['#4e7b31', '#60913d', '#73a64b', '#87ba5b']
          : ['#34631e', '#437928', '#549033', '#67a541'];
        // Soft clustered 2x2 leaf puffs with sparse intentional gaps (looks like cozy trees, NOT static)
        const pattern = [
          '1220122311201223',
          '2321233202312331',
          '0122321012232102',
          '1232101223210122',
          '2310223210223210',
          '1223123122312312',
          '2012232012232012',
          '1223210122321012',
          '2321022321022321',
          '0231233122312331',
          '1223210212232102',
          '2321012223210122',
          '1022321010223210',
          '2231231222312312',
          '0122320101223201',
          '2232101222321012',
        ];
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            const ch = pattern[y][x];
            if (ch === '0' && (x + y) % 2 === 0) continue; // gentle cutout gaps
            ctx.fillStyle = pal[ch === '0' ? 0 : Number(ch)];
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'water':
      drawClustered(ctx, ox, oy, ['rgba(44,116,204,0.78)', 'rgba(54,130,218,0.78)', 'rgba(66,144,230,0.78)'], 131, 0.72);
      ctx.fillStyle = 'rgba(165, 214, 255, 0.35)';
      ctx.fillRect(ox + 2, oy + 4, 5, 1);
      ctx.fillRect(ox + 9, oy + 10, 5, 1);
      ctx.fillRect(ox + 1, oy + 13, 4, 1);
      break;
    case 'lava':
      drawClustered(ctx, ox, oy, ['#b83409', '#d94c14', '#f27c1f', '#ffb938'], 135, 0.68);
      break;
    case 'glass':
      ctx.fillStyle = 'rgba(202, 234, 250, 0.14)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = 'rgba(206, 236, 250, 0.72)';
      ctx.fillRect(ox, oy, 16, 1);
      ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16);
      ctx.fillRect(ox + 15, oy, 1, 16);
      // Clean subtle diagonal glint
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(ox + 3, oy + 3, 2, 1);
      ctx.fillRect(ox + 2, oy + 4, 1, 2);
      ctx.fillRect(ox + 12, oy + 11, 1, 2);
      break;
    case 'coal_ore':
    case 'iron_ore':
    case 'gold_ore':
    case 'diamond_ore':
    case 'emerald_ore':
      drawTile(ctx, 'stone', ox, oy);
      {
        const color = {
          coal_ore: '#2b2d30',
          iron_ore: '#d8b496',
          gold_ore: '#f5ce42',
          diamond_ore: '#50e8df',
          emerald_ore: '#2bd962',
        }[name];
        const shadeCol = {
          coal_ore: '#191a1c',
          iron_ore: '#a88468',
          gold_ore: '#c4961a',
          diamond_ore: '#20a8a3',
          emerald_ore: '#16963e',
        }[name];
        const pts = [[3, 3, 2, 2], [9, 3, 3, 2], [4, 9, 3, 2], [11, 10, 2, 2], [7, 6, 2, 2]];
        pts.forEach(([px, py, pw, ph]) => {
          ctx.fillStyle = shadeCol;
          ctx.fillRect(ox + px, oy + py, pw, ph);
          ctx.fillStyle = color;
          ctx.fillRect(ox + px, oy + py, Math.max(1, pw - 1), Math.max(1, ph - 1));
          if (name !== 'coal_ore') {
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.fillRect(ox + px, oy + py, 1, 1);
          }
        });
      }
      break;
    case 'bricks':
      // Soft warm muted mortar instead of blinding white!
      ctx.fillStyle = '#998c82';
      ctx.fillRect(ox, oy, 16, 16);
      {
        const bTones = ['#9d5142', '#92483a', '#a65a49', '#8c4437'];
        for (let row = 0; row < 4; row++) {
          const y = row * 4;
          const off = (row % 2) * 4;
          for (let b = -1; b < 3; b++) {
            const x = b * 8 + off;
            const col = bTones[(row * 3 + b + 4) % bTones.length];
            for (let dx = 0; dx < 7; dx++) {
              const px = x + dx;
              if (px < 0 || px >= 16) continue;
              ctx.fillStyle = col;
              ctx.fillRect(ox + px, oy + y, 1, 3);
              ctx.fillStyle = 'rgba(255,220,200,0.16)';
              ctx.fillRect(ox + px, oy + y, 1, 1);
              ctx.fillStyle = 'rgba(40,18,14,0.18)';
              ctx.fillRect(ox + px, oy + y + 2, 1, 1);
            }
          }
        }
      }
      break;
    case 'stone_bricks':
      ctx.fillStyle = '#5c5e62';
      ctx.fillRect(ox, oy, 16, 16);
      for (let row = 0; row < 2; row++) {
        const y = row * 8;
        const off = row * 4;
        for (let b = -1; b < 3; b++) {
          const x = b * 8 + off;
          for (let dx = 0; dx < 7; dx++) {
            const px = x + dx;
            if (px < 0 || px >= 16) continue;
            ctx.fillStyle = '#84868a';
            ctx.fillRect(ox + px, oy + y, 1, 7);
            ctx.fillStyle = 'rgba(240,242,245,0.22)';
            ctx.fillRect(ox + px, oy + y, 1, 1);
            ctx.fillStyle = 'rgba(45,47,52,0.22)';
            ctx.fillRect(ox + px, oy + y + 6, 1, 1);
          }
        }
      }
      break;
    case 'crafting_top':
      drawTile(ctx, 'oak_planks', ox, oy);
      ctx.fillStyle = '#5c3c22';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#b98f56';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillRect(ox + 3 + c * 4, oy + 3 + r * 4, 2, 2);
        }
      }
      break;
    case 'crafting_side':
      drawTile(ctx, 'oak_planks', ox, oy);
      ctx.fillStyle = '#4b311d';
      ctx.fillRect(ox + 1, oy, 14, 3);
      ctx.fillStyle = '#8b6236';
      ctx.fillRect(ox + 3, oy + 5, 4, 8);
      ctx.fillStyle = '#b4c2cb';
      ctx.fillRect(ox + 10, oy + 5, 2, 6);
      ctx.fillStyle = '#654022';
      ctx.fillRect(ox + 9, oy + 10, 4, 2);
      break;
    case 'furnace_top':
      drawTile(ctx, 'cobblestone', ox, oy);
      break;
    case 'furnace_side':
      drawTile(ctx, 'cobblestone', ox, oy);
      ctx.strokeStyle = '#3b3b3b';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;
    case 'furnace_front':
      drawTile(ctx, 'cobblestone', ox, oy);
      ctx.fillStyle = '#252525';
      ctx.fillRect(ox + 3, oy + 3, 10, 4);
      ctx.fillRect(ox + 4, oy + 10, 8, 5);
      ctx.fillStyle = '#555';
      ctx.fillRect(ox + 4, oy + 4, 8, 2);
      ctx.fillStyle = '#e56f1c';
      ctx.fillRect(ox + 5, oy + 12, 6, 2);
      break;
    case 'bookshelf':
      drawTile(ctx, 'oak_planks', ox, oy);
      ctx.fillStyle = '#2e1d10';
      ctx.fillRect(ox, oy + 2, 16, 5);
      ctx.fillRect(ox, oy + 9, 16, 5);
      const bcols = ['#b03a2e', '#2874a6', '#239b56', '#d4ac0d', '#7d3c98', '#d35400'];
      for (let shelf = 0; shelf < 2; shelf++) {
        const sy = oy + (shelf === 0 ? 2 : 9);
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = bcols[(i + shelf * 3) % bcols.length];
          ctx.fillRect(ox + 1 + i * 2 + (i > 2 ? 1 : 0), sy, 2, 5);
        }
      }
      break;
    case 'tnt_side':
      ctx.fillStyle = '#c83428';
      ctx.fillRect(ox, oy, 16, 16);
      for (let x = 0; x < 16; x += 4) {
        ctx.fillStyle = '#a32318';
        ctx.fillRect(ox + x, oy, 1, 16);
      }
      ctx.fillStyle = '#f2ede4';
      ctx.fillRect(ox, oy + 5, 16, 6);
      ctx.fillStyle = '#1d1d1d';
      // Pixel "TNT"
      ctx.fillRect(ox + 1, oy + 6, 3, 1); ctx.fillRect(ox + 2, oy + 7, 1, 3);
      ctx.fillRect(ox + 6, oy + 6, 1, 4); ctx.fillRect(ox + 9, oy + 6, 1, 4);
      ctx.fillRect(ox + 7, oy + 7, 1, 1); ctx.fillRect(ox + 8, oy + 8, 1, 1);
      ctx.fillRect(ox + 12, oy + 6, 3, 1); ctx.fillRect(ox + 13, oy + 7, 1, 3);
      break;
    case 'tnt_top':
      ctx.fillStyle = '#c83428';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = '#d4c9b2';
      ctx.fillRect(ox + 2, oy + 2, 12, 12);
      ctx.fillStyle = '#2e2e2e';
      ctx.fillRect(ox + 7, oy + 7, 2, 2);
      break;
    case 'tnt_bottom':
      drawClustered(ctx, ox, oy, ['#9c271d', '#b02f23', '#c2362a', '#cc4033'], 171, 0.72);
      for (let x = 0; x < 16; x += 4) {
        ctx.fillStyle = 'rgba(55,14,10,0.28)';
        ctx.fillRect(ox + x, oy, 1, 16);
      }
      break;
    case 'obsidian':
      drawClustered(ctx, ox, oy, ['#100a1a', '#1b1229', '#271b38', '#382752'], 181, 0.68);
      ctx.fillStyle = '#4c3670';
      [[2, 3, 2, 1], [10, 6, 2, 2], [5, 11, 2, 1], [12, 12, 2, 1]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
      ctx.fillStyle = '#09060f';
      [[6, 2, 2, 2], [3, 8, 2, 2], [11, 10, 2, 1]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
      break;
    case 'glowstone':
      drawClustered(ctx, ox, oy, ['#8c6021', '#b88332', '#e0b04e', '#f5d27a'], 185, 0.65);
      ctx.fillStyle = '#fff5c2';
      [[2, 2, 3, 2], [9, 3, 3, 2], [4, 8, 3, 3], [11, 10, 3, 2], [1, 12, 2, 2]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
      ctx.fillStyle = '#6e4714';
      [[6, 1, 2, 2], [1, 6, 2, 2], [8, 7, 2, 2], [13, 6, 2, 2], [7, 13, 3, 2]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
      break;
    case 'netherrack':
      drawClustered(ctx, ox, oy, ['#4d1e1e', '#632828', '#783432', '#8e403d'], 188, 0.66);
      ctx.fillStyle = '#a34e49';
      [[3, 3, 2, 1], [10, 5, 2, 1], [4, 11, 3, 1]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
      ctx.fillStyle = '#381414';
      [[7, 2, 2, 2], [1, 7, 2, 1], [12, 10, 2, 2]].forEach(([x, y, w, h]) => ctx.fillRect(ox + x, oy + y, w, h));
      break;
    case 'snow':
      drawClustered(ctx, ox, oy, ['#dfeaf2', '#e8f1f8', '#f0f7fc', '#f7fbff'], 191, 0.72);
      break;
    case 'ice':
      ctx.fillStyle = 'rgba(138,196,248,0.78)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = 'rgba(168,216,255,0.65)';
      ctx.fillRect(ox + 1, oy + 1, 14, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(ox + 2, oy + 2, 4, 1);
      ctx.fillRect(ox + 2, oy + 3, 2, 1);
      ctx.fillRect(ox + 1, oy + 4, 1, 2);
      ctx.fillRect(ox + 10, oy + 11, 4, 1);
      ctx.fillRect(ox + 12, oy + 10, 2, 1);
      ctx.fillStyle = 'rgba(104,162,224,0.35)';
      ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox + 15, oy, 1, 16);
      break;
    case 'cactus_side':
      drawClustered(ctx, ox, oy, ['#3e7a24', '#4a8b2d', '#549634', '#5da33a'], 195, 0.72);
      for (let x = 2; x < 16; x += 4) {
        ctx.fillStyle = '#2d5c19';
        ctx.fillRect(ox + x, oy, 1, 16);
        ctx.fillStyle = 'rgba(134,204,84,0.28)';
        ctx.fillRect(ox + x + 1, oy, 1, 16);
      }
      ctx.fillStyle = '#182b0e';
      [[1, 3], [5, 7], [9, 2], [13, 10], [1, 12], [9, 13]].forEach(([x, y]) => ctx.fillRect(ox + x, oy + y, 1, 1));
      break;
    case 'cactus_top':
      drawClustered(ctx, ox, oy, ['#468329', '#529332', '#60a33d'], 197, 0.72);
      ctx.fillStyle = '#2e5d1a';
      ctx.fillRect(ox + 1, oy + 1, 14, 1); ctx.fillRect(ox + 1, oy + 14, 14, 1);
      ctx.fillRect(ox + 1, oy + 1, 1, 14); ctx.fillRect(ox + 14, oy + 1, 1, 14);
      ctx.fillStyle = '#77bd4e';
      ctx.fillRect(ox + 4, oy + 4, 8, 8);
      ctx.fillStyle = '#529332';
      ctx.fillRect(ox + 6, oy + 6, 4, 4);
      break;
    case 'gold_block':
      drawClustered(ctx, ox, oy, ['#dfa924', '#ecc033', '#f5d14c', '#fae072'], 201, 0.74);
      ctx.fillStyle = '#b57f12';
      ctx.fillRect(ox, oy, 16, 1); ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16); ctx.fillRect(ox + 15, oy, 1, 16);
      ctx.fillStyle = '#fff5b0';
      ctx.fillRect(ox + 1, oy + 1, 14, 1); ctx.fillRect(ox + 1, oy + 1, 1, 14);
      ctx.fillRect(ox + 3, oy + 3, 4, 1); ctx.fillRect(ox + 3, oy + 4, 2, 1);
      break;
    case 'iron_block':
      drawClustered(ctx, ox, oy, ['#c8cdd2', '#d5d9de', '#dfe3e7', '#eaedf0'], 202, 0.74);
      ctx.fillStyle = '#8e969e';
      ctx.fillRect(ox, oy, 16, 1); ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16); ctx.fillRect(ox + 15, oy, 1, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 1, oy + 1, 14, 1); ctx.fillRect(ox + 1, oy + 1, 1, 14);
      ctx.fillRect(ox + 3, oy + 3, 4, 1);
      break;
    case 'diamond_block':
      drawClustered(ctx, ox, oy, ['#3dc4c4', '#50d8d6', '#67e8e4', '#8bf5f0'], 203, 0.72);
      ctx.fillStyle = '#1b9498';
      ctx.fillRect(ox, oy, 16, 1); ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16); ctx.fillRect(ox + 15, oy, 1, 16);
      ctx.fillStyle = '#d4fffc';
      ctx.fillRect(ox + 1, oy + 1, 14, 1); ctx.fillRect(ox + 1, oy + 1, 1, 14);
      ctx.fillRect(ox + 3, oy + 3, 4, 1); ctx.fillRect(ox + 3, oy + 4, 2, 1);
      break;
    case 'wool_white': drawClustered(ctx, ox, oy, ['#dedede', '#e8e8e8', '#f0f0f0', '#f6f6f6'], 210, 0.72); break;
    case 'wool_red': drawClustered(ctx, ox, oy, ['#9c2822', '#b0312b', '#c23a33', '#cc443d'], 211, 0.72); break;
    case 'wool_blue': drawClustered(ctx, ox, oy, ['#284996', '#3258b0', '#3d66c2', '#4772cf'], 212, 0.72); break;
    case 'wool_green': drawClustered(ctx, ox, oy, ['#3f7529', '#4c8633', '#58943c', '#63a146'], 213, 0.72); break;
    case 'wool_yellow': drawClustered(ctx, ox, oy, ['#d4ad22', '#e3bc2c', '#f0cb3a', '#f7d952'], 214, 0.72); break;
    case 'chest_top':
      drawClustered(ctx, ox, oy, ['#9e6d24', '#ae7b2e', '#bd8837', '#c79340'], 220, 0.72);
      ctx.fillStyle = '#472c10';
      ctx.fillRect(ox, oy, 16, 1); ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16); ctx.fillRect(ox + 15, oy, 1, 16);
      ctx.fillStyle = '#2e1c0a';
      ctx.fillRect(ox + 1, oy + 1, 14, 1); ctx.fillRect(ox + 1, oy + 14, 14, 1);
      ctx.fillRect(ox + 1, oy + 1, 1, 14); ctx.fillRect(ox + 14, oy + 1, 1, 14);
      break;
    case 'chest_side':
      drawClustered(ctx, ox, oy, ['#96651f', '#a67328', '#b58030', '#c08b38'], 221, 0.72);
      ctx.fillStyle = '#472c10';
      ctx.fillRect(ox, oy, 16, 1); ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16); ctx.fillRect(ox + 15, oy, 1, 16);
      ctx.fillStyle = '#331f0b';
      ctx.fillRect(ox, oy + 5, 16, 1);
      break;
    case 'chest_front':
      drawTile(ctx, 'chest_side', ox, oy);
      ctx.fillStyle = '#dde2e6';
      ctx.fillRect(ox + 7, oy + 4, 2, 4);
      ctx.fillStyle = '#6c7278';
      ctx.fillRect(ox + 7, oy + 6, 2, 2);
      break;
    case 'poppy':
      ctx.fillStyle = '#3e8028';
      ctx.fillRect(ox + 7, oy + 9, 2, 7);
      ctx.fillRect(ox + 6, oy + 12, 1, 2);
      ctx.fillRect(ox + 9, oy + 11, 1, 2);
      ctx.fillStyle = '#d92626';
      ctx.fillRect(ox + 5, oy + 5, 6, 4);
      ctx.fillRect(ox + 6, oy + 4, 4, 6);
      ctx.fillStyle = '#241717';
      ctx.fillRect(ox + 7, oy + 6, 2, 2);
      break;
    case 'dandelion':
      ctx.fillStyle = '#438a2b';
      ctx.fillRect(ox + 7, oy + 9, 2, 7);
      ctx.fillStyle = '#f7d52a';
      ctx.fillRect(ox + 5, oy + 5, 6, 4);
      ctx.fillRect(ox + 6, oy + 4, 4, 5);
      ctx.fillStyle = '#ffe96e';
      ctx.fillRect(ox + 7, oy + 6, 2, 2);
      break;
    case 'tall_grass':
      ctx.fillStyle = '#4d922e';
      [[3, 9, 1, 7], [5, 7, 1, 9], [7, 5, 2, 11], [10, 8, 1, 8], [12, 10, 1, 6]].forEach(([x, y, w, h]) => {
        ctx.fillRect(ox + x, oy + y, w, h);
      });
      ctx.fillStyle = '#72bd4b';
      ctx.fillRect(ox + 5, oy + 6, 1, 3);
      ctx.fillRect(ox + 7, oy + 4, 1, 3);
      ctx.fillRect(ox + 10, oy + 7, 1, 2);
      break;
    case 'torch':
      ctx.fillStyle = '#7a522c';
      ctx.fillRect(ox + 7, oy + 6, 2, 10);
      ctx.fillStyle = '#ff9c1a';
      ctx.fillRect(ox + 6, oy + 3, 4, 4);
      ctx.fillStyle = '#fff085';
      ctx.fillRect(ox + 7, oy + 4, 2, 2);
      break;
    default:
      drawNoise(ctx, ox, oy, 0xff00ff, 20, 999);
      break;
  }
}

let cachedAtlas = null;
const thumbnailCache = new Map();

export function createTextureAtlas() {
  if (cachedAtlas) return cachedAtlas;

  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_SIZE;
  canvas.height = ATLAS_ROWS * TILE_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  TILE_NAMES.forEach((name, idx) => {
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    drawTile(ctx, name, col * TILE_SIZE, row * TILE_SIZE);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  cachedAtlas = {
    canvas,
    texture,
    cols: ATLAS_COLS,
    rows: ATLAS_ROWS,
  };
  return cachedAtlas;
}

export function applyCustomTileImages(tileImages) {
  const atlas = createTextureAtlas();
  const ctx = atlas.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let updated = 0;
  for (const [tileName, img] of tileImages.entries()) {
    const idx = tileIndexMap.get(tileName);
    if (idx === undefined) continue;
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    const ox = col * TILE_SIZE;
    const oy = row * TILE_SIZE;
    ctx.clearRect(ox, oy, TILE_SIZE, TILE_SIZE);
    ctx.drawImage(img, ox, oy, TILE_SIZE, TILE_SIZE);
    updated++;
  }
  atlas.texture.needsUpdate = true;
  thumbnailCache.clear();
  return updated;
}

export function resetDefaultAtlas() {
  const atlas = createTextureAtlas();
  const ctx = atlas.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  TILE_NAMES.forEach((name, idx) => {
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    drawTile(ctx, name, col * TILE_SIZE, row * TILE_SIZE);
  });
  atlas.texture.needsUpdate = true;
  thumbnailCache.clear();
}

export function getTileUVs(tileName) {
  const idx = tileIndexMap.get(tileName) ?? 3;
  const col = idx % ATLAS_COLS;
  const row = Math.floor(idx / ATLAS_COLS);
  const pad = 0.0012; // prevents bleeding across neighboring atlas tiles
  const u0 = col / ATLAS_COLS + pad;
  const u1 = (col + 1) / ATLAS_COLS - pad;
  // Flip Y because Canvas top-left is v=1 in Three.js CanvasTexture
  const v1 = 1 - row / ATLAS_ROWS - pad;
  const v0 = 1 - (row + 1) / ATLAS_ROWS + pad;
  return { u0, v0, u1, v1 };
}

export function getTileAtlasRect(tileName) {
  const idx = tileIndexMap.get(tileName) ?? 3;
  const col = idx % ATLAS_COLS;
  const row = Math.floor(idx / ATLAS_COLS);
  const du = 1 / ATLAS_COLS;
  const dv = 1 / ATLAS_ROWS;
  return { u0: col * du, v0: 1 - (row + 1) * dv, du, dv };
}

export function getFaceTileName(blockId, faceName) {
  const def = getBlockDef(blockId);
  const t = def.textures || {};
  if (t.all) return t.all;
  if (faceName === 'top') return t.top || t.side || 'stone';
  if (faceName === 'bottom') return t.bottom || t.side || 'stone';
  if (faceName === 'front' && t.front) return t.front;
  return t.side || t.top || 'stone';
}

function hexToCss(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

export function getBlockThumbnail(blockId) {
  if (thumbnailCache.has(blockId)) return thumbnailCache.get(blockId);
  const atlas = createTextureAtlas();
  const def = getBlockDef(blockId);

  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const tintHex = def.tint || 0;

  if (def.cross) {
    const idx = tileIndexMap.get(getFaceTileName(blockId, 'side')) ?? 3;
    const sx = (idx % ATLAS_COLS) * TILE_SIZE;
    const sy = Math.floor(idx / ATLAS_COLS) * TILE_SIZE;
    ctx.drawImage(atlas.canvas, sx, sy, 16, 16, 6, 4, 36, 36);
    if (tintHex) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = hexToCss(tintHex);
      ctx.globalAlpha = 0.52;
      ctx.fillRect(0, 0, 48, 48);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    const url = c.toDataURL();
    thumbnailCache.set(blockId, url);
    return url;
  }

  const drawFaceIso = (tileName, a, b, c2, d, e, f, darkness) => {
    const idx = tileIndexMap.get(tileName) ?? 3;
    const sx = (idx % ATLAS_COLS) * TILE_SIZE;
    const sy = Math.floor(idx / ATLAS_COLS) * TILE_SIZE;
    ctx.save();
    ctx.transform(a, b, c2, d, e, f);
    ctx.drawImage(atlas.canvas, sx, sy, 16, 16, 0, 0, 16, 16);
    if (tintHex) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = hexToCss(tintHex);
      ctx.fillRect(0, 0, 16, 16);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (darkness > 0) {
      ctx.fillStyle = `rgba(0,0,0,${darkness})`;
      ctx.fillRect(0, 0, 16, 16);
    }
    ctx.restore();
  };

  // Isometric cube projection
  drawFaceIso(getFaceTileName(blockId, 'top'), 1.15, 0.58, -1.15, 0.58, 24, 5, 0);
  drawFaceIso(getFaceTileName(blockId, 'front'), 1.15, 0.58, 0, 1.32, 5.6, 14.3, 0.16);
  drawFaceIso(getFaceTileName(blockId, 'side'), 1.15, -0.58, 0, 1.32, 24, 23.6, 0.34);

  const url = c.toDataURL();
  thumbnailCache.set(blockId, url);
  return url;
}

// Procedural 10-stage pixel-art block breaking crack textures (0..9)
let cachedCracks = null;
export function createCrackTextures() {
  if (cachedCracks) return cachedCracks;
  const crackSeeds = [
    [[7, 7], [8, 8]],
    [[7, 7], [8, 8], [6, 8], [9, 7], [7, 6]],
    [[7, 7], [8, 8], [6, 8], [9, 7], [7, 6], [5, 9], [10, 6], [8, 5], [6, 5]],
    [[7, 7], [8, 8], [6, 8], [9, 7], [5, 9], [10, 6], [4, 10], [11, 5], [7, 4], [8, 10], [9, 11]],
    [[7, 7], [8, 8], [6, 8], [9, 7], [5, 9], [10, 6], [4, 10], [11, 5], [3, 11], [12, 4], [6, 4], [5, 3], [9, 10], [10, 12], [6, 11]],
    [[2, 12], [3, 11], [4, 10], [5, 9], [6, 8], [7, 7], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [7, 5], [6, 4], [5, 2], [9, 9], [10, 11], [11, 13], [4, 6], [2, 7]],
    [[1, 13], [2, 12], [3, 11], [4, 10], [5, 9], [6, 8], [7, 7], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [14, 2], [6, 5], [5, 3], [4, 1], [8, 10], [9, 12], [11, 14], [3, 6], [1, 7], [11, 8], [13, 9], [14, 10]],
    [[1, 13], [2, 12], [3, 11], [4, 10], [5, 9], [6, 8], [7, 7], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [14, 2], [6, 5], [5, 3], [4, 1], [8, 10], [9, 12], [11, 14], [3, 6], [1, 7], [11, 8], [13, 9], [14, 10], [2, 3], [3, 4], [12, 12], [13, 13], [7, 13], [8, 2]],
    [[1, 1], [2, 2], [3, 4], [4, 5], [5, 6], [6, 7], [7, 7], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [14, 2], [1, 13], [2, 12], [3, 11], [4, 10], [5, 9], [9, 9], [10, 11], [11, 13], [12, 14], [2, 7], [4, 7], [11, 8], [13, 9], [7, 2], [7, 4], [7, 11], [8, 13], [3, 14], [14, 6], [13, 12]],
    [[1, 1], [2, 2], [3, 3], [4, 5], [5, 6], [6, 7], [7, 7], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [14, 2], [1, 13], [2, 12], [3, 11], [4, 10], [5, 9], [9, 9], [10, 11], [11, 13], [12, 14], [2, 7], [4, 7], [11, 8], [13, 9], [7, 2], [7, 4], [7, 11], [8, 13], [3, 14], [14, 6], [13, 12], [1, 9], [2, 10], [10, 2], [11, 1], [5, 13], [6, 12], [14, 14], [0, 7]],
  ];

  cachedCracks = crackSeeds.map((pts, stage) => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 16, 16);
    const alpha = 0.45 + stage * 0.05;
    pts.forEach(([x, y]) => {
      ctx.fillStyle = `rgba(10,10,10,${alpha})`;
      ctx.fillRect(x, y, 1, 1);
      if (stage >= 4) {
        ctx.fillStyle = `rgba(255,255,255,${0.12 + stage * 0.015})`;
        ctx.fillRect(Math.min(15, x + 1), y, 1, 1);
      }
      if (stage >= 6) {
        ctx.fillStyle = `rgba(12,12,12,${alpha * 0.85})`;
        ctx.fillRect(x, Math.min(15, y + 1), 1, 1);
      }
    });
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  });
  return cachedCracks;
}

