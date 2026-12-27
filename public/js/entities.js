// Blocky Minecraft-style player & mob entity renderer with floating nametags
import * as THREE from '../vendor/three/three.module.js';

function createNametagSprite(text, isPlayer = true) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 22px monospace';
  const w = Math.min(244, ctx.measureText(text).width + 24);
  const x = (256 - w) / 2;

  ctx.fillStyle = isPlayer ? 'rgba(0,0,0,0.58)' : 'rgba(0,0,0,0.42)';
  ctx.fillRect(x, 8, w, 32);
  ctx.fillStyle = isPlayer ? '#ffffff' : '#ffe88a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 25);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.2, 0.42, 1);
  return sprite;
}

function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
  }
  const palette = [0x2ea3c8, 0x4ca64c, 0xc9623b, 0x8f5cc4, 0xd49c2a, 0x3b6cc9, 0xc94f7c];
  return palette[Math.abs(h) % palette.length];
}

function buildHumanoidMesh(info) {
  const group = new THREE.Group();
  const isPlayer = info.kind === 'player';
  const mobType = String(info.mobType || '').toLowerCase();

  const skinColor = isPlayer
    ? 0xd8a882
    : mobType.includes('creeper') ? 0x4aa83a
    : mobType.includes('zombie') ? 0x568247
    : mobType.includes('skeleton') ? 0xdadbd4
    : 0xc9a37b;
  const shirtColor = isPlayer
    ? hashColor(info.name || 'player')
    : mobType.includes('creeper') ? 0x3c8f2f
    : mobType.includes('pig') ? 0xeaa0a8
    : mobType.includes('cow') ? 0x5c422c
    : mobType.includes('sheep') ? 0xecece8
    : 0x5f7d99;
  const pantsColor = isPlayer ? 0x374c94 : shirtColor;

  const skinMat = new THREE.MeshLambertMaterial({ color: skinColor });
  const shirtMat = new THREE.MeshLambertMaterial({ color: shirtColor });
  const pantsMat = new THREE.MeshLambertMaterial({ color: pantsColor });

  const isQuad = !isPlayer && /pig|cow|sheep|wolf|chicken|horse/.test(mobType);

  if (isQuad) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.96), shirtMat);
    body.position.set(0, 0.62, 0);
    group.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skinMat);
    head.position.set(0, 0.86, 0.52);
    group.add(head);

    const legGeo = new THREE.BoxGeometry(0.18, 0.38, 0.18);
    [[-0.18, -0.3], [0.18, -0.3], [-0.18, 0.3], [0.18, 0.3]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, pantsMat);
      leg.position.set(lx, 0.19, lz);
      group.add(leg);
    });
  } else {
    // Classic Steve / Creeper / Zombie silhouette
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), skinMat);
    head.position.set(0, 1.55, 0);
    group.add(head);

    // Simple dark eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    const eyeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.04);
    const e1 = new THREE.Mesh(eyeGeo, eyeMat);
    e1.position.set(-0.11, 1.56, 0.25);
    const e2 = new THREE.Mesh(eyeGeo, eyeMat);
    e2.position.set(0.11, 1.56, 0.25);
    group.add(e1, e2);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.26), shirtMat);
    torso.position.set(0, 0.96, 0);
    group.add(torso);

    const armGeo = new THREE.BoxGeometry(0.22, 0.68, 0.22);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.36, 0.98, 0);
    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.36, 0.98, 0);
    if (!mobType.includes('creeper')) {
      group.add(leftArm, rightArm);
    }

    const legGeo = new THREE.BoxGeometry(0.24, 0.66, 0.24);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.13, 0.33, 0);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.13, 0.33, 0);
    group.add(leftLeg, rightLeg);

    group.userData.limbs = { leftArm, rightArm, leftLeg, rightLeg };
  }

  const label = createNametagSprite(info.name || info.mobType || 'entity', isPlayer);
  label.position.set(0, isQuad ? 1.4 : 2.18, 0);
  group.add(label);

  return group;
}

export class EntityManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.entries = new Map(); // id -> { mesh, targetPos, targetYaw, lastPos }
  }

  clear() {
    for (const entry of this.entries.values()) {
      this.group.remove(entry.mesh);
    }
    this.entries.clear();
  }

  sync(list) {
    const alive = new Set();
    for (const info of list) {
      alive.add(info.id);
      let entry = this.entries.get(info.id);
      if (!entry) {
        const mesh = buildHumanoidMesh(info);
        mesh.position.set(info.x, info.y, info.z);
        this.group.add(mesh);
        entry = {
          mesh,
          targetPos: new THREE.Vector3(info.x, info.y, info.z),
          targetYaw: (info.yaw || 0) + Math.PI,
          phase: Math.random() * Math.PI * 2,
        };
        this.entries.set(info.id, entry);
      } else {
        entry.targetPos.set(info.x, info.y, info.z);
        entry.targetYaw = (info.yaw || 0) + Math.PI;
      }
    }

    for (const [id, entry] of Array.from(this.entries.entries())) {
      if (!alive.has(id)) {
        this.group.remove(entry.mesh);
        this.entries.delete(id);
      }
    }
  }

  update(dt) {
    const lerp = Math.min(1, dt * 10);
    for (const entry of this.entries.values()) {
      const prevX = entry.mesh.position.x;
      const prevZ = entry.mesh.position.z;
      entry.mesh.position.lerp(entry.targetPos, lerp);
      const speed = Math.hypot(entry.mesh.position.x - prevX, entry.mesh.position.z - prevZ) / Math.max(dt, 0.001);
      entry.mesh.rotation.y += (entry.targetYaw - entry.mesh.rotation.y) * lerp;

      const limbs = entry.mesh.userData.limbs;
      if (limbs) {
        if (speed > 0.25) {
          entry.phase += dt * Math.min(14, 5 + speed * 1.4);
          const swing = Math.sin(entry.phase) * 0.55;
          limbs.leftArm.rotation.x = swing;
          limbs.rightArm.rotation.x = -swing;
          limbs.leftLeg.rotation.x = -swing;
          limbs.rightLeg.rotation.x = swing;
        } else {
          limbs.leftArm.rotation.x *= 0.85;
          limbs.rightArm.rotation.x *= 0.85;
          limbs.leftLeg.rotation.x *= 0.85;
          limbs.rightLeg.rotation.x *= 0.85;
        }
      }
    }
  }
}
