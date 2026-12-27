// Simple crisp block-break chip particles
import * as THREE from '../vendor/three/three.module.js';
import { getBlockDef } from './blocks.js';

const COLOR_MAP = {
  grass_block: 0x5ea33c,
  dirt: 0x866043,
  stone: 0x808080,
  cobblestone: 0x767676,
  sand: 0xdcc98e,
  oak_log: 0x6b5130,
  oak_planks: 0xa9824f,
  oak_leaves: 0x4b8f2d,
  birch_log: 0xe0dfd8,
  birch_leaves: 0x6ea64b,
  bricks: 0x9c4534,
  glass: 0xd6f2ff,
  tnt: 0xc83428,
  glowstone: 0xf7cf65,
  obsidian: 0x261a38,
  snow_block: 0xeef5fa,
  ice: 0x8dc7fa,
  gold_block: 0xf2c938,
  diamond_block: 0x54e3dc,
};

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.particles = [];
    this.geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  }

  burst(bx, by, bz, blockId, count = 10) {
    const def = getBlockDef(blockId);
    const hex = COLOR_MAP[def.name] || 0x9a9a9a;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: hex });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.position.set(
        bx + 0.2 + Math.random() * 0.6,
        by + 0.2 + Math.random() * 0.6,
        bz + 0.2 + Math.random() * 0.6
      );
      this.group.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 1.5 + Math.random() * 3.5,
        vz: (Math.random() - 0.5) * 4.5,
        life: 0.45 + Math.random() * 0.25,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      const s = Math.min(1, p.life * 2.5);
      p.mesh.scale.setScalar(s);
    }
  }
}
