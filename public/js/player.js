// First-person Minecraft-faithful player controller:
// AABB collision (0.6x1.8), sneaking ledge guard, smooth eye height drop, sprinting, swimming, flight, fall damage
import { getBlockDef } from './blocks.js';
import { sound } from './audio.js';

export const PLAYER_RADIUS = 0.3;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_EYE_HEIGHT = 1.62;
export const PLAYER_SNEAK_EYE_HEIGHT = 1.27;

export class PlayerController {
  constructor(world) {
    this.world = world;
    this.pos = { x: 0.5, y: 36, z: 0.5 };
    this.vel = { x: 0, y: 0, z: 0 };
    // yaw=0 faces -Z (North), pitch=0 level
    this.yaw = 0;
    this.pitch = 0;
    this.eyeHeight = PLAYER_EYE_HEIGHT;
    this.onGround = false;
    this.flying = false;
    this.canFly = true;
    this.sprinting = false;
    this.sensitivity = 0.0022;
    this.walkPhase = 0;
    this.swingTime = 0;
    this.lastSpaceTime = 0;
    this.fallPeakY = null;
    this.onFallDamage = null;
    this.onVoidFall = null;

    this.keys = {
      forward: false,
      back: false,
      left: false,
      right: false,
      jump: false,
      sneak: false,
      sprint: false,
    };
    this.analogMove = { x: 0, z: 0 }; // x: right (-1..1), z: forward (-1..1)
    this.analogSprint = false;
  }

  reset(x, y, z, yaw = 0, pitch = 0) {
    this.pos = { x, y, z };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = yaw;
    this.pitch = pitch;
    this.onGround = false;
    this.fallPeakY = y;
  }

  isInWater() {
    const id = this.world.getBlock(this.pos.x, this.pos.y + 0.55, this.pos.z);
    return Boolean(getBlockDef(id).liquid);
  }

  collidesAt(x, y, z) {
    const minX = Math.floor(x - PLAYER_RADIUS);
    const maxX = Math.floor(x + PLAYER_RADIUS);
    const minY = Math.floor(y);
    const maxY = Math.floor(y + PLAYER_HEIGHT - 0.01);
    const minZ = Math.floor(z - PLAYER_RADIUS);
    const maxZ = Math.floor(z + PLAYER_RADIUS);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolid(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  // Real Minecraft sneak behavior: prevent walking off ledges while sneaking on ground
  hasGroundSupportAt(x, y, z) {
    const by = Math.floor(y - 0.08);
    const minX = Math.floor(x - PLAYER_RADIUS + 0.04);
    const maxX = Math.floor(x + PLAYER_RADIUS - 0.04);
    const minZ = Math.floor(z - PLAYER_RADIUS + 0.04);
    const maxZ = Math.floor(z + PLAYER_RADIUS - 0.04);
    for (let bx = minX; bx <= maxX; bx++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        if (this.world.isSolid(bx, by, bz)) return true;
      }
    }
    return false;
  }

  intersectsBlock(bx, by, bz) {
    return (
      this.pos.x + PLAYER_RADIUS > bx &&
      this.pos.x - PLAYER_RADIUS < bx + 1 &&
      this.pos.y + PLAYER_HEIGHT > by &&
      this.pos.y < by + 1 &&
      this.pos.z + PLAYER_RADIUS > bz &&
      this.pos.z - PLAYER_RADIUS < bz + 1
    );
  }

  handleMouseDelta(dx, dy) {
    this.yaw -= dx * this.sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch - dy * this.sensitivity));
  }

  getEyePosition() {
    return {
      x: this.pos.x,
      y: this.pos.y + this.eyeHeight,
      z: this.pos.z,
    };
  }

  getLookDirection() {
    const cp = Math.cos(this.pitch);
    return {
      x: -Math.sin(this.yaw) * cp,
      y: Math.sin(this.pitch),
      z: -Math.cos(this.yaw) * cp,
    };
  }

  triggerSwing() {
    this.swingTime = 1.0;
  }

  toggleFlight() {
    if (!this.canFly) return false;
    this.flying = !this.flying;
    this.vel.y = 0;
    this.fallPeakY = this.pos.y;
    return this.flying;
  }

  update(dt, frozen = false) {
    if (this.swingTime > 0) {
      this.swingTime = Math.max(0, this.swingTime - dt * 4.5);
    }

    // Smooth camera eye height interpolation when sneaking
    const targetEye = (this.keys.sneak && !this.flying) ? PLAYER_SNEAK_EYE_HEIGHT : PLAYER_EYE_HEIGHT;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 14);

    if (frozen) return;

    const inWater = this.isInWater();
    let moveFwd = (this.keys.forward ? 1 : 0) - (this.keys.back ? 1 : 0);
    let moveRight = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    if (Math.abs(this.analogMove.x) > 0.01 || Math.abs(this.analogMove.z) > 0.01) {
      moveFwd = this.analogMove.z;
      moveRight = this.analogMove.x;
    }

    let dirX = 0;
    let dirZ = 0;
    const moveMag = Math.hypot(moveFwd, moveRight);
    if (moveMag > 0.01) {
      const clampedMag = Math.min(1, moveMag);
      const fn = (moveFwd / moveMag) * clampedMag;
      const rn = (moveRight / moveMag) * clampedMag;
      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      dirX = -sinY * fn + cosY * rn;
      dirZ = -cosY * fn - sinY * rn;
    }

    // Minecraft Java base movement speeds (blocks/sec): walk 4.32, sprint 5.61, sneak 1.3
    this.sprinting = (this.keys.sprint || this.analogSprint) && moveFwd > 0.25 && !this.keys.sneak;
    const baseSpeed = this.flying ? 10.9 : inWater ? 2.45 : this.keys.sneak ? 1.85 : 4.32;
    const speed = this.sprinting ? (this.flying ? baseSpeed * 1.9 : 5.61) : baseSpeed;

    const accel = this.flying ? 13 : this.onGround ? 18 : inWater ? 8 : 5.5;
    this.vel.x += (dirX * speed - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (dirZ * speed - this.vel.z) * Math.min(1, accel * dt);

    if (this.flying) {
      const vyTarget = ((this.keys.jump ? 1 : 0) - (this.keys.sneak ? 1 : 0)) * (this.sprinting ? 11 : 7.5);
      this.vel.y += (vyTarget - this.vel.y) * Math.min(1, 12 * dt);
      this.onGround = false;
      this.fallPeakY = this.pos.y;
    } else if (inWater) {
      this.fallPeakY = this.pos.y;
      this.vel.y -= 8.0 * dt;
      if (this.keys.jump) this.vel.y = 3.8;
      else if (this.keys.sneak) this.vel.y = -3.4;
      this.vel.y = Math.max(-4.2, Math.min(4.0, this.vel.y));
    } else {
      // Crisp Minecraft Java jump height (~1.25 blocks)
      this.vel.y -= 28.0 * dt;
      if (this.vel.y < -40) this.vel.y = -40;
      if (this.keys.jump && this.onGround) {
        this.vel.y = 8.45;
        this.onGround = false;
        this.fallPeakY = this.pos.y;
        sound.playJump();
      }
    }

    const sneakGuard = this.keys.sneak && this.onGround && !this.flying && !inWater;

    // Axis-by-axis AABB sliding collision (+ sneak ledge prevention)
    const nx = this.pos.x + this.vel.x * dt;
    if (!this.collidesAt(nx, this.pos.y, this.pos.z) && (!sneakGuard || this.hasGroundSupportAt(nx, this.pos.y, this.pos.z))) {
      this.pos.x = nx;
    } else {
      this.vel.x = 0;
    }

    const nz = this.pos.z + this.vel.z * dt;
    if (!this.collidesAt(this.pos.x, this.pos.y, nz) && (!sneakGuard || this.hasGroundSupportAt(this.pos.x, this.pos.y, nz))) {
      this.pos.z = nz;
    } else {
      this.vel.z = 0;
    }

    const wasOnGround = this.onGround;
    const ny = this.pos.y + this.vel.y * dt;
    if (!this.collidesAt(this.pos.x, ny, this.pos.z)) {
      this.pos.y = ny;
      this.onGround = false;
      if (!this.flying && !inWater) {
        if (this.fallPeakY === null || this.pos.y > this.fallPeakY) {
          this.fallPeakY = this.pos.y;
        }
      }
    } else {
      if (this.vel.y < 0) {
        const landingY = Math.floor(ny) + 1;
        if (!wasOnGround && !this.flying && !inWater && this.fallPeakY !== null) {
          const fallDist = this.fallPeakY - landingY;
          if (fallDist > 3.5 && this.onFallDamage) {
            this.onFallDamage(Math.floor(fallDist - 3));
          }
        }
        this.pos.y = landingY;
        this.onGround = true;
        this.fallPeakY = landingY;
      }
      this.vel.y = 0;
    }

    if (this.pos.y < -28 && this.onVoidFall) {
      this.onVoidFall();
    }

    // Walk bob & footstep audio
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && horizSpeed > 0.65) {
      this.walkPhase += dt * (this.sprinting ? 12.6 : this.keys.sneak ? 5.2 : 8.6);
      const belowId = this.world.getBlock(this.pos.x, this.pos.y - 0.15, this.pos.z);
      if (belowId !== 0) {
        sound.playStep(getBlockDef(belowId).sound || 'grass', this.sprinting);
      }
    } else if (!this.onGround) {
      this.walkPhase *= 0.92;
    }
  }
}
