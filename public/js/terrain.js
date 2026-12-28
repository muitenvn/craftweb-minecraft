// Deterministic procedural voxel terrain generator for Singleplayer mode

function hash2D(x, z, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function valueNoise2D(x, z, seed) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = smoothstep(x - xi);
  const zf = smoothstep(z - zi);

  const v00 = hash2D(xi, zi, seed);
  const v10 = hash2D(xi + 1, zi, seed);
  const v01 = hash2D(xi, zi + 1, seed);
  const v11 = hash2D(xi + 1, zi + 1, seed);

  const x0 = v00 + (v10 - v00) * xf;
  const x1 = v01 + (v11 - v01) * xf;
  return x0 + (x1 - x0) * zf;
}

function fbm2D(x, z, seed, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += valueNoise2D(x * freq, z * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return value / norm;
}

export const SEA_LEVEL = 22;
export const SINGLEPLAYER_MIN_Y = 0;
export const SINGLEPLAYER_MAX_Y = 64;

export function getTerrainHeight(wx, wz, seed = 2026) {
  const continental = fbm2D(wx / 68, wz / 68, seed, 4);
  const hills = fbm2D(wx / 26, wz / 26, seed + 101, 3);
  const ridge = Math.abs(fbm2D(wx / 42, wz / 42, seed + 303, 2) - 0.5) * 2;
  let h = 16 + continental * 22 + hills * 9 + ridge * 6;
  return Math.max(8, Math.min(54, Math.floor(h)));
}

export function generateSingleplayerChunk(world, cx, cz, seed = 2026) {
  const baseX = cx * 16;
  const baseZ = cz * 16;
  const treeCandidates = [];

  for (let lx = 0; lx < 16; lx++) {
    for (let lz = 0; lz < 16; lz++) {
      const wx = baseX + lx;
      const wz = baseZ + lz;
      const height = getTerrainHeight(wx, wz, seed);
      const biomeNoise = fbm2D(wx / 90, wz / 90, seed + 505, 2);
      const isSnowPeak = height >= 42;
      const isBeach = height <= SEA_LEVEL + 1 && biomeNoise < 0.62;
      const isDesert = biomeNoise < 0.28 && height <= SEA_LEVEL + 8;

      for (let y = 0; y <= Math.max(height, SEA_LEVEL); y++) {
        if (y === 0) {
          world.setBlockRaw(wx, y, wz, 5); // bedrock
        } else if (y > height && y <= SEA_LEVEL) {
          world.setBlockRaw(wx, y, wz, 16); // water
        } else if (y === height) {
          if (isSnowPeak) {
            world.setBlockRaw(wx, y, wz, 51); // snow grass
          } else if (height < SEA_LEVEL) {
            world.setBlockRaw(wx, y, wz, hash2D(wx, wz, seed + 9) > 0.55 ? 7 : 6);
          } else if (isDesert || isBeach) {
            world.setBlockRaw(wx, y, wz, 6); // sand
          } else {
            world.setBlockRaw(wx, y, wz, 1); // grass_block
          }
        } else if (y >= height - 3) {
          world.setBlockRaw(wx, y, wz, isDesert || isBeach ? 6 : 2); // sand or dirt
        } else {
          // Smooth 3D cave tunnels beneath surface (low vertical freq avoids noisy 1-block shards)
          const inCave = y > 2 && y < height - 5 && (
            Math.abs(fbm2D(wx / 22 + y * 0.045, wz / 22 - y * 0.04, seed + 411, 2) - 0.5) < 0.032 &&
            fbm2D(wx / 32, wz / 32 + y * 0.055, seed + 433, 2) > 0.54
          );
          if (inCave) {
            world.setBlockRaw(wx, y, wz, y <= 4 ? 17 : 0); // lava near bedrock or air cave!
            continue;
          }
          // Stone with simple ore veins
          const r = hash2D(wx * 3 + y, wz * 3 - y, seed + 777 + y);
          if (y < 9 && r > 0.991) {
            world.setBlockRaw(wx, y, wz, 22); // diamond_ore
          } else if (y < 15 && r > 0.984) {
            world.setBlockRaw(wx, y, wz, 21); // gold_ore
          } else if (y < 24 && r > 0.97) {
            world.setBlockRaw(wx, y, wz, 20); // iron_ore
          } else if (r > 0.955) {
            world.setBlockRaw(wx, y, wz, 19); // coal_ore
          } else if (y < 6) {
            world.setBlockRaw(wx, y, wz, 38); // deepslate
          } else {
            world.setBlockRaw(wx, y, wz, 3); // stone
          }
        }
      }

      // Flora & trees
      if (height > SEA_LEVEL + 1 && !isSnowPeak) {
        const fh = hash2D(wx, wz, seed + 888);
        if (isDesert) {
          if (lx >= 1 && lx <= 14 && lz >= 1 && lz <= 14 && fh > 0.993) {
            const ch = 2 + Math.floor(hash2D(wx, wz, seed + 889) * 2);
            for (let cy = 1; cy <= ch; cy++) world.setBlockRaw(wx, height + cy, wz, 37);
          }
        } else if (lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13 && fh > 0.986) {
          treeCandidates.push({
            wx,
            wy: height + 1,
            wz,
            birch: hash2D(wx, wz, seed + 901) > 0.65,
            h: 4 + Math.floor(hash2D(wx, wz, seed + 902) * 2),
          });
        } else if (fh > 0.94 && fh <= 0.986) {
          world.setBlockRaw(wx, height + 1, wz, 54); // tall_grass
        } else if (fh > 0.928 && fh <= 0.94) {
          world.setBlockRaw(wx, height + 1, wz, 52); // poppy
        } else if (fh > 0.916 && fh <= 0.928) {
          world.setBlockRaw(wx, height + 1, wz, 53); // dandelion
        }
      }
    }
  }

  // Place trees after terrain so canopies don't overwrite trunks poorly
  for (const t of treeCandidates) {
    const logId = t.birch ? 11 : 8;
    const leafId = t.birch ? 13 : 10;
    for (let y = 0; y < t.h; y++) {
      world.setBlockRaw(t.wx, t.wy + y, t.wz, logId);
    }
    const topY = t.wy + t.h - 1;
    for (let dy = -1; dy <= 2; dy++) {
      const r = dy >= 1 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (Math.abs(dx) === r && Math.abs(dz) === r && (dy === 2 || (dy === -1 && hash2D(dx + t.wx, dz + t.wz, seed + 99) > 0.45))) {
            continue;
          }
          if (dx === 0 && dz === 0 && dy < 1) continue;
          if (world.getBlock(t.wx + dx, topY + dy, t.wz + dz) === 0) {
            world.setBlockRaw(t.wx + dx, topY + dy, t.wz + dz, leafId);
          }
        }
      }
    }
  }
}

// Build a charming starter cottage right near spawn so the world feels welcoming immediately
export function buildStarterHouse(world, cx, cz, seed = 2026) {
  const groundY = getTerrainHeight(cx, cz, seed);
  if (groundY < SEA_LEVEL + 1) return groundY;
  const baseY = groundY;

  // Flatten foundation
  for (let dx = -3; dx <= 3; dx++) {
    for (let dz = -3; dz <= 3; dz++) {
      for (let y = baseY - 2; y <= baseY; y++) {
        world.setBlockRaw(cx + dx, y, cz + dz, y === baseY ? 9 : 4);
      }
      for (let y = baseY + 1; y <= baseY + 6; y++) {
        world.setBlockRaw(cx + dx, y, cz + dz, 0);
      }
    }
  }

  // Walls
  for (let y = 1; y <= 3; y++) {
    for (let d = -3; d <= 3; d++) {
      const isCorner = Math.abs(d) === 3;
      const mat = isCorner ? 8 : 9;
      world.setBlockRaw(cx + d, baseY + y, cz - 3, mat);
      world.setBlockRaw(cx + d, baseY + y, cz + 3, mat);
      world.setBlockRaw(cx - 3, baseY + y, cz + d, mat);
      world.setBlockRaw(cx + 3, baseY + y, cz + d, mat);
    }
  }

  // Windows & door
  world.setBlockRaw(cx, baseY + 1, cz + 3, 0);
  world.setBlockRaw(cx, baseY + 2, cz + 3, 0);
  world.setBlockRaw(cx - 3, baseY + 2, cz, 18);
  world.setBlockRaw(cx + 3, baseY + 2, cz, 18);
  world.setBlockRaw(cx, baseY + 2, cz - 3, 18);

  // Fill gable walls on left/right sides so no gap shows beneath the pitched roof
  for (let step = 0; step <= 2; step++) {
    for (let dz = -2 + step; dz <= 2 - step; dz++) {
      world.setBlockRaw(cx - 3, baseY + 4 + step, cz + dz, 9);
      world.setBlockRaw(cx + 3, baseY + 4 + step, cz + dz, 9);
    }
  }

  // Cozy pitched brick roof with clean 1-block eaves sitting flush on top of walls
  for (let step = 0; step <= 3; step++) {
    for (let dx = -3; dx <= 3; dx++) {
      const mat = step === 3 ? 8 : 24;
      world.setBlockRaw(cx + dx, baseY + 4 + step, cz - 3 + step, mat);
      world.setBlockRaw(cx + dx, baseY + 4 + step, cz + 3 - step, mat);
    }
  }

  // Interior starter props
  world.setBlockRaw(cx - 2, baseY + 1, cz - 2, 26); // crafting table
  world.setBlockRaw(cx - 1, baseY + 1, cz - 2, 27); // furnace
  world.setBlockRaw(cx + 2, baseY + 1, cz - 2, 50); // chest
  world.setBlockRaw(cx + 2, baseY + 1, cz + 2, 55); // torch
  world.setBlockRaw(cx - 2, baseY + 1, cz + 2, 55); // torch
  world.setBlockRaw(cx, baseY + 3, cz, 31); // glowstone ceiling lamp

  return baseY;
}
