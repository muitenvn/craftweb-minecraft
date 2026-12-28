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

function drawTile(ctx, name, ox, oy) {
  const s = TILE_SIZE;
  ctx.clearRect(ox, oy, s, s);

  switch (name) {
    case 'grass_top':
      drawNoise(ctx, ox, oy, 0x62a840, 22, 11);
      drawSpecks(ctx, ox, oy, shade(0x4a8a2e, -6), 18, 12, 0, 15);
      drawSpecks(ctx, ox, oy, shade(0x7cc452, 8), 14, 13, 0, 15);
      break;
    case 'dirt':
      drawNoise(ctx, ox, oy, 0x866043, 20, 21);
      drawSpecks(ctx, ox, oy, '#6b4a31', 12, 22, 0, 15);
      drawSpecks(ctx, ox, oy, '#9d7555', 8, 23, 0, 15);
      break;
    case 'grass_side':
      drawNoise(ctx, ox, oy, 0x866043, 18, 21);
      drawSpecks(ctx, ox, oy, '#6b4a31', 10, 22, 4, 15);
      for (let x = 0; x < 16; x++) {
        const drop = 2 + Math.floor(hash2(x, 1, 31) * 3);
        for (let y = 0; y < drop; y++) {
          const n = (hash2(x, y, 32) - 0.5) * 28;
          ctx.fillStyle = shade(y === drop - 1 ? 0x4f8e31 : 0x64ac42, n);
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    case 'grass_snow_side':
      drawNoise(ctx, ox, oy, 0x866043, 18, 21);
      for (let x = 0; x < 16; x++) {
        const drop = 3 + Math.floor(hash2(x, 1, 35) * 3);
        for (let y = 0; y < drop; y++) {
          ctx.fillStyle = shade(0xeaf2f7, (hash2(x, y, 36) - 0.5) * 16);
          ctx.fillRect(ox + x, oy + y, 1, 1);
        }
      }
      break;
    case 'stone':
      drawNoise(ctx, ox, oy, 0x808080, 18, 41);
      for (let i = 0; i < 6; i++) {
        const y = Math.floor(hash2(i, 2, 42) * 14);
        const x = Math.floor(hash2(i, 4, 42) * 10);
        const w = 3 + Math.floor(hash2(i, 5, 42) * 5);
        ctx.fillStyle = shade(0x666666, (i % 2) * 12);
        ctx.fillRect(ox + x, oy + y, w, 1);
      }
      break;
    case 'deepslate':
      drawNoise(ctx, ox, oy, 0x484b52, 16, 44);
      for (let y = 0; y < 16; y += 2) {
        ctx.fillStyle = 'rgba(20,22,26,0.28)';
        ctx.fillRect(ox + (y % 4), oy + y, 8, 1);
      }
      break;
    case 'andesite':
      drawNoise(ctx, ox, oy, 0x8c8d8f, 22, 45);
      drawSpecks(ctx, ox, oy, '#6f7173', 14, 46, 0, 15);
      drawSpecks(ctx, ox, oy, '#a9abae', 12, 47, 0, 15);
      break;
    case 'granite':
      drawNoise(ctx, ox, oy, 0x9c6e5b, 22, 48);
      drawSpecks(ctx, ox, oy, '#7b5344', 12, 49, 0, 15);
      drawSpecks(ctx, ox, oy, '#bc8f7b', 10, 50, 0, 15);
      break;
    case 'diorite':
      drawNoise(ctx, ox, oy, 0xcacbc8, 22, 51);
      drawSpecks(ctx, ox, oy, '#8d8f8e', 14, 52, 0, 15);
      drawSpecks(ctx, ox, oy, '#e4e6e3', 12, 53, 0, 15);
      break;
    case 'cobblestone':
    case 'mossy_cobblestone':
      ctx.fillStyle = '#505050';
      ctx.fillRect(ox, oy, 16, 16);
      {
        const rects = [
          [0, 0, 7, 5], [8, 0, 8, 4], [0, 6, 4, 5], [5, 5, 6, 5], [12, 5, 4, 6],
          [0, 12, 6, 4], [7, 11, 5, 5], [13, 12, 3, 4],
        ];
        rects.forEach(([rx, ry, rw, rh], i) => {
          const base = 0x7b7b7b + ((i % 3) - 1) * 0x0b0b0b;
          for (let y = ry; y < ry + rh; y++) {
            for (let x = rx; x < rx + rw; x++) {
              const edge = x === rx || y === ry ? 14 : (x === rx + rw - 1 || y === ry + rh - 1 ? -18 : 0);
              const n = (hash2(x, y, 61) - 0.5) * 16;
              ctx.fillStyle = shade(base, edge + n);
              ctx.fillRect(ox + x, oy + y, 1, 1);
            }
          }
        });
        if (name === 'mossy_cobblestone') {
          drawSpecks(ctx, ox, oy, '#4d7c32', 22, 62, 0, 15);
          drawSpecks(ctx, ox, oy, '#639a42', 12, 63, 0, 15);
        }
      }
      break;
    case 'bedrock':
      drawNoise(ctx, ox, oy, 0x3b3b3b, 42, 71);
      drawSpecks(ctx, ox, oy, '#1a1a1a', 18, 72, 0, 15);
      drawSpecks(ctx, ox, oy, '#696969', 10, 73, 0, 15);
      break;
    case 'sand':
      drawNoise(ctx, ox, oy, 0xdcc98e, 16, 81);
      drawSpecks(ctx, ox, oy, '#c7b272', 12, 82, 0, 15);
      drawSpecks(ctx, ox, oy, '#efe0a8', 10, 83, 0, 15);
      break;
    case 'gravel':
      drawNoise(ctx, ox, oy, 0x878381, 32, 91);
      drawSpecks(ctx, ox, oy, '#615d5b', 14, 92, 0, 15);
      drawSpecks(ctx, ox, oy, '#aca7a3', 12, 93, 0, 15);
      break;
    case 'clay':
      drawNoise(ctx, ox, oy, 0x9ea5b2, 16, 94);
      break;
    case 'sandstone_top':
      drawNoise(ctx, ox, oy, 0xd9c78f, 14, 95);
      ctx.strokeStyle = 'rgba(165,142,88,0.45)';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;
    case 'sandstone_side':
      drawNoise(ctx, ox, oy, 0xd9c78f, 12, 96);
      ctx.fillStyle = '#bba468';
      ctx.fillRect(ox, oy + 4, 16, 1);
      ctx.fillRect(ox, oy + 11, 16, 1);
      ctx.fillStyle = '#e7d7a3';
      ctx.fillRect(ox, oy, 16, 3);
      break;
    case 'oak_log':
    case 'spruce_log':
      {
        const base = name === 'spruce_log' ? 0x4b331d : 0x6b5130;
        for (let x = 0; x < 16; x++) {
          const streak = (hash2(x, 0, name === 'spruce_log' ? 105 : 101) - 0.5) * 26;
          for (let y = 0; y < 16; y++) {
            const n = (hash2(x, y, 102) - 0.5) * 14;
            ctx.fillStyle = shade(base, streak + n);
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'oak_log_top':
    case 'spruce_log_top':
    case 'birch_log_top':
      {
        const bark = name === 'spruce_log_top' ? '#432d19' : name === 'birch_log_top' ? '#dcdbd4' : '#654c2c';
        const inner = name === 'spruce_log_top' ? 0x87613d : name === 'birch_log_top' ? 0xcbb688 : 0xb28f58;
        ctx.fillStyle = bark;
        ctx.fillRect(ox, oy, 16, 16);
        for (let y = 1; y < 15; y++) {
          for (let x = 1; x < 15; x++) {
            const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
            const ring = Math.round(d) % 2 === 0 ? -12 : 8;
            ctx.fillStyle = shade(inner, ring + (hash2(x, y, 108) - 0.5) * 10);
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'birch_log':
      drawNoise(ctx, ox, oy, 0xe3e1d9, 14, 111);
      drawSpecks(ctx, ox, oy, '#383632', 14, 112, 1, 14);
      ctx.fillStyle = '#3d3b37';
      ctx.fillRect(ox + 2, oy + 4, 5, 1);
      ctx.fillRect(ox + 9, oy + 10, 5, 2);
      ctx.fillRect(ox + 1, oy + 12, 4, 1);
      break;
    case 'oak_planks':
    case 'birch_planks':
    case 'spruce_planks':
      {
        const base = name === 'birch_planks' ? 0xc8b47b : name === 'spruce_planks' ? 0x735333 : 0xa9824f;
        drawNoise(ctx, ox, oy, base, 14, name.length * 17);
        for (let y = 0; y < 16; y += 4) {
          ctx.fillStyle = shade(base, -34);
          ctx.fillRect(ox, oy + y, 16, 1);
          ctx.fillStyle = shade(base, 14);
          ctx.fillRect(ox, oy + y + 1, 16, 1);
          const joint = ((y / 4) * 7 + 5) % 14 + 1;
          ctx.fillStyle = shade(base, -32);
          ctx.fillRect(ox + joint, oy + y, 1, 4);
        }
      }
      break;
    case 'oak_leaves':
    case 'birch_leaves':
      {
        const base = name === 'birch_leaves' ? 0x6ea64b : 0x4b8f2d;
        const dark = name === 'birch_leaves' ? 0x4d7d30 : 0x31661b;
        const light = name === 'birch_leaves' ? 0x8bc263 : 0x6bb541;
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            const h = hash2(x, y, name === 'birch_leaves' ? 123 : 121);
            if (h < 0.22) continue; // cutout holes like real MC leaves
            ctx.fillStyle = h > 0.72 ? shade(light, (h - 0.72) * 35) : h < 0.45 ? shade(dark, -4) : shade(base, (h - 0.5) * 24);
            ctx.fillRect(ox + x, oy + y, 1, 1);
          }
        }
      }
      break;
    case 'water':
      drawNoise(ctx, ox, oy, 0x2e7de0, 18, 131, 0.72);
      ctx.fillStyle = 'rgba(130, 195, 255, 0.45)';
      ctx.fillRect(ox + 2, oy + 3, 6, 1);
      ctx.fillRect(ox + 8, oy + 9, 5, 1);
      ctx.fillRect(ox + 1, oy + 13, 4, 1);
      break;
    case 'lava':
      drawNoise(ctx, ox, oy, 0xe85a15, 36, 135);
      drawSpecks(ctx, ox, oy, '#ffd23b', 16, 136, 0, 15);
      drawSpecks(ctx, ox, oy, '#9e2306', 10, 137, 0, 15);
      break;
    case 'glass':
      ctx.fillStyle = 'rgba(195, 232, 250, 0.16)';
      ctx.fillRect(ox, oy, 16, 16);
      ctx.fillStyle = 'rgba(218, 244, 255, 0.85)';
      ctx.fillRect(ox, oy, 16, 1);
      ctx.fillRect(ox, oy + 15, 16, 1);
      ctx.fillRect(ox, oy, 1, 16);
      ctx.fillRect(ox + 15, oy, 1, 16);
      // Glint streaks
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(ox + 3, oy + 3, 2, 1);
      ctx.fillRect(ox + 2, oy + 4, 2, 1);
      ctx.fillRect(ox + 10, oy + 11, 2, 1);
      break;
    case 'coal_ore':
    case 'iron_ore':
    case 'gold_ore':
    case 'diamond_ore':
    case 'emerald_ore':
      drawTile(ctx, 'stone', ox, oy);
      {
        const color = {
          coal_ore: '#222224',
          iron_ore: '#d8b091',
          gold_ore: '#f7d23c',
          diamond_ore: '#48e8e0',
          emerald_ore: '#27d95c',
        }[name];
        const pts = [[3, 3], [5, 4], [10, 3], [11, 5], [4, 10], [6, 11], [11, 10], [9, 12], [7, 7]];
        ctx.fillStyle = color;
        pts.forEach(([px, py]) => ctx.fillRect(ox + px, oy + py, 2, 2));
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        if (name !== 'coal_ore') {
          ctx.fillRect(ox + 3, oy + 3, 1, 1);
          ctx.fillRect(ox + 10, oy + 3, 1, 1);
          ctx.fillRect(ox + 4, oy + 10, 1, 1);
        }
      }
      break;
    case 'bricks':
      ctx.fillStyle = '#c5bfb5';
      ctx.fillRect(ox, oy, 16, 16);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        const off = (row % 2) * 4;
        for (let b = -1; b < 3; b++) {
          const x = b * 8 + off;
          for (let dy = 0; dy < 3; dy++) {
            for (let dx = 0; dx < 7; dx++) {
              const px = x + dx;
              if (px < 0 || px >= 16) continue;
              ctx.fillStyle = shade(0x9c4534, (hash2(px, y + dy, 151) - 0.5) * 28);
              ctx.fillRect(ox + px, oy + y + dy, 1, 1);
            }
          }
        }
      }
      break;
    case 'stone_bricks':
      ctx.fillStyle = '#4e4e4e';
      ctx.fillRect(ox, oy, 16, 16);
      for (let row = 0; row < 2; row++) {
        const y = row * 8;
        const off = row * 4;
        for (let b = -1; b < 3; b++) {
          const x = b * 8 + off;
          for (let dy = 0; dy < 7; dy++) {
            for (let dx = 0; dx < 7; dx++) {
              const px = x + dx;
              if (px < 0 || px >= 16) continue;
              const edge = dy === 0 ? 12 : (dy === 6 ? -12 : 0);
              ctx.fillStyle = shade(0x828282, edge + (hash2(px, y + dy, 155) - 0.5) * 16);
              ctx.fillRect(ox + px, oy + y + dy, 1, 1);
            }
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
      drawNoise(ctx, ox, oy, 0xb63024, 18, 171);
      break;
    case 'obsidian':
      drawNoise(ctx, ox, oy, 0x1e162a, 18, 181);
      drawSpecks(ctx, ox, oy, '#3d2a5c', 12, 182, 0, 15);
      drawSpecks(ctx, ox, oy, '#0d0914', 12, 183, 0, 15);
      break;
    case 'glowstone':
      drawNoise(ctx, ox, oy, 0xd8a84b, 36, 185);
      drawSpecks(ctx, ox, oy, '#fff2b0', 22, 186, 0, 15);
      drawSpecks(ctx, ox, oy, '#7f551e', 14, 187, 0, 15);
      break;
    case 'netherrack':
      drawNoise(ctx, ox, oy, 0x763434, 24, 188);
      drawSpecks(ctx, ox, oy, '#521e1e', 14, 189, 0, 15);
      drawSpecks(ctx, ox, oy, '#994a44', 10, 190, 0, 15);
      break;
    case 'snow':
      drawNoise(ctx, ox, oy, 0xeef5fa, 12, 191);
      break;
    case 'ice':
      drawNoise(ctx, ox, oy, 0x8dc7fa, 16, 192, 0.78);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(ox + 2, oy + 2, 4, 1);
      ctx.fillRect(ox + 1, oy + 3, 2, 1);
      ctx.fillRect(ox + 9, oy + 11, 5, 1);
      break;
    case 'cactus_side':
      drawNoise(ctx, ox, oy, 0x4c8a2c, 16, 195);
      for (let x = 2; x < 16; x += 4) {
        ctx.fillStyle = '#33611d';
        ctx.fillRect(ox + x, oy, 1, 16);
      }
      drawSpecks(ctx, ox, oy, '#1b3010', 8, 196, 1, 14);
      break;
    case 'cactus_top':
      drawNoise(ctx, ox, oy, 0x5c9c3a, 16, 197);
      ctx.strokeStyle = '#33611d';
      ctx.strokeRect(ox + 1.5, oy + 1.5, 13, 13);
      break;
    case 'gold_block':
      drawNoise(ctx, ox, oy, 0xf2c938, 16, 201);
      ctx.strokeStyle = '#b98515';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#fff39e';
      ctx.fillRect(ox + 2, oy + 2, 5, 2);
      break;
    case 'iron_block':
      drawNoise(ctx, ox, oy, 0xd8dce0, 12, 202);
      ctx.strokeStyle = '#9aa1a8';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ox + 2, oy + 2, 5, 2);
      break;
    case 'diamond_block':
      drawNoise(ctx, ox, oy, 0x54e3dc, 18, 203);
      ctx.strokeStyle = '#1da5a8';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      ctx.fillStyle = '#c4fffc';
      ctx.fillRect(ox + 2, oy + 2, 5, 2);
      break;
    case 'wool_white': drawNoise(ctx, ox, oy, 0xeaeaea, 16, 210); break;
    case 'wool_red': drawNoise(ctx, ox, oy, 0xb5342d, 18, 211); break;
    case 'wool_blue': drawNoise(ctx, ox, oy, 0x335ab5, 18, 212); break;
    case 'wool_green': drawNoise(ctx, ox, oy, 0x4b8732, 18, 213); break;
    case 'wool_yellow': drawNoise(ctx, ox, oy, 0xe8c435, 18, 214); break;
    case 'chest_top':
      drawNoise(ctx, ox, oy, 0xb88433, 14, 220);
      ctx.strokeStyle = '#472c10';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;
    case 'chest_side':
      drawNoise(ctx, ox, oy, 0xa87528, 14, 221);
      ctx.fillStyle = '#3b240d';
      ctx.fillRect(ox, oy + 5, 16, 1);
      ctx.strokeStyle = '#472c10';
      ctx.strokeRect(ox + 0.5, oy + 0.5, 15, 15);
      break;
    case 'chest_front':
      drawTile(ctx, 'chest_side', ox, oy);
      ctx.fillStyle = '#d4d8dc';
      ctx.fillRect(ox + 7, oy + 4, 2, 4);
      ctx.fillStyle = '#70757a';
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

