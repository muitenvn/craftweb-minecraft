// Singleplayer living mobs (Pig, Cow, Sheep, Chicken, Zombie, Creeper) + 3D dropped item pickups
import * as THREE from '../vendor/three/three.module.js';
import { getBlockDef, BLOCK_BY_NAME } from './blocks.js';
import { getItemDef, getItemIdByName, isItemId } from './items.js';
import { getTerrainHeight } from './terrain.js';
import { sound } from './audio.js';

const MOB_CONFIG = {
  pig: { label: 'Lợn', hp: 10, hostile: false, speed: 1.5, drop: 'raw_pork', w: 0.7, h: 0.85, quad: true, body: 0xf09ca8, head: 0xf4adb7 },
  cow: { label: 'Bò', hp: 10, hostile: false, speed: 1.4, drop: 'raw_beef', w: 0.8, h: 1.15, quad: true, body: 0x5c3e2a, head: 0x4b3120 },
  sheep: { label: 'Cừu', hp: 8, hostile: false, speed: 1.45, drop: 'white_wool', w: 0.75, h: 1.0, quad: true, body: 0xecece8, head: 0xd9c5b2 },
  chicken: { label: 'Gà', hp: 4, hostile: false, speed: 1.7, drop: 'raw_chicken', w: 0.45, h: 0.65, quad: false, body: 0xf5f5f2, head: 0xf5f5f2, small: true },
  zombie: { label: 'Zombie', hp: 20, hostile: true, speed: 2.35, drop: 'rotten_flesh', w: 0.6, h: 1.8, quad: false, body: 0x3b8a82, head: 0x5a8c4c, legs: 0x3d488f },
  creeper: { label: 'Creeper', hp: 20, hostile: true, speed: 2.15, drop: 'gunpowder', w: 0.6, h: 1.7, quad: false, body: 0x48a839, head: 0x55bd44, legs: 0x398c2c, creeper: true },
};

function makeMobMesh(type) {
  const cfg = MOB_CONFIG[type];
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: cfg.body });
  const headMat = new THREE.MeshLambertMaterial({ color: cfg.head });
  const legMat = new THREE.MeshLambertMaterial({ color: cfg.legs || cfg.body });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161616 });

  const mats = [bodyMat, headMat, legMat];

  if (cfg.small) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.44), bodyMat);
    body.position.set(0, 0.34, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), headMat);
    head.position.set(0, 0.54, 0.22);
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), new THREE.MeshBasicMaterial({ color: 0xf2a922 }));
    beak.position.set(0, 0.52, 0.38);
    g.add(body, head, beak);
  } else if (cfg.quad) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.96), bodyMat);
    body.position.set(0, 0.62, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), headMat);
    head.position.set(0, 0.88, 0.54);
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat); e1.position.set(-0.1, 0.92, 0.76);
    const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat); e2.position.set(0.1, 0.92, 0.76);
    const legGeo = new THREE.BoxGeometry(0.18, 0.38, 0.18);
    const legs = [[-0.18, -0.32], [0.18, -0.32], [-0.18, 0.32], [0.18, 0.32]].map(([lx, lz]) => {
      const m = new THREE.Mesh(legGeo, legMat);
      m.position.set(lx, 0.19, lz);
      g.add(m);
      return m;
    });
    g.add(body, head, e1, e2);
    g.userData.legs = legs;
  } else {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), headMat);
    head.position.set(0, 1.5, 0);
    const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.04), eyeMat); e1.position.set(-0.11, 1.52, 0.25);
    const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.04), eyeMat); e2.position.set(0.11, 1.52, 0.25);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.68, 0.26), bodyMat);
    torso.position.set(0, 0.94, 0);
    const legGeo = new THREE.BoxGeometry(0.22, 0.62, 0.22);
    const l1 = new THREE.Mesh(legGeo, legMat); l1.position.set(-0.12, 0.31, 0);
    const l2 = new THREE.Mesh(legGeo, legMat); l2.position.set(0.12, 0.31, 0);
    g.add(head, e1, e2, torso, l1, l2);
    if (!cfg.creeper) {
      const armGeo = new THREE.BoxGeometry(0.2, 0.62, 0.2);
      const a1 = new THREE.Mesh(armGeo, headMat); a1.position.set(-0.34, 1.05, 0.24); a1.rotation.x = -Math.PI / 2;
      const a2 = new THREE.Mesh(armGeo, headMat); a2.position.set(0.34, 1.05, 0.24); a2.rotation.x = -Math.PI / 2;
      g.add(a1, a2);
    }
    g.userData.legs = [l1, l2];
  }

  g.userData.mats = mats;
  g.userData.origColors = mats.map((m) => m.color.getHex());
  return g;
}

export class LocalMobSystem {
  constructor(scene, world, particles) {
    this.scene = scene;
    this.world = world;
    this.particles = particles;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.mobs = [];
    this.drops = [];
    this.nextId = 1;
    this.spawnTimer = 0;
  }

  clear() {
    for (const m of this.mobs) this.group.remove(m.mesh);
    for (const d of this.drops) {
      this.group.remove(d.mesh);
      d.mesh.geometry.dispose();
      d.mesh.material.dispose();
    }
    this.mobs = [];
    this.drops = [];
  }

  spawnInitial(seed = 2026) {
    this.clear();
    const passiveTypes = ['pig', 'cow', 'sheep', 'chicken'];
    for (let i = 0; i < 14; i++) {
      const type = passiveTypes[i % passiveTypes.length];
      const ang = (i / 14) * Math.PI * 2;
      const dist = 10 + Math.random() * 24;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const y = getTerrainHeight(Math.floor(x), Math.floor(z), seed) + 1.2;
      if (y > 22) this.spawnMob(type, x, y, z);
    }
  }

  spawnMob(type, x, y, z) {
    const cfg = MOB_CONFIG[type];
    if (!cfg) return;
    const mesh = makeMobMesh(type);
    mesh.position.set(x, y, z);
    this.group.add(mesh);
    this.mobs.push({
      id: this.nextId++,
      type,
      cfg,
      mesh,
      pos: { x, y, z },
      vel: { x: 0, y: 0, z: 0 },
      yaw: Math.random() * Math.PI * 2,
      hp: cfg.hp,
      hurtTimer: 0,
      wanderTimer: Math.random() * 3,
      attackCd: 0,
      phase: Math.random() * 6,
      onGround: false,
      fuseTimer: 0,
    });
  }

  spawnDrop(x, y, z, itemOrBlockName, count = 1) {
    let itemId = getItemIdByName(itemOrBlockName);
    let color = 0xe8c448;
    if (!itemId) {
      const b = BLOCK_BY_NAME.get(itemOrBlockName);
      if (!b || b.id === 0) return;
      itemId = b.id;
      color = b.tint || 0x8ea668;
    } else {
      const def = getItemDef(itemId);
      color = def?.color || (def?.name === 'diamond' ? 0x4ee6df : def?.name === 'apple' ? 0xd92e2e : def?.name === 'coal' ? 0x2a2a2e : 0xe0b56a);
    }
    const geo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const mat = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    this.group.add(mesh);
    this.drops.push({
      mesh,
      itemId,
      name: itemOrBlockName,
      count,
      pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 },
      vel: { x: (Math.random() - 0.5) * 2.2, y: 3.6, z: (Math.random() - 0.5) * 2.2 },
      age: 0,
      phase: Math.random() * 6,
    });
  }

  raycastAttack(origin, dir, maxDist = 4.2, damage = 2, onKill = null) {
    let best = null;
    let bestDist = maxDist;
    for (const m of this.mobs) {
      const cx = m.pos.x;
      const cy = m.pos.y + m.cfg.h * 0.55;
      const cz = m.pos.z;
      const ox = cx - origin.x;
      const oy = cy - origin.y;
      const oz = cz - origin.z;
      const proj = ox * dir.x + oy * dir.y + oz * dir.z;
      if (proj < 0 || proj > bestDist) continue;
      const px = origin.x + dir.x * proj;
      const py = origin.y + dir.y * proj;
      const pz = origin.z + dir.z * proj;
      const d = Math.hypot(px - cx, (py - cy) * 0.72, pz - cz);
      if (d <= Math.max(0.55, m.cfg.w)) {
        best = m;
        bestDist = proj;
      }
    }
    if (!best) return false;

    best.hp -= damage;
    best.hurtTimer = 0.25;
    best.vel.x = dir.x * 5.2;
    best.vel.z = dir.z * 5.2;
    best.vel.y = 4.2;
    sound.playHit();

    if (best.hp <= 0) {
      this.spawnDrop(best.pos.x - 0.5, best.pos.y + 0.3, best.pos.z - 0.5, best.cfg.drop, 1 + (Math.random() > 0.5 ? 1 : 0));
      if (best.type === 'cow') {
        this.spawnDrop(best.pos.x - 0.5, best.pos.y + 0.4, best.pos.z - 0.5, 'leather', 1 + (Math.random() > 0.45 ? 1 : 0));
      } else if (best.type === 'chicken') {
        this.spawnDrop(best.pos.x - 0.5, best.pos.y + 0.4, best.pos.z - 0.5, 'feather', 1 + (Math.random() > 0.5 ? 1 : 0));
      } else if (best.type === 'zombie' && Math.random() < 0.2) {
        this.spawnDrop(best.pos.x - 0.5, best.pos.y + 0.4, best.pos.z - 0.5, 'iron_ingot', 1);
      }
      this.particles.burst(best.pos.x - 0.5, best.pos.y + 0.5, best.pos.z - 0.5, 45, 10);
      this.group.remove(best.mesh);
      this.mobs = this.mobs.filter((x) => x !== best);
      if (onKill) onKill(best);
    }
    return true;
  }

  raycastShearSheep(origin, dir, maxDist = 4.2) {
    for (const m of this.mobs) {
      if (m.type !== 'sheep' || m.sheared) continue;
      const cx = m.pos.x;
      const cy = m.pos.y + m.cfg.h * 0.55;
      const cz = m.pos.z;
      const ox = cx - origin.x;
      const oy = cy - origin.y;
      const oz = cz - origin.z;
      const proj = ox * dir.x + oy * dir.y + oz * dir.z;
      if (proj < 0 || proj > maxDist) continue;
      const px = origin.x + dir.x * proj;
      const py = origin.y + dir.y * proj;
      const pz = origin.z + dir.z * proj;
      if (Math.hypot(px - cx, (py - cy) * 0.72, pz - cz) <= 0.85) {
        m.sheared = true;
        this.spawnDrop(m.pos.x - 0.5, m.pos.y + 0.4, m.pos.z - 0.5, 'white_wool', 1 + Math.floor(Math.random() * 2));
        this.particles.burst(m.pos.x - 0.5, m.pos.y + 0.5, m.pos.z - 0.5, 35, 8);
        return true;
      }
    }
    return false;
  }

  update(dt, player, isNight, isSurvival, onPlayerDamage, onPickup, onExplode) {
    // Spawn hostile mobs at night
    this.spawnTimer += dt;
    if (isNight && isSurvival && this.spawnTimer > 5.5 && this.mobs.filter((m) => m.cfg.hostile).length < 6) {
      this.spawnTimer = 0;
      const ang = Math.random() * Math.PI * 2;
      const sx = player.pos.x + Math.cos(ang) * 18;
      const sz = player.pos.z + Math.sin(ang) * 18;
      const sy = Math.floor(player.pos.y) + 2;
      if (!this.world.isSolid(sx, sy, sz)) {
        this.spawnMob(Math.random() > 0.35 ? 'zombie' : 'creeper', sx, sy, sz);
      }
    }

    // Update mobs
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.hurtTimer > 0) {
        m.hurtTimer -= dt;
        m.mesh.userData.mats.forEach((mat) => mat.color.setHex(0xff5555));
      } else {
        m.mesh.userData.mats.forEach((mat, idx) => mat.color.setHex(m.mesh.userData.origColors[idx]));
      }
      if (m.attackCd > 0) m.attackCd -= dt;

      const dx = player.pos.x - m.pos.x;
      const dz = player.pos.z - m.pos.z;
      const dist = Math.hypot(dx, dz);

      // Despawn hostile mobs far away or during bright day
      if (m.cfg.hostile && (!isNight || !isSurvival) && Math.random() < dt * 0.2) {
        this.group.remove(m.mesh);
        this.mobs.splice(i, 1);
        continue;
      }

      if (m.cfg.hostile && isSurvival && dist < 18) {
        m.yaw = Math.atan2(dx, dz);
        m.vel.x += ((dx / Math.max(dist, 0.01)) * m.cfg.speed - m.vel.x) * Math.min(1, dt * 4);
        m.vel.z += ((dz / Math.max(dist, 0.01)) * m.cfg.speed - m.vel.z) * Math.min(1, dt * 4);

        if (m.cfg.creeper) {
          if (dist < 2.6) {
            m.fuseTimer += dt;
            if (m.fuseTimer > 1.35) {
              sound.playExplode();
              if (onExplode) onExplode(m.pos.x, m.pos.y, m.pos.z);
              this.group.remove(m.mesh);
              this.mobs.splice(i, 1);
              continue;
            }
          } else {
            m.fuseTimer = Math.max(0, m.fuseTimer - dt);
          }
        } else if (dist < 1.65 && m.attackCd <= 0) {
          m.attackCd = 1.1;
          if (onPlayerDamage) onPlayerDamage(3, dx, dz);
        }
      } else {
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2 + Math.random() * 4;
          if (Math.random() < 0.35) {
            m.vel.x *= 0.2; m.vel.z *= 0.2;
          } else {
            m.yaw = Math.random() * Math.PI * 2;
          }
        }
        m.vel.x += (Math.sin(m.yaw) * m.cfg.speed * 0.65 - m.vel.x) * Math.min(1, dt * 3);
        m.vel.z += (Math.cos(m.yaw) * m.cfg.speed * 0.65 - m.vel.z) * Math.min(1, dt * 3);
      }

      // Gravity & simple solid collision + hop up 1-block ledge
      m.vel.y -= 22 * dt;
      const nx = m.pos.x + m.vel.x * dt;
      const nz = m.pos.z + m.vel.z * dt;
      if (this.world.isSolid(nx, m.pos.y + 0.1, nz)) {
        if (!this.world.isSolid(nx, m.pos.y + 1.15, nz) && m.onGround) {
          m.vel.y = 7.2;
          m.onGround = false;
        } else {
          m.yaw += Math.PI * 0.65;
          m.vel.x *= -0.4;
          m.vel.z *= -0.4;
        }
      } else {
        m.pos.x = nx;
        m.pos.z = nz;
      }

      const ny = m.pos.y + m.vel.y * dt;
      if (this.world.isSolid(m.pos.x, ny, m.pos.z)) {
        if (m.vel.y < 0) {
          m.pos.y = Math.floor(ny) + 1;
          m.onGround = true;
        }
        m.vel.y = 0;
      } else {
        m.pos.y = ny;
        m.onGround = false;
      }

      if (m.pos.y < -15) {
        this.group.remove(m.mesh);
        this.mobs.splice(i, 1);
        continue;
      }

      m.mesh.position.set(m.pos.x, m.pos.y, m.pos.z);
      m.mesh.rotation.y = m.yaw;
      if (m.cfg.creeper && m.fuseTimer > 0) {
        const pulse = 1 + Math.sin(m.fuseTimer * 28) * 0.14;
        m.mesh.scale.setScalar(pulse);
      } else {
        m.mesh.scale.setScalar(1);
      }
      const legs = m.mesh.userData.legs;
      if (legs && Math.hypot(m.vel.x, m.vel.z) > 0.35) {
        m.phase += dt * 9;
        const sw = Math.sin(m.phase) * 0.5;
        if (legs.length === 2) {
          legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
        } else if (legs.length === 4) {
          legs[0].rotation.x = sw; legs[3].rotation.x = sw;
          legs[1].rotation.x = -sw; legs[2].rotation.x = -sw;
        }
      }
    }

    // Update dropped item cubes & magnetic pickup
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.phase += dt * 3;
      if (d.age > 90) {
        this.group.remove(d.mesh);
        this.drops.splice(i, 1);
        continue;
      }

      d.vel.y -= 16 * dt;
      const ny = d.pos.y + d.vel.y * dt;
      if (this.world.isSolid(d.pos.x, ny - 0.15, d.pos.z)) {
        d.pos.y = Math.floor(ny - 0.15) + 1.18;
        d.vel.y = 0;
        d.vel.x *= 0.78;
        d.vel.z *= 0.78;
      } else {
        d.pos.x += d.vel.x * dt;
        d.pos.y = ny;
        d.pos.z += d.vel.z * dt;
      }

      const pdx = player.pos.x - d.pos.x;
      const pdy = (player.pos.y + 0.9) - d.pos.y;
      const pdz = player.pos.z - d.pos.z;
      const pdist = Math.hypot(pdx, pdy, pdz);
      if (d.age > 0.35 && pdist < 2.6) {
        d.pos.x += pdx * Math.min(1, dt * 8);
        d.pos.y += pdy * Math.min(1, dt * 8);
        d.pos.z += pdz * Math.min(1, dt * 8);
      }
      if (d.age > 0.3 && pdist < 0.95) {
        sound.playPickup();
        if (onPickup) onPickup(d.itemId, d.name, d.count);
        this.group.remove(d.mesh);
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
        this.drops.splice(i, 1);
        continue;
      }

      d.mesh.position.set(d.pos.x, d.pos.y + Math.sin(d.phase) * 0.08, d.pos.z);
      d.mesh.rotation.y += dt * 1.9;
    }
  }
}
