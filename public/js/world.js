// Voxel World storing 16x16x16 sections with AO-aware Greedy Meshing & tiled texture atlas
import * as THREE from '../vendor/three/three.module.js';
import { getBlockDef } from './blocks.js';
import { createTextureAtlas, getFaceTileName, getTileAtlasRect, getTileUVs } from './textures.js';

export const SECTION_SIZE = 16;

function attachAtlasTilingShader(mat) {
  mat.customProgramCacheKey = () => 'craftweb-atlas-tile-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <uv_pars_vertex>', '#include <uv_pars_vertex>\nattribute vec4 aTileRect;\nvarying vec4 vTileRect;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTileRect = aTileRect;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nvarying vec4 vTileRect;')
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 cwUv = vTileRect.z > 0.0 ? (vTileRect.xy + (0.004 + 0.992 * fract(vMapUv)) * vTileRect.zw) : vMapUv;
          vec4 sampledDiffuseColor = texture2D( map, cwUv );
          diffuseColor *= sampledDiffuseColor;
        #endif`
      );
  };
  return mat;
}

// 6 cube faces with outward normals, vertex order (CCW), and greedy slice axes
const FACES = [
  {
    name: 'top',
    dir: [0, 1, 0],
    axis: 1, uAxis: 0, vAxis: 2,
    shade: 1.0,
    corners: [
      { pos: [0, 1, 1], uv: [0, 0] },
      { pos: [1, 1, 1], uv: [1, 0] },
      { pos: [1, 1, 0], uv: [1, 1] },
      { pos: [0, 1, 0], uv: [0, 1] },
    ],
  },
  {
    name: 'bottom',
    dir: [0, -1, 0],
    shade: 0.56,
    corners: [
      { pos: [0, 0, 0], uv: [0, 0] },
      { pos: [1, 0, 0], uv: [1, 0] },
      { pos: [1, 0, 1], uv: [1, 1] },
      { pos: [0, 0, 1], uv: [0, 1] },
    ],
  },
  {
    name: 'front',
    dir: [0, 0, 1],
    shade: 0.86,
    corners: [
      { pos: [0, 0, 1], uv: [0, 0] },
      { pos: [1, 0, 1], uv: [1, 0] },
      { pos: [1, 1, 1], uv: [1, 1] },
      { pos: [0, 1, 1], uv: [0, 1] },
    ],
  },
  {
    name: 'back',
    dir: [0, 0, -1],
    shade: 0.84,
    corners: [
      { pos: [1, 0, 0], uv: [0, 0] },
      { pos: [0, 0, 0], uv: [1, 0] },
      { pos: [0, 1, 0], uv: [1, 1] },
      { pos: [1, 1, 0], uv: [0, 1] },
    ],
  },
  {
    name: 'right',
    dir: [1, 0, 0],
    shade: 0.74,
    corners: [
      { pos: [1, 0, 1], uv: [0, 0] },
      { pos: [1, 0, 0], uv: [1, 0] },
      { pos: [1, 1, 0], uv: [1, 1] },
      { pos: [1, 1, 1], uv: [0, 1] },
    ],
  },
  {
    name: 'left',
    dir: [-1, 0, 0],
    shade: 0.72,
    corners: [
      { pos: [0, 0, 0], uv: [0, 0] },
      { pos: [0, 0, 1], uv: [1, 0] },
      { pos: [0, 1, 1], uv: [1, 1] },
      { pos: [0, 1, 0], uv: [0, 1] },
    ],
  },
];

function sectionKey(sx, sy, sz) {
  return `${sx},${sy},${sz}`;
}

export class VoxelWorld {
  constructor(scene) {
    this.scene = scene;
    this.sections = new Map();
    this.meshes = new Map(); // key -> { opaque, trans }
    this.dirtySections = new Set();
    this.group = new THREE.Group();
    this.scene.add(this.group);

    const atlas = createTextureAtlas();
    // Solid terrain WITHOUT alphaTest enables GPU early-Z rejection (huge mobile FPS boost)
    this.opaqueMat = attachAtlasTilingShader(new THREE.MeshLambertMaterial({
      map: atlas.texture,
      vertexColors: true,
      side: THREE.FrontSide,
    }));
    this.cutoutMat = attachAtlasTilingShader(new THREE.MeshLambertMaterial({
      map: atlas.texture,
      vertexColors: true,
      alphaTest: 0.45,
      side: THREE.FrontSide,
    }));
    this.cutoutCrossMat = new THREE.MeshLambertMaterial({
      map: atlas.texture,
      vertexColors: true,
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    });
    this.transMat = attachAtlasTilingShader(new THREE.MeshLambertMaterial({
      map: atlas.texture,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));

    this.useAO = true;
    this.triangleCount = 0;
  }

  markAllDirty() {
    for (const key of this.sections.keys()) {
      this.dirtySections.add(key);
    }
  }

  clear() {
    for (const entry of this.meshes.values()) {
      for (const m of entry) {
        this.group.remove(m);
        m.geometry.dispose();
      }
    }
    this.meshes.clear();
    this.sections.clear();
    this.dirtySections.clear();
    this.triangleCount = 0;
  }

  ensureSection(sx, sy, sz) {
    const key = sectionKey(sx, sy, sz);
    let data = this.sections.get(key);
    if (!data) {
      data = new Uint16Array(SECTION_SIZE * SECTION_SIZE * SECTION_SIZE);
      this.sections.set(key, data);
    }
    return data;
  }

  getBlock(wx, wy, wz) {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    const sx = Math.floor(ix / 16);
    const sy = Math.floor(iy / 16);
    const sz = Math.floor(iz / 16);
    const sec = this.sections.get(sectionKey(sx, sy, sz));
    if (!sec) return 0;
    const lx = ((ix % 16) + 16) % 16;
    const ly = ((iy % 16) + 16) % 16;
    const lz = ((iz % 16) + 16) % 16;
    return sec[(ly << 8) | (lz << 4) | lx];
  }

  isSolid(wx, wy, wz) {
    return Boolean(getBlockDef(this.getBlock(wx, wy, wz)).solid);
  }

  isOpaque(wx, wy, wz) {
    return Boolean(getBlockDef(this.getBlock(wx, wy, wz)).opaque);
  }

  setBlockRaw(wx, wy, wz, id) {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    const sx = Math.floor(ix / 16);
    const sy = Math.floor(iy / 16);
    const sz = Math.floor(iz / 16);
    const sec = this.ensureSection(sx, sy, sz);
    const lx = ((ix % 16) + 16) % 16;
    const ly = ((iy % 16) + 16) % 16;
    const lz = ((iz % 16) + 16) % 16;
    sec[(ly << 8) | (lz << 4) | lx] = id;
  }

  setBlock(wx, wy, wz, id) {
    const ix = Math.floor(wx);
    const iy = Math.floor(wy);
    const iz = Math.floor(wz);
    const prev = this.getBlock(ix, iy, iz);
    if (prev === id) return false;

    this.setBlockRaw(ix, iy, iz, id);
    this.markDirtyAround(ix, iy, iz);
    return true;
  }

  markSectionDirty(sx, sy, sz) {
    const key = sectionKey(sx, sy, sz);
    if (this.sections.has(key)) {
      this.dirtySections.add(key);
    }
  }

  markDirtyAround(wx, wy, wz) {
    const sx = Math.floor(wx / 16);
    const sy = Math.floor(wy / 16);
    const sz = Math.floor(wz / 16);
    const lx = ((wx % 16) + 16) % 16;
    const ly = ((wy % 16) + 16) % 16;
    const lz = ((wz % 16) + 16) % 16;
    this.markSectionDirty(sx, sy, sz);
    if (lx === 0) this.markSectionDirty(sx - 1, sy, sz);
    if (lx === 15) this.markSectionDirty(sx + 1, sy, sz);
    if (ly === 0) this.markSectionDirty(sx, sy - 1, sz);
    if (ly === 15) this.markSectionDirty(sx, sy + 1, sz);
    if (lz === 0) this.markSectionDirty(sx, sy, sz - 1);
    if (lz === 15) this.markSectionDirty(sx, sy, sz + 1);
  }

  setSectionData(sx, sy, sz, blockIdArray) {
    const key = sectionKey(sx, sy, sz);
    this.sections.set(key, blockIdArray);
    this.dirtySections.add(key);
    this.markSectionDirty(sx - 1, sy, sz);
    this.markSectionDirty(sx + 1, sy, sz);
    this.markSectionDirty(sx, sy - 1, sz);
    this.markSectionDirty(sx, sy + 1, sz);
    this.markSectionDirty(sx, sy, sz - 1);
    this.markSectionDirty(sx, sy, sz + 1);
  }

  unloadChunkColumn(cx, cz) {
    const prefix = `${cx},`;
    const suffix = `,${cz}`;
    for (const key of Array.from(this.sections.keys())) {
      if (key.startsWith(prefix) && key.endsWith(suffix)) {
        this.sections.delete(key);
        this.dirtySections.delete(key);
        this.disposeSectionMesh(key);
      }
    }
  }

  disposeSectionMesh(key) {
    const existing = this.meshes.get(key);
    if (existing) {
      for (const m of existing) {
        this.triangleCount -= m.userData.tris || 0;
        this.group.remove(m);
        m.geometry.dispose();
      }
      this.meshes.delete(key);
    }
  }

  rebuildDirty(maxPerFrame = 8, focusPos = null) {
    if (this.dirtySections.size === 0) return;

    let keys = Array.from(this.dirtySections);
    if (focusPos && keys.length > maxPerFrame) {
      const fx = focusPos.x / 16;
      const fy = focusPos.y / 16;
      const fz = focusPos.z / 16;
      keys.sort((a, b) => {
        const [ax, ay, az] = a.split(',').map(Number);
        const [bx, by, bz] = b.split(',').map(Number);
        const da = (ax - fx) ** 2 + (ay - fy) ** 2 + (az - fz) ** 2;
        const db = (bx - fx) ** 2 + (by - fy) ** 2 + (bz - fz) ** 2;
        return da - db;
      });
    }

    const batch = keys.slice(0, maxPerFrame);
    for (const key of batch) {
      this.dirtySections.delete(key);
      const [sx, sy, sz] = key.split(',').map(Number);
      this.buildSectionMesh(sx, sy, sz);
    }
  }

  calcCornerAO(wx, wy, wz, normal, cornerPos) {
    if (!this.useAO) return 1.0;
    const [nx, ny, nz] = normal;
    const dx = cornerPos[0] === 1 ? 1 : -1;
    const dy = cornerPos[1] === 1 ? 1 : -1;
    const dz = cornerPos[2] === 1 ? 1 : -1;

    let side1 = 0;
    let side2 = 0;
    let corner = 0;

    if (ny !== 0) {
      side1 = this.isOpaque(wx + dx, wy + ny, wz) ? 1 : 0;
      side2 = this.isOpaque(wx, wy + ny, wz + dz) ? 1 : 0;
      corner = this.isOpaque(wx + dx, wy + ny, wz + dz) ? 1 : 0;
    } else if (nx !== 0) {
      side1 = this.isOpaque(wx + nx, wy + dy, wz) ? 1 : 0;
      side2 = this.isOpaque(wx + nx, wy, wz + dz) ? 1 : 0;
      corner = this.isOpaque(wx + nx, wy + dy, wz + dz) ? 1 : 0;
    } else {
      side1 = this.isOpaque(wx + dx, wy, wz + nz) ? 1 : 0;
      side2 = this.isOpaque(wx, wy + dy, wz + nz) ? 1 : 0;
      corner = this.isOpaque(wx + dx, wy + dy, wz + nz) ? 1 : 0;
    }

    const occ = (side1 && side2) ? 3 : side1 + side2 + corner;
    return [1.0, 0.91, 0.82, 0.72][occ];
  }

  buildSectionMesh(sx, sy, sz) {
    const key = sectionKey(sx, sy, sz);
    const sec = this.sections.get(key);
    this.disposeSectionMesh(key);
    if (!sec) return;

    const opaque = { pos: [], norm: [], uv: [], col: [], rect: [], idx: [] };
    const cutout = { pos: [], norm: [], uv: [], col: [], rect: [], idx: [] };
    const cross = { pos: [], norm: [], uv: [], col: [], idx: [] };
    const trans = { pos: [], norm: [], uv: [], col: [], rect: [], idx: [] };

    const baseX = sx * 16;
    const baseY = sy * 16;
    const baseZ = sz * 16;

    const pushCrossQuad = (buf, verts, u0, v0, u1, v1, normal, shades, tintHex = 0) => {
      const start = buf.pos.length / 3;
      let tr = 1, tg = 1, tb = 1;
      if (tintHex) {
        tr = Math.pow(((tintHex >> 16) & 255) / 255, 1.35);
        tg = Math.pow(((tintHex >> 8) & 255) / 255, 1.35);
        tb = Math.pow((tintHex & 255) / 255, 1.35);
      }
      for (let i = 0; i < 4; i++) {
        const c = verts[i];
        buf.pos.push(c.x, c.y, c.z);
        buf.norm.push(normal[0], normal[1], normal[2]);
        buf.uv.push(c.u === 0 ? u0 : u1, c.v === 0 ? v0 : v1);
        const s = shades[i];
        buf.col.push(s * tr, s * tg, s * tb);
      }
      buf.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
    };

    const pushTiledQuad = (buf, p0, p1, p2, p3, uSpan, vSpan, normal, shades, tileRect, flipDiag = false, tintHex = 0) => {
      const start = buf.pos.length / 3;
      let tr = 1, tg = 1, tb = 1;
      if (tintHex) {
        tr = Math.pow(((tintHex >> 16) & 255) / 255, 1.35);
        tg = Math.pow(((tintHex >> 8) & 255) / 255, 1.35);
        tb = Math.pow((tintHex & 255) / 255, 1.35);
      }
      const pts = [p0, p1, p2, p3];
      const uvs = [[0, 0], [uSpan, 0], [uSpan, vSpan], [0, vSpan]];
      for (let i = 0; i < 4; i++) {
        buf.pos.push(pts[i][0], pts[i][1], pts[i][2]);
        buf.norm.push(normal[0], normal[1], normal[2]);
        buf.uv.push(uvs[i][0], uvs[i][1]);
        const s = shades[i];
        buf.col.push(s * tr, s * tg, s * tb);
        buf.rect.push(tileRect.u0, tileRect.v0, tileRect.du, tileRect.dv);
      }
      if (flipDiag) {
        buf.idx.push(start + 1, start + 2, start + 3, start + 1, start + 3, start);
      } else {
        buf.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
      }
    };

    const isFaceVisible = (id, def, isLiquid, isLeaves, wx, wy, wz, face) => {
      const [nx, ny, nz] = face.dir;
      if (ny === -1 && wy <= 0) return false;
      const tx = wx + nx;
      const ty = wy + ny;
      const tz = wz + nz;
      if ((nx !== 0 || nz !== 0) && wy < 28) {
        const ncx = Math.floor(tx / 16);
        const ncz = Math.floor(tz / 16);
        if (ncx !== sx || ncz !== sz) {
          if (!this.sections.has(sectionKey(ncx, sy, ncz))) return false;
        }
      }
      const neighborId = this.getBlock(tx, ty, tz);
      if (neighborId === id && (isLiquid || def.transparent || isLeaves)) return false;
      const neighborDef = getBlockDef(neighborId);
      if (neighborDef.opaque) return false;
      if (isLeaves && neighborDef.name?.endsWith('_leaves')) return false;
      return true;
    };

    // Pass 1: Non-cubic blocks (cross flora & partial shapes: slabs, beds, carpets, fences)
    for (let ly = 0; ly < 16; ly++) {
      const wy = baseY + ly;
      for (let lz = 0; lz < 16; lz++) {
        const wz = baseZ + lz;
        for (let lx = 0; lx < 16; lx++) {
          const id = sec[(ly << 8) | (lz << 4) | lx];
          if (id === 0) continue;
          const def = getBlockDef(id);
          const wx = baseX + lx;
          const tint = def.tint || 0;

          if (def.cross) {
            const tile = getFaceTileName(id, 'side');
            const { u0, v0, u1, v1 } = getTileUVs(tile);
            const h = def.name.includes('torch') || def.name.includes('candle') ? 0.72 : 0.92;
            const d0 = 0.14;
            const d1 = 0.86;
            const sh = [0.95, 0.95, 1.0, 1.0];
            pushCrossQuad(cross, [
              { x: wx + d0, y: wy, z: wz + d0, u: 0, v: 0 },
              { x: wx + d1, y: wy, z: wz + d1, u: 1, v: 0 },
              { x: wx + d1, y: wy + h, z: wz + d1, u: 1, v: 1 },
              { x: wx + d0, y: wy + h, z: wz + d0, u: 0, v: 1 },
            ], u0, v0, u1, v1, [0, 1, 0], sh, tint);
            pushCrossQuad(cross, [
              { x: wx + d1, y: wy, z: wz + d0, u: 0, v: 0 },
              { x: wx + d0, y: wy, z: wz + d1, u: 1, v: 0 },
              { x: wx + d0, y: wy + h, z: wz + d1, u: 1, v: 1 },
              { x: wx + d1, y: wy + h, z: wz + d0, u: 0, v: 1 },
            ], u0, v0, u1, v1, [0, 1, 0], sh, tint);
            continue;
          }

          const nm = def.name || '';
          const isSlab = !def.opaque && (nm.endsWith('_slab') || nm.endsWith('_bed'));
          const isCarpet = nm.endsWith('_carpet') || nm.endsWith('_pressure_plate') || nm === 'snow';
          const isFence = nm.endsWith('_fence') || nm.endsWith('_wall') || nm.endsWith('_post');
          if (!isSlab && !isCarpet && !isFence) continue;

          const boxMinX = isFence ? 0.34 : 0;
          const boxMaxX = isFence ? 0.66 : 1;
          const boxMinZ = isFence ? 0.34 : 0;
          const boxMaxZ = isFence ? 0.66 : 1;
          const boxMaxY = isCarpet ? 0.08 : isSlab ? 0.5 : 1;
          const targetBuf = (def.transparent && !def.cutout) ? trans : def.cutout ? cutout : opaque;

          for (const face of FACES) {
            if (face.dir[1] === -1 && wy <= 0) continue;
            const tile = getFaceTileName(id, face.name);
            const rect = getTileAtlasRect(tile);
            const pts = face.corners.map((c) => [
              wx + (c.pos[0] === 0 ? boxMinX : boxMaxX),
              wy + (c.pos[1] === 0 ? 0 : boxMaxY),
              wz + (c.pos[2] === 0 ? boxMinZ : boxMaxZ),
            ]);
            const sh = [face.shade, face.shade, face.shade, face.shade];
            pushTiledQuad(targetBuf, pts[0], pts[1], pts[2], pts[3], 1, 1, face.dir, sh, rect, false, tint);
          }
        }
      }
    }

    // Pass 2: AO-aware 2D Greedy Meshing for all full cubes (opaque, cutout leaves/glass, liquids)
    const bufMap = { opaque, cutout, trans };
    const mask = new Array(256);

    const emitFaceRect = (face, slice, i, j, w, h, cell) => {
      const targetBuf = bufMap[cell.kind];
      const sh = [face.shade * cell.ao, face.shade * cell.ao, face.shade * cell.ao, face.shade * cell.ao];
      const yTop = cell.topDrop > 0 ? 1 - cell.topDrop : 1;
      let p0, p1, p2, p3, uSpan = w, vSpan = h;
      switch (face.name) {
        case 'top': {
          const y = baseY + slice + yTop;
          const x0 = baseX + i, x1 = x0 + w, z0 = baseZ + j, z1 = z0 + h;
          p0 = [x0, y, z1]; p1 = [x1, y, z1]; p2 = [x1, y, z0]; p3 = [x0, y, z0];
          break;
        }
        case 'bottom': {
          const y = baseY + slice;
          const x0 = baseX + i, x1 = x0 + w, z0 = baseZ + j, z1 = z0 + h;
          p0 = [x0, y, z0]; p1 = [x1, y, z0]; p2 = [x1, y, z1]; p3 = [x0, y, z1];
          break;
        }
        case 'front': {
          const z = baseZ + slice + 1;
          const x0 = baseX + i, x1 = x0 + w, y0 = baseY + j, y1 = y0 + (h === 1 ? yTop : h);
          p0 = [x0, y0, z]; p1 = [x1, y0, z]; p2 = [x1, y1, z]; p3 = [x0, y1, z];
          break;
        }
        case 'back': {
          const z = baseZ + slice;
          const x0 = baseX + i, x1 = x0 + w, y0 = baseY + j, y1 = y0 + (h === 1 ? yTop : h);
          p0 = [x1, y0, z]; p1 = [x0, y0, z]; p2 = [x0, y1, z]; p3 = [x1, y1, z];
          break;
        }
        case 'right': {
          const x = baseX + slice + 1;
          const z0 = baseZ + i, z1 = z0 + w, y0 = baseY + j, y1 = y0 + (h === 1 ? yTop : h);
          p0 = [x, y0, z1]; p1 = [x, y0, z0]; p2 = [x, y1, z0]; p3 = [x, y1, z1];
          break;
        }
        default: { // left
          const x = baseX + slice;
          const z0 = baseZ + i, z1 = z0 + w, y0 = baseY + j, y1 = y0 + (h === 1 ? yTop : h);
          p0 = [x, y0, z0]; p1 = [x, y0, z1]; p2 = [x, y1, z1]; p3 = [x, y1, z0];
          break;
        }
      }
      pushTiledQuad(targetBuf, p0, p1, p2, p3, uSpan, vSpan, face.dir, sh, cell.rect, false, cell.tint);
    };

    for (const face of FACES) {
      const isY = face.dir[1] !== 0;
      const isZ = face.dir[2] !== 0;

      for (let slice = 0; slice < 16; slice++) {
        mask.fill(null);
        let anyInSlice = false;

        for (let j = 0; j < 16; j++) {
          for (let i = 0; i < 16; i++) {
            const lx = isY ? i : isZ ? i : slice;
            const ly = isY ? slice : j;
            const lz = isY ? j : isZ ? slice : i;

            const id = sec[(ly << 8) | (lz << 4) | lx];
            if (id === 0) continue;
            const def = getBlockDef(id);
            if (def.cross) continue;
            const nm = def.name || '';
            if ((!def.opaque && (nm.endsWith('_slab') || nm.endsWith('_bed'))) ||
                nm.endsWith('_carpet') || nm.endsWith('_pressure_plate') || nm === 'snow' ||
                nm.endsWith('_fence') || nm.endsWith('_wall') || nm.endsWith('_post')) {
              continue;
            }

            const wx = baseX + lx;
            const wy = baseY + ly;
            const wz = baseZ + lz;
            const isLiquid = Boolean(def.liquid);
            const isLeaves = nm.endsWith('_leaves');
            if (!isFaceVisible(id, def, isLiquid, isLeaves, wx, wy, wz, face)) continue;

            const kind = (isLiquid || (def.transparent && !def.cutout))
              ? 'trans'
              : def.cutout
                ? 'cutout'
                : 'opaque';
            const tile = getFaceTileName(id, face.name);
            const rect = getTileAtlasRect(tile);
            const tint = def.tint || 0;
            const topDrop = isLiquid && this.getBlock(wx, wy + 1, wz) !== id ? 0.14 : 0;

            // Compute exact 4-corner AO
            let ao0 = 1.0, ao1 = 1.0, ao2 = 1.0, ao3 = 1.0;
            if (!isLiquid && !isLeaves) {
              ao0 = this.calcCornerAO(wx, wy, wz, face.dir, face.corners[0].pos);
              ao1 = this.calcCornerAO(wx, wy, wz, face.dir, face.corners[1].pos);
              ao2 = this.calcCornerAO(wx, wy, wz, face.dir, face.corners[2].pos);
              ao3 = this.calcCornerAO(wx, wy, wz, face.dir, face.corners[3].pos);
            }

            // Uniform AO faces go into the greedy merge mask; shaded corner faces emit directly for crisp AO
            if (ao0 === ao1 && ao1 === ao2 && ao2 === ao3 && topDrop === 0) {
              mask[j * 16 + i] = {
                sig: `${kind}|${tile}|${tint}|${ao0}`,
                kind,
                rect,
                tint,
                ao: ao0,
                topDrop: 0,
              };
              anyInSlice = true;
            } else {
              const targetBuf = bufMap[kind];
              const pts = face.corners.map((c) => [
                wx + c.pos[0],
                wy + (c.pos[1] === 0 ? 0 : (isLiquid ? 1 - topDrop : 1)),
                wz + c.pos[2],
              ]);
              const sh = [face.shade * ao0, face.shade * ao1, face.shade * ao2, face.shade * ao3];
              const flip = ao0 + ao2 < ao1 + ao3;
              pushTiledQuad(targetBuf, pts[0], pts[1], pts[2], pts[3], 1, 1, face.dir, sh, rect, flip, tint);
            }
          }
        }

        if (!anyInSlice) continue;

        // Classic 2D greedy rectangle merge across the 16x16 slice
        for (let j = 0; j < 16; j++) {
          for (let i = 0; i < 16; ) {
            const cell = mask[j * 16 + i];
            if (!cell) { i++; continue; }
            let w = 1;
            while (i + w < 16 && mask[j * 16 + i + w]?.sig === cell.sig) w++;
            let h = 1;
            outer: while (j + h < 16) {
              for (let k = 0; k < w; k++) {
                if (mask[(j + h) * 16 + i + k]?.sig !== cell.sig) break outer;
              }
              h++;
            }
            emitFaceRect(face, slice, i, j, w, h, cell);
            for (let dj = 0; dj < h; dj++) {
              for (let di = 0; di < w; di++) {
                mask[(j + dj) * 16 + i + di] = null;
              }
            }
            i += w;
          }
        }
      }
    }

    const built = [];
    const makeMesh = (buf, mat, renderOrder = 0, withRect = true) => {
      if (buf.idx.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.norm, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
      if (withRect) {
        geo.setAttribute('aTileRect', new THREE.Float32BufferAttribute(buf.rect, 4));
      }
      geo.setIndex(buf.idx);
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = renderOrder;
      mesh.userData.tris = buf.idx.length / 3;
      this.triangleCount += mesh.userData.tris;
      this.group.add(mesh);
      built.push(mesh);
    };

    makeMesh(opaque, this.opaqueMat, 0, true);
    makeMesh(cutout, this.cutoutMat, 0, true);
    makeMesh(cross, this.cutoutCrossMat, 1, false);
    makeMesh(trans, this.transMat, 2, true);

    if (built.length > 0) {
      this.meshes.set(key, built);
    }
  }
}

// Fast voxel DDA raycast for crosshair block picking
export function raycastVoxel(world, origin, dir, maxDist = 6) {
  let x = Math.floor(origin.x);
  let y = Math.floor(origin.y);
  let z = Math.floor(origin.z);

  const stepX = dir.x > 0 ? 1 : dir.x < 0 ? -1 : 0;
  const stepY = dir.y > 0 ? 1 : dir.y < 0 ? -1 : 0;
  const stepZ = dir.z > 0 ? 1 : dir.z < 0 ? -1 : 0;

  const tDeltaX = stepX !== 0 ? Math.abs(1 / dir.x) : Infinity;
  const tDeltaY = stepY !== 0 ? Math.abs(1 / dir.y) : Infinity;
  const tDeltaZ = stepZ !== 0 ? Math.abs(1 / dir.z) : Infinity;

  let tMaxX = stepX > 0 ? (x + 1 - origin.x) * tDeltaX : stepX < 0 ? (origin.x - x) * tDeltaX : Infinity;
  let tMaxY = stepY > 0 ? (y + 1 - origin.y) * tDeltaY : stepY < 0 ? (origin.y - y) * tDeltaY : Infinity;
  let tMaxZ = stepZ > 0 ? (z + 1 - origin.z) * tDeltaZ : stepZ < 0 ? (origin.z - z) * tDeltaZ : Infinity;

  let normal = [0, 0, 0];
  let dist = 0;

  for (let i = 0; i < 64 && dist <= maxDist; i++) {
    const id = world.getBlock(x, y, z);
    const def = getBlockDef(id);
    if (id !== 0 && !def.liquid) {
      return { x, y, z, id, normal, dist };
    }
    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      x += stepX;
      dist = tMaxX;
      tMaxX += tDeltaX;
      normal = [-stepX, 0, 0];
    } else if (tMaxY < tMaxZ) {
      y += stepY;
      dist = tMaxY;
      tMaxY += tDeltaY;
      normal = [0, -stepY, 0];
    } else {
      z += stepZ;
      dist = tMaxZ;
      tMaxZ += tDeltaZ;
      normal = [0, 0, -stepZ];
    }
  }
  return null;
}
