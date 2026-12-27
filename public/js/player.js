// First-person voxel player controller with AABB collision, swimming, sprinting, and creative flight
import { getBlockDef } from './blocks.js';
import { sound } from './audio.js';

export const PLAYER_RADIUS = 0.3;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_EYE_HEIGHT = 1.62;

export class PlayerController {
  constructor(world) {
    this.world = world;
    this.pos = { x: 0.5, y: 36, z: 0.5 };
    this.vel = { x: 0, y: 0, z: 0 };
    // yaw=0 faces -Z (North), pitch=0 level
    this.yaw = 0;
    this.pitch = 0;
    this.onGround = false;
    this.flying = false;
    this.canFly = true;
    this.sprinting = false;
    this.sensitivity = 0.0022;
    this.walkPhase = 0;
    this.swingTime = 0;
    this.lastSpaceTime = 0;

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
  }

  isInWater() {
    const id = this.world.getBlock(this.pos.x, this.pos.y + 0.6, this.pos.z);
    return getBlockDef(id).liquid;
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
      y: this.pos.y + PLAYER_EYE_HEIGHT,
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
    return this.flying;
  }

  update(dt, frozen = false) {
    if (this.swingTime > 0) {
      this.swingTime = Math.max(0, this.swingTime - dt * 4.5);
    }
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
      // Forward is (-sinY, -cosY), right is (cosY, -sinY)
      dirX = -sinY * fn + cosY * rn;
      dirZ = -cosY * fn - sinY * rn;
    }

    this.sprinting = (this.keys.sprint || this.analogSprint) && moveFwd > 0.25 && !this.keys.sneak;
    const baseSpeed = this.flying ? 11.5 : inWater ? 3.1 : this.keys.sneak ? 2.6 : 4.9;
    const speed = this.sprinting ? baseSpeed * 1.48 : baseSpeed;

    const accel = this.flying || this.onGround ? 14 : 5;
    this.vel.x += (dirX * speed - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (dirZ * speed - this.vel.z) * Math.min(1, accel * dt);

    if (this.flying) {
      const vyTarget = ((this.keys.jump ? 1 : 0) - (this.keys.sneak ? 1 : 0)) * (this.sprinting ? 11 : 7.5);
      this.vel.y += (vyTarget - this.vel.y) * Math.min(1, 12 * dt);
      this.onGround = false;
    } else if (inWater) {
      this.vel.y -= 9.5 * dt;
      if (this.keys.jump) this.vel.y = 4.2;
      this.vel.y = Math.max(-4.5, Math.min(4.5, this.vel.y));
    } else {
      this.vel.y -= 26.5 * dt;
      if (this.vel.y < -36) this.vel.y = -36;
      if (this.keys.jump && this.onGround) {
        this.vel.y = 8.9;
        this.onGround = false;
        sound.playJump();
      }
    }

    // Move axis by axis for clean sliding collision
    const nx = this.pos.x + this.vel.x * dt;
    if (!this.collidesAt(nx, this.pos.y, this.pos.z)) {
      this.pos.x = nx;
    } else {
      this.vel.x = 0;
    }

    const nz = this.pos.z + this.vel.z * dt;
    if (!this.collidesAt(this.pos.x, this.pos.y, nz)) {
      this.pos.z = nz;
    } else {
      this.vel.z = 0;
    }

    const ny = this.pos.y + this.vel.y * dt;
    if (!this.collidesAt(this.pos.x, ny, this.pos.z)) {
      this.pos.y = ny;
      this.onGround = false;
    } else {
      if (this.vel.y < 0) {
        this.pos.y = Math.floor(ny) + 1;
        this.onGround = true;
      }
      this.vel.y = 0;
    }

    // Walk bob & footstep audio
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && horizSpeed > 0.8) {
      this.walkPhase += dt * (this.sprinting ? 12.5 : 8.8);
      const belowId = this.world.getBlock(this.pos.x, this.pos.y - 0.15, this.pos.z);
      if (belowId !== 0) {
        sound.playStep(getBlockDef(belowId).sound || 'grass', this.sprinting);
      }
    } else if (!this.onGround) {
      this.walkPhase *= 0.92;
    }
  }
}
