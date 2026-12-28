// Real Minecraft Java Edition WebSocket <-> TCP Bridge
// Supports both Offline/Cracked (auth: 'offline') and Microsoft OAuth Device Code (auth: 'microsoft')

import crypto from 'crypto';
import dns from 'dns/promises';
import fs from 'fs';
import os from 'os';
import path from 'path';
import mineflayer from 'mineflayer';
import mc from 'minecraft-protocol';
import { Vec3 } from 'vec3';

const USERNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
const SECTION_SIZE = 16;

export function parseHostPort(rawHost, rawPort) {
  let host = String(rawHost || '').trim();
  host = host.replace(/^(mc|minecraft|tcp):\/\//i, '').replace(/\/.*$/, '');
  let port = Number(rawPort);

  const colonIdx = host.lastIndexOf(':');
  if (colonIdx > 0 && !host.includes(']')) {
    const possiblePort = Number(host.slice(colonIdx + 1));
    if (Number.isInteger(possiblePort) && possiblePort >= 1 && possiblePort <= 65535) {
      host = host.slice(0, colonIdx);
      if (!rawPort) port = possiblePort;
    }
  }

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    port = 25565;
  }

  return { host, port };
}

export async function resolveMinecraftSrv(host, port) {
  // Only look up SRV when default port 25565 is used and host is a domain name
  if (port !== 25565 || !host || host === 'localhost' || /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(':')) {
    return { host, port, srv: false };
  }
  try {
    const records = await dns.resolveSrv(`_minecraft._tcp.${host}`);
    if (Array.isArray(records) && records.length > 0) {
      records.sort((a, b) => (a.priority - b.priority) || (b.weight - a.weight));
      const best = records[0];
      if (best?.name && best?.port) {
        return { host: best.name.replace(/\.$/, ''), port: Number(best.port), srv: true };
      }
    }
  } catch {
    // No SRV record — fall back to host:port
  }
  return { host, port, srv: false };
}

export function validateUsername(name) {
  const clean = String(name || '').trim();
  if (!USERNAME_RE.test(clean)) {
    return {
      ok: false,
      error: 'Tên người chơi crack phải dài 3–16 ký tự và chỉ chứa chữ cái, số hoặc dấu gạch dưới (_).',
    };
  }
  return { ok: true, username: clean };
}

export async function pingMinecraftServer(rawHost, rawPort, version) {
  const parsed = parseHostPort(rawHost, rawPort);
  if (!parsed.host) {
    throw new Error('Vui lòng nhập địa chỉ máy chủ.');
  }

  const { host, port } = await resolveMinecraftSrv(parsed.host, parsed.port);

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Hết thời gian chờ khi ping ${host}:${port}.`));
    }, 6000);

    const opts = { host, port, connectTimeout: 5000 };
    if (version && version !== 'auto') {
      opts.version = version;
    }

    mc.ping(opts, (err, response) => {
      clearTimeout(timer);
      if (err) {
        return reject(new Error(friendlyError(err, host, port)));
      }
      const motd = extractMotdText(response.description);
      resolve({
        online: true,
        host,
        port,
        version: response.version?.name || 'Không rõ',
        protocol: response.version?.protocol ?? null,
        playersOnline: response.players?.online ?? 0,
        playersMax: response.players?.max ?? 0,
        motd,
        latency: response.latency ?? null,
        favicon: typeof response.favicon === 'string' && response.favicon.startsWith('data:image/')
          ? response.favicon
          : null,
      });
    });
  });
}

function extractMotdText(desc) {
  if (!desc) return '';
  if (typeof desc === 'string') return stripColorCodes(desc);
  let out = '';
  if (typeof desc.text === 'string') out += desc.text;
  if (Array.isArray(desc.extra)) {
    for (const part of desc.extra) {
      out += extractMotdText(part);
    }
  }
  return stripColorCodes(out).trim();
}

function stripColorCodes(str) {
  return String(str || '').replace(/\u00a7[0-9a-fk-or]/gi, '');
}

function friendlyError(err, host = '', port = '') {
  const msg = String(err?.message || err || 'Lỗi không xác định');
  const code = err?.code || '';

  if (code === 'ECONNREFUSED' || msg.includes('ECONNREFUSED')) {
    return `Không thể kết nối tới ${host}:${port} (kết nối bị từ chối). Hãy kiểm tra server đang bật, đúng cổng và không bị tường lửa chặn.`;
  }
  if (code === 'ENOTFOUND' || msg.includes('ENOTFOUND')) {
    return `Không tìm thấy tên miền máy chủ "${host}". Hãy kiểm tra lại địa chỉ.`;
  }
  if (code === 'ETIMEDOUT' || msg.includes('timed out') || msg.includes('timeout')) {
    return `Hết thời gian kết nối tới ${host}:${port}. Máy chủ không phản hồi.`;
  }
  if (/failed to verify username|invalid session|unverified/i.test(msg)) {
    return `Máy chủ này bật bản quyền (online-mode=true) nên từ chối tài khoản crack/offline! Hãy chuyển sang đăng nhập "Microsoft" trên màn hình chính hoặc chọn server bật online-mode=false.`;
  }
  if (/does not have a minecraft profile|invalid_grant|xbox|microsoft|token|authorization_declined|expired_token/i.test(msg)) {
    return `Xác thực Microsoft không thành công hoặc đã hết hạn (${msg}). Hãy thử đăng nhập lại bằng mã mới.`;
  }
  if (/outdated client|outdated server|incompatible version/i.test(msg)) {
    return `Phiên bản Minecraft không khớp với máy chủ. Hãy đổi phiên bản trong mục kết nối (ví dụ: 1.20.4, 1.20.1, 1.16.5, 1.12.2, 1.8.9). (${msg})`;
  }
  if (/ECONNRESET/i.test(msg)) {
    return `Kết nối tới ${host}:${port} bị ngắt đột ngột. Có thể server yêu cầu bản quyền hoặc phiên bản không tương thích.`;
  }
  if (/unsupported/i.test(msg) && /version/i.test(msg)) {
    return `Phiên bản giao thức chưa được mineflayer hỗ trợ: ${msg}`;
  }
  return msg;
}

function extractChatReason(reason) {
  if (!reason) return 'Đã ngắt kết nối khỏi máy chủ.';
  if (typeof reason === 'string') {
    try {
      const parsed = JSON.parse(reason);
      return extractMotdText(parsed) || stripColorCodes(reason);
    } catch {
      return stripColorCodes(reason);
    }
  }
  if (reason?.type === 'compound' && reason?.value) {
    // NBT chat component (1.20.3+)
    try {
      return extractNbtText(reason) || JSON.stringify(reason);
    } catch {
      return 'Bị ngắt kết nối khỏi máy chủ.';
    }
  }
  return extractMotdText(reason) || String(reason);
}

function extractNbtText(node) {
  if (!node) return '';
  if (typeof node === 'string') return stripColorCodes(node);
  if (node.type === 'string') return stripColorCodes(node.value);
  if (node.type === 'compound' && node.value) {
    let out = '';
    if (node.value.text) out += extractNbtText(node.value.text);
    if (node.value.translate) out += extractNbtText(node.value.translate);
    if (node.value.extra?.type === 'list' && Array.isArray(node.value.extra.value?.value)) {
      for (const item of node.value.extra.value.value) {
        out += extractNbtText({ type: 'compound', value: item });
      }
    }
    return stripColorCodes(out);
  }
  return '';
}

function encodeSectionRle(paletteIndices) {
  const rle = [];
  if (paletteIndices.length === 0) return rle;
  let cur = paletteIndices[0];
  let count = 1;
  for (let i = 1; i < paletteIndices.length; i++) {
    const v = paletteIndices[i];
    if (v === cur) {
      count++;
    } else {
      rle.push(cur, count);
      cur = v;
      count = 1;
    }
  }
  rle.push(cur, count);
  return rle;
}

export class MinecraftBridgeSession {
  constructor(transport) {
    if (typeof transport === 'function') {
      this.ws = null;
      this.sendFn = transport;
    } else {
      this.ws = transport;
      this.sendFn = null;
    }
    this.bot = null;
    this.closed = false;
    this.sentSections = new Set();
    this.pendingColumns = new Map();
    this.chunkTimer = null;
    this.entityTimer = null;
    this.playerListTimer = null;
    this.lastPos = null;
    this.viewRadiusChunks = 4;
    this.host = '';
    this.port = 25565;
    this.connected = false;
    this.spawned = false;
    this.authMode = 'offline';
    this.authProfilesDir = null;
    this.minY = 0;
    this.maxY = 256;
  }

  send(payload) {
    if (this.closed) return;
    if (this.sendFn) {
      try {
        this.sendFn(payload);
      } catch {
        // ignore callback errors
      }
      return;
    }
    if (!this.ws || this.ws.readyState !== 1) return;
    try {
      this.ws.send(JSON.stringify(payload));
    } catch {
      // ignore send errors on closing socket
    }
  }

  handleClientMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    switch (msg.type) {
      case 'connect':
        this.connect(msg);
        break;
      case 'disconnect':
        this.disconnect('Đã rời máy chủ.');
        break;
      case 'move':
        this.handleMove(msg);
        break;
      case 'chat':
        if (this.bot && this.spawned && typeof msg.text === 'string' && msg.text.trim()) {
          const text = msg.text.trim().slice(0, 256);
          try {
            this.bot.chat(text);
          } catch (err) {
            this.send({ type: 'chat', system: true, text: `Không gửi được tin nhắn: ${err.message}` });
          }
        }
        break;
      case 'dig':
        this.handleDig(msg);
        break;
      case 'stop_dig':
        try {
          this.bot?.stopDigging();
        } catch {
          // ignore
        }
        break;
      case 'place':
        this.handlePlace(msg);
        break;
      case 'slot':
        if (this.bot && Number.isInteger(msg.slot) && msg.slot >= 0 && msg.slot <= 8) {
          try {
            this.bot.setQuickBarSlot(msg.slot);
          } catch {
            // ignore
          }
        }
        break;
      case 'respawn':
        if (this.bot) {
          try {
            this.bot.respawn();
          } catch {
            // ignore
          }
        }
        break;
      case 'set_radius':
        if (Number.isInteger(msg.radius)) {
          this.viewRadiusChunks = Math.max(2, Math.min(7, msg.radius));
          this.enqueueNearbyLoadedColumns();
        }
        break;
      case 'swing':
        try {
          this.bot?.swingArm('right');
        } catch {
          // ignore
        }
        break;
      case 'attack':
        if (this.bot && this.spawned && Number.isFinite(msg.id)) {
          const target = this.bot.entities?.[msg.id];
          if (target) {
            try {
              this.bot.attack(target);
            } catch {
              // ignore
            }
          }
        }
        break;
      case 'use_item':
        if (this.bot && this.spawned) {
          try {
            this.bot.activateItem();
          } catch {
            // ignore
          }
        }
        break;
      case 'drop_item':
        if (this.bot && this.spawned && this.bot.heldItem) {
          try {
            this.bot.tossStack(this.bot.heldItem);
          } catch {
            // ignore
          }
        }
        break;
      case 'ping_keepalive':
        this.send({ type: 'pong_keepalive', ts: msg.ts });
        break;
      default:
        break;
    }
  }

  async connect(msg) {
    this.cleanupBot();

    const authMode = msg.auth === 'microsoft' ? 'microsoft' : 'offline';
    this.authMode = authMode;

    let username = String(msg.username || '').trim();
    if (authMode === 'offline') {
      const userCheck = validateUsername(username);
      if (!userCheck.ok) {
        this.send({ type: 'error', message: userCheck.error });
        return;
      }
      username = userCheck.username;
    } else if (!username) {
      username = `ms_${crypto.randomBytes(4).toString('hex')}`;
    }

    const parsed = parseHostPort(msg.host, msg.port);
    if (!parsed.host) {
      this.send({ type: 'error', message: 'Vui lòng nhập địa chỉ máy chủ Minecraft (IP hoặc domain).' });
      return;
    }

    const resolved = await resolveMinecraftSrv(parsed.host, parsed.port);
    const { host, port } = resolved;
    if (this.closed) return;

    this.host = host;
    this.port = port;
    const version = msg.version && msg.version !== 'auto' ? String(msg.version).trim() : false;

    const authLabel = authMode === 'microsoft'
      ? 'tài khoản Microsoft (OAuth Device Code)'
      : `tài khoản offline "${username}"`;

    this.send({
      type: 'status',
      stage: 'connecting',
      message: resolved.srv
        ? `Đã tìm thấy cổng SRV ${host}:${port}. Đang kết nối bằng ${authLabel}...`
        : `Đang kết nối tới ${host}:${port} bằng ${authLabel}...`,
    });

    const botOpts = {
      host,
      port,
      username,
      version,
      auth: authMode,
      hideErrors: false,
      checkTimeoutInterval: authMode === 'microsoft' ? 120000 : 30000,
      viewDistance: 'short',
    };

    if (authMode === 'microsoft') {
      const dir = path.join(os.tmpdir(), `craftweb-msa-${crypto.randomBytes(8).toString('hex')}`);
      try {
        fs.mkdirSync(dir, { recursive: true });
      } catch {
        // ignore mkdir issues
      }
      this.authProfilesDir = dir;
      botOpts.profilesFolder = dir;
      botOpts.onMsaCode = (data) => {
        if (this.closed) return;
        const userCode = data?.user_code || '';
        const verificationUri = data?.verification_uri || 'https://www.microsoft.com/link';
        this.send({
          type: 'msa_code',
          userCode,
          verificationUri,
          expiresIn: data?.expires_in ?? 900,
          message: data?.message || `Mở ${verificationUri} và nhập mã ${userCode} để đăng nhập Microsoft.`,
        });
      };
    }

    let bot;
    try {
      bot = mineflayer.createBot(botOpts);
    } catch (err) {
      this.send({
        type: 'error',
        message: friendlyError(err, host, port),
      });
      this.cleanupBot();
      return;
    }

    this.bot = bot;
    this.sentSections.clear();
    this.pendingColumns.clear();
    this.connected = false;
    this.spawned = false;

    bot.once('login', () => {
      if (this.bot !== bot) return;
      this.connected = true;
      this.send({
        type: 'status',
        stage: 'login',
        message: authMode === 'microsoft'
          ? `Đã xác thực Microsoft thành công (${bot.username}, ${bot.version || 'auto'}). Đang chờ thế giới...`
          : `Đã xác thực offline thành công (${bot.version || 'auto'}). Đang chờ thế giới...`,
      });
    });

    bot.once('spawn', () => {
      if (this.bot !== bot) return;
      this.spawned = true;
      this.minY = Number.isFinite(bot.game?.minY) ? bot.game.minY : 0;
      this.maxY = this.minY + (Number.isFinite(bot.game?.height) ? bot.game.height : 256);

      // Browser runs responsive player physics and reports position back to server
      try {
        bot.physicsEnabled = false;
      } catch {
        // ignore if unsupported
      }

      const pos = bot.entity.position;
      this.send({
        type: 'joined',
        auth: authMode,
        host: this.host,
        port: this.port,
        username: bot.username,
        version: bot.version || 'unknown',
        gamemode: bot.game?.gameMode || 'survival',
        dimension: bot.game?.dimension || 'overworld',
        minY: this.minY,
        maxY: this.maxY,
        position: { x: pos.x, y: pos.y, z: pos.z },
        yaw: bot.entity.yaw || 0,
        pitch: bot.entity.pitch || 0,
        health: bot.health ?? 20,
        food: bot.food ?? 20,
      });

      this.sendInventory();
      this.sendPlayerList();
      this.enqueueNearbyLoadedColumns();
      this.startLoops();
    });

    bot.on('forcedMove', () => {
      if (this.bot !== bot || !this.spawned || !bot.entity?.position) return;
      const pos = bot.entity.position;
      this.send({
        type: 'teleport',
        position: { x: pos.x, y: pos.y, z: pos.z },
        yaw: bot.entity.yaw || 0,
        pitch: bot.entity.pitch || 0,
      });
      this.enqueueNearbyLoadedColumns();
    });

    bot.on('respawn', () => {
      if (this.bot !== bot) return;
      this.sentSections.clear();
      this.pendingColumns.clear();
      this.minY = Number.isFinite(bot.game?.minY) ? bot.game.minY : 0;
      this.maxY = this.minY + (Number.isFinite(bot.game?.height) ? bot.game.height : 256);
      this.send({
        type: 'dimension_change',
        dimension: bot.game?.dimension || 'overworld',
        minY: this.minY,
        maxY: this.maxY,
      });
      setTimeout(() => this.enqueueNearbyLoadedColumns(), 250);
    });

    bot.on('game', () => {
      if (this.bot !== bot || !this.spawned) return;
      this.send({
        type: 'gamemode',
        gamemode: bot.game?.gameMode || 'survival',
      });
    });

    bot.on('chunkColumnLoad', (point) => {
      if (this.bot !== bot || !point) return;
      const cx = Math.floor(point.x / 16);
      const cz = Math.floor(point.z / 16);
      this.pendingColumns.set(`${cx},${cz}`, { cx, cz });
    });

    bot.on('chunkColumnUnload', (point) => {
      if (this.bot !== bot || !point) return;
      const cx = Math.floor(point.x / 16);
      const cz = Math.floor(point.z / 16);
      const prefix = `${cx},`;
      const suffix = `,${cz}`;
      for (const key of Array.from(this.sentSections)) {
        if (key.startsWith(prefix) && key.endsWith(suffix)) {
          this.sentSections.delete(key);
        }
      }
      this.pendingColumns.delete(`${cx},${cz}`);
      this.send({ type: 'chunk_unload', cx, cz });
    });

    bot.on('blockUpdate', (oldBlock, newBlock) => {
      if (this.bot !== bot || !newBlock?.position) return;
      this.send({
        type: 'block_update',
        x: newBlock.position.x,
        y: newBlock.position.y,
        z: newBlock.position.z,
        name: newBlock.name || 'air',
      });
    });

    bot.on('messagestr', (message, messagePosition) => {
      if (this.bot !== bot) return;
      const clean = stripColorCodes(message);
      if (!clean) return;
      this.send({
        type: 'chat',
        text: clean,
        position: messagePosition || 'chat',
      });
    });

    bot.on('health', () => {
      if (this.bot !== bot) return;
      this.send({
        type: 'vitals',
        health: bot.health ?? 20,
        food: bot.food ?? 20,
        saturation: bot.foodSaturation ?? 0,
      });
    });

    bot.on('experience', () => {
      if (this.bot !== bot) return;
      this.send({
        type: 'xp',
        level: bot.experience?.level ?? 0,
        progress: bot.experience?.progress ?? 0,
      });
    });

    bot.on('time', () => {
      if (this.bot !== bot) return;
      this.send({
        type: 'time',
        timeOfDay: bot.time?.timeOfDay ?? 6000,
        age: bot.time?.age ?? 0,
      });
    });

    bot.on('death', () => {
      if (this.bot !== bot) return;
      this.send({ type: 'death' });
    });

    bot.on('spawnReset', () => {
      if (this.bot !== bot) return;
      this.send({ type: 'chat', system: true, text: 'Điểm hồi sinh (giường) đã bị phá hoặc không hợp lệ.' });
    });

    bot.on('kicked', (reason, loggedIn) => {
      if (this.bot !== bot) return;
      const reasonText = extractChatReason(reason);
      let extra = '';
      if (/verify username|online|session/i.test(reasonText)) {
        extra = ' (Máy chủ này đang bật bản quyền online-mode=true, không nhận tài khoản crack.)';
      } else if (!loggedIn && /login|auth|password/i.test(reasonText)) {
        extra = ' (Bạn có thể cần đăng nhập bằng lệnh /login hoặc /register.)';
      }
      this.send({
        type: 'disconnected',
        reason: `Bị máy chủ ngắt kết nối: ${reasonText}${extra}`,
      });
      this.cleanupBot();
    });

    bot.on('error', (err) => {
      if (this.bot !== bot) return;
      this.send({
        type: 'error',
        message: friendlyError(err, this.host, this.port),
      });
    });

    bot.on('end', (reason) => {
      if (this.bot !== bot) return;
      this.send({
        type: 'disconnected',
        reason: reason ? `Đã ngắt kết nối: ${reason}` : 'Đã ngắt kết nối khỏi máy chủ.',
      });
      this.cleanupBot();
    });

    // Listen to inventory updates (wait a tick so mineflayer updates slots first)
    let invTimer = null;
    const scheduleInv = () => {
      if (invTimer) clearTimeout(invTimer);
      invTimer = setTimeout(() => {
        invTimer = null;
        if (this.bot === bot && this.spawned) this.sendInventory();
      }, 60);
    };
    bot._client?.on('set_slot', scheduleInv);
    bot._client?.on('window_items', scheduleInv);
  }

  startLoops() {
    this.stopLoops();

    // Stream chunk sections gradually so WebSocket never stalls
    this.chunkTimer = setInterval(() => {
      this.flushChunkQueue();
    }, 60);

    // Sync entities at 10Hz
    this.entityTimer = setInterval(() => {
      this.sendEntities();
    }, 100);

    // Sync tab player list at 0.5Hz
    this.playerListTimer = setInterval(() => {
      this.sendPlayerList();
    }, 2000);
  }

  stopLoops() {
    if (this.chunkTimer) {
      clearInterval(this.chunkTimer);
      this.chunkTimer = null;
    }
    if (this.entityTimer) {
      clearInterval(this.entityTimer);
      this.entityTimer = null;
    }
    if (this.playerListTimer) {
      clearInterval(this.playerListTimer);
      this.playerListTimer = null;
    }
  }

  enqueueNearbyLoadedColumns() {
    const bot = this.bot;
    if (!bot || !bot.world || !bot.entity?.position) return;

    const px = Math.floor(bot.entity.position.x / 16);
    const pz = Math.floor(bot.entity.position.z / 16);
    const r = this.viewRadiusChunks;

    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const cx = px + dx;
        const cz = pz + dz;
        const col = bot.world.getColumn?.(cx, cz);
        if (col) {
          this.pendingColumns.set(`${cx},${cz}`, { cx, cz });
        }
      }
    }
  }

  flushChunkQueue() {
    const bot = this.bot;
    if (!bot || !this.spawned || !bot.world || !bot.entity?.position) return;
    if (this.pendingColumns.size === 0) return;

    const px = Math.floor(bot.entity.position.x / 16);
    const pz = Math.floor(bot.entity.position.z / 16);
    const py = Math.floor(bot.entity.position.y / 16);
    const r = this.viewRadiusChunks;

    const sorted = Array.from(this.pendingColumns.values())
      .filter((c) => Math.abs(c.cx - px) <= r + 1 && Math.abs(c.cz - pz) <= r + 1)
      .sort((a, b) => {
        const da = (a.cx - px) ** 2 + (a.cz - pz) ** 2;
        const db = (b.cx - px) ** 2 + (b.cz - pz) ** 2;
        return da - db;
      });

    // Send up to 2 columns per tick
    const batch = sorted.slice(0, 2);
    for (const { cx, cz } of batch) {
      const key = `${cx},${cz}`;
      this.pendingColumns.delete(key);
      const col = bot.world.getColumn?.(cx, cz);
      if (!col) continue;

      const minSy = Math.floor(this.minY / 16);
      const maxSy = Math.floor((this.maxY - 1) / 16);

      // Prioritize sections closest to player Y (within +/- 5 sections)
      for (let sy = minSy; sy <= maxSy; sy++) {
        if (Math.abs(sy - py) > 6) continue;
        const sKey = `${cx},${sy},${cz}`;
        if (this.sentSections.has(sKey)) continue;
        this.sentSections.add(sKey);

        const payload = this.serializeSection(bot, col, cx, sy, cz);
        if (payload) {
          this.send(payload);
        }
      }
    }
  }

  serializeSection(bot, col, cx, sy, cz) {
    const baseY = sy * SECTION_SIZE;
    const palette = ['air'];
    const paletteMap = new Map([['air', 0]]);
    const indices = new Uint16Array(SECTION_SIZE * SECTION_SIZE * SECTION_SIZE);
    let nonAirCount = 0;

    // Access blocks quickly via column's getBlock or getBlockType/State
    const registry = bot.registry;
    let idx = 0;
    for (let y = 0; y < SECTION_SIZE; y++) {
      const wy = baseY + y;
      for (let z = 0; z < SECTION_SIZE; z++) {
        for (let x = 0; x < SECTION_SIZE; x++) {
          let name = 'air';
          try {
            const b = col.getBlock(new Vec3(x, wy, z));
            if (b && b.name) {
              name = b.name;
            } else if (typeof col.getBlockStateId === 'function' && registry?.blocksByStateId) {
              const sid = col.getBlockStateId(new Vec3(x, wy, z));
              const blk = registry.blocksByStateId[sid];
              if (blk?.name) name = blk.name;
            }
          } catch {
            name = 'air';
          }

          if (name === 'cave_air' || name === 'void_air') name = 'air';
          let pid = paletteMap.get(name);
          if (pid === undefined) {
            pid = palette.length;
            palette.push(name);
            paletteMap.set(name, pid);
          }
          indices[idx++] = pid;
          if (pid !== 0) nonAirCount++;
        }
      }
    }

    if (nonAirCount === 0) return null;

    return {
      type: 'chunk_section',
      cx,
      sy,
      cz,
      palette,
      rle: encodeSectionRle(indices),
    };
  }

  handleMove(msg) {
    const bot = this.bot;
    if (!bot || !this.spawned || !bot._client) return;
    const { x, y, z, yaw, pitch, onGround } = msg;
    if (![x, y, z, yaw, pitch].every(Number.isFinite)) return;

    const prevChunkX = Math.floor((bot.entity.position?.x ?? x) / 16);
    const prevChunkZ = Math.floor((bot.entity.position?.z ?? z) / 16);

    bot.entity.position.set(x, y, z);
    bot.entity.yaw = yaw;
    bot.entity.pitch = pitch;
    bot.entity.onGround = Boolean(onGround);

    // Convert mineflayer radians to Minecraft protocol degrees
    const yawDeg = ((Math.PI - yaw) * 180) / Math.PI;
    const pitchDeg = (-pitch * 180) / Math.PI;

    const now = Date.now();
    if (!this.lastPos || now - this.lastPos >= 45) {
      this.lastPos = now;
      try {
        // Newer 1.21.3+ uses flags byte instead of onGround boolean
        const packet = {
          x,
          y,
          z,
          yaw: yawDeg,
          pitch: pitchDeg,
          onGround: Boolean(onGround),
          flags: { onGround: Boolean(onGround), horizontalCollision: false },
        };
        bot._client.write('position_look', packet);
      } catch {
        // Fallback if server uses a different packet schema
      }
    }

    const newChunkX = Math.floor(x / 16);
    const newChunkZ = Math.floor(z / 16);
    if (newChunkX !== prevChunkX || newChunkZ !== prevChunkZ) {
      this.enqueueNearbyLoadedColumns();
    }
  }

  async handleDig(msg) {
    const bot = this.bot;
    if (!bot || !this.spawned) return;
    const { x, y, z } = msg;
    if (![x, y, z].every(Number.isInteger)) return;
    const block = bot.blockAt(new Vec3(x, y, z));
    if (!block || block.name === 'air') return;
    try {
      await bot.dig(block, true);
    } catch {
      // Digging cancelled or out of range
    }
  }

  async handlePlace(msg) {
    const bot = this.bot;
    if (!bot || !this.spawned) return;
    const { x, y, z, faceX, faceY, faceZ } = msg;
    if (![x, y, z, faceX, faceY, faceZ].every(Number.isInteger)) return;
    const refBlock = bot.blockAt(new Vec3(x, y, z));
    if (!refBlock || refBlock.name === 'air') return;
    try {
      await bot.placeBlock(refBlock, new Vec3(faceX, faceY, faceZ));
    } catch {
      // Placing blocked or no item in hand
    }
  }

  sendEntities() {
    const bot = this.bot;
    if (!bot || !this.spawned || !bot.entities || !bot.entity?.position) return;

    const me = bot.entity.position;
    const list = [];
    for (const id of Object.keys(bot.entities)) {
      const e = bot.entities[id];
      if (!e || e === bot.entity || !e.position) continue;
      if (e.type !== 'player' && e.type !== 'mob' && e.type !== 'hostile' && e.type !== 'passive' && e.type !== 'animal') {
        continue;
      }
      const dx = e.position.x - me.x;
      const dy = e.position.y - me.y;
      const dz = e.position.z - me.z;
      if (dx * dx + dy * dy + dz * dz > 64 * 64) continue;

      list.push({
        id: e.id,
        kind: e.type === 'player' ? 'player' : 'mob',
        name: e.username || e.displayName || e.name || 'mob',
        mobType: e.name || e.type,
        x: Number(e.position.x.toFixed(2)),
        y: Number(e.position.y.toFixed(2)),
        z: Number(e.position.z.toFixed(2)),
        yaw: Number((e.yaw || 0).toFixed(2)),
      });
      if (list.length >= 48) break;
    }

    this.send({ type: 'entities', list });
  }

  sendPlayerList() {
    const bot = this.bot;
    if (!bot || !this.spawned || !bot.players) return;
    const list = Object.values(bot.players).map((p) => ({
      username: p.username,
      ping: p.ping ?? 0,
    }));
    this.send({ type: 'players', list });
  }

  sendInventory() {
    const bot = this.bot;
    if (!bot || !bot.inventory) return;
    const hotbar = [];
    for (let i = 0; i < 9; i++) {
      // Player quickbar slots in Mineflayer inventory are 36..44
      const item = bot.inventory.slots[36 + i];
      hotbar.push(
        item
          ? { name: item.name, displayName: item.displayName || item.name, count: item.count }
          : null
      );
    }
    this.send({ type: 'inventory', hotbar, heldSlot: bot.quickBarSlot ?? 0 });
  }

  disconnect(reason = 'Đã rời máy chủ.') {
    this.cleanupBot();
    this.send({ type: 'disconnected', reason });
  }

  cleanupBot() {
    this.stopLoops();
    this.pendingColumns.clear();
    this.sentSections.clear();
    const bot = this.bot;
    this.bot = null;
    this.connected = false;
    this.spawned = false;
    if (bot) {
      try {
        bot.removeAllListeners();
        bot.quit();
      } catch {
        // ignore
      }
    }
    if (this.authProfilesDir) {
      const oldDir = this.authProfilesDir;
      this.authProfilesDir = null;
      try {
        fs.rmSync(oldDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup error
      }
    }
  }

  destroy() {
    this.closed = true;
    this.cleanupBot();
  }
}
