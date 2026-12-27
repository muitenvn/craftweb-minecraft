// Optional real Minecraft Java Edition 1.16.5 Offline/Cracked Test Server
// Run with: npm run demo-server
// Compatible with CraftWeb AND real Minecraft Java 1.16.5 offline/cracked launchers!

import mc from 'minecraft-protocol';
import prismarineChunk from 'prismarine-chunk';
import minecraftData from 'minecraft-data';
import { Vec3 } from 'vec3';

const VERSION = '1.16.5';
const PORT = Number(process.env.MC_PORT || 25565);

const mcData = minecraftData(VERSION);
const Chunk = prismarineChunk(VERSION);
const loginPacket = mcData.loginPacket;

const blockId = (name) => mcData.blocksByName[name]?.id ?? 0;

// Build a 5x5 chunk island world around (0,0)
const chunks = new Map();
const RADIUS = 2;

function setWorldBlock(wx, wy, wz, name) {
  const cx = Math.floor(wx / 16);
  const cz = Math.floor(wz / 16);
  const chunk = chunks.get(`${cx},${cz}`);
  if (!chunk) return;
  const lx = ((wx % 16) + 16) % 16;
  const lz = ((wz % 16) + 16) % 16;
  chunk.setBlockType(new Vec3(lx, wy, lz), blockId(name));
}

function generateDemoWorld() {
  for (let cx = -RADIUS; cx <= RADIUS; cx++) {
    for (let cz = -RADIUS; cz <= RADIUS; cz++) {
      const chunk = new Chunk();
      for (let x = 0; x < 16; x++) {
        for (let z = 0; z < 16; z++) {
          const wx = cx * 16 + x;
          const wz = cz * 16 + z;
          const dist = Math.hypot(wx - 8, wz - 8);
          const h = Math.round(64 + Math.sin(wx * 0.11) * 2.5 + Math.cos(wz * 0.11) * 2.5 - Math.max(0, (dist - 22) * 0.35));
          for (let y = 50; y <= h; y++) {
            const name = y === 50 ? 'bedrock' : y < h - 3 ? 'stone' : y < h ? 'dirt' : 'grass_block';
            chunk.setBlockType(new Vec3(x, y, z), blockId(name));
          }
          for (let y = 0; y < 256; y++) {
            chunk.setSkyLight(new Vec3(x, y, z), 15);
          }
        }
      }
      chunks.set(`${cx},${cz}`, chunk);
    }
  }

  // Cozy central brick & stone plaza with glowstone fountain
  for (let dx = -5; dx <= 5; dx++) {
    for (let dz = -5; dz <= 5; dz++) {
      const isBorder = Math.abs(dx) === 5 || Math.abs(dz) === 5;
      setWorldBlock(8 + dx, 65, 8 + dz, isBorder ? 'cobblestone' : 'stone_bricks');
      for (let y = 66; y <= 72; y++) setWorldBlock(8 + dx, y, 8 + dz, 'air');
    }
  }

  // Corner glowstone pillars
  for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
    setWorldBlock(8 + ox, 66, 8 + oz, 'oak_log');
    setWorldBlock(8 + ox, 67, 8 + oz, 'oak_log');
    setWorldBlock(8 + ox, 68, 8 + oz, 'glowstone');
  }

  // Center water fountain
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      setWorldBlock(8 + dx, 65, 8 + dz, 'water');
    }
  }
  setWorldBlock(8, 66, 8, 'diamond_block');
  setWorldBlock(8, 67, 8, 'glowstone');

  // Trees around the plaza
  const trees = [[-4, -4], [20, -3], [-6, 18], [21, 19], [8, -8]];
  for (const [tx, tz] of trees) {
    for (let y = 65; y <= 69; y++) setWorldBlock(tx, y, tz, 'oak_log');
    for (let dy = 0; dy <= 2; dy++) {
      const r = dy === 2 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx === 0 && dz === 0 && dy < 2) continue;
          setWorldBlock(tx + dx, 68 + dy, tz + dz, 'oak_leaves');
        }
      }
    }
  }

  // Welcome arches / blocks
  setWorldBlock(4, 66, 8, 'crafting_table');
  setWorldBlock(12, 66, 8, 'bookshelf');
  setWorldBlock(12, 67, 8, 'bookshelf');
}

generateDemoWorld();

const server = mc.createServer({
  'online-mode': false,
  encryption: false,
  host: '0.0.0.0',
  port: PORT,
  version: VERSION,
  maxPlayers: 20,
  motd: 'CraftWeb Demo Server [Crack/Offline 1.16.5]',
});

const clients = new Set();

function broadcastChat(text, color = 'white') {
  const payload = JSON.stringify({ text, color });
  for (const c of clients) {
    try {
      c.write('chat', { message: payload, position: 0, sender: '00000000-0000-0000-0000-000000000000' });
    } catch {
      // ignore
    }
  }
}

server.on('playerJoin', (client) => {
  clients.add(client);
  console.log(`[DemoMC] + ${client.username} joined (${client.socket.remoteAddress})`);

  client.write('login', {
    ...loginPacket,
    entityId: client.id,
    isHardcore: false,
    gameMode: 1, // Creative mode so players can fly & build freely!
    previousGameMode: 1,
    worldName: 'minecraft:overworld',
    hashedSeed: [0, 0],
    maxPlayers: server.maxPlayers,
    viewDistance: 6,
    reducedDebugInfo: false,
    enableRespawnScreen: true,
    isDebug: false,
    isFlat: false,
  });

  // Stream all demo chunks
  for (const [key, chunk] of chunks.entries()) {
    const [cx, cz] = key.split(',').map(Number);
    client.write('map_chunk', {
      x: cx,
      z: cz,
      groundUp: true,
      biomes: chunk.dumpBiomes ? chunk.dumpBiomes() : undefined,
      heightmaps: {
        type: 'compound',
        name: '',
        value: {},
      },
      bitMap: chunk.getMask(),
      chunkData: chunk.dump(),
      blockEntities: [],
    });
  }

  client.write('position', {
    x: 8.5,
    y: 66.2,
    z: 12.5,
    yaw: 180,
    pitch: 0,
    flags: 0x00,
  });

  client.write('update_health', {
    health: 20,
    food: 20,
    foodSaturation: 5,
  });

  client.write('update_time', {
    age: [0, 0],
    time: [0, 6000],
  });

  client.write('held_item_slot', {
    slot: 0,
  });

  // Update player tab list for all connected clients
  const offlineUuid = (name) => {
    // Valid v3-formatted deterministic hex UUID for offline players
    let h1 = 0x811c9dc5;
    let h2 = 0x12345678;
    for (let i = 0; i < name.length; i++) {
      h1 = Math.imul(h1 ^ name.charCodeAt(i), 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (name.charCodeAt(i) + i * 17), 0x01000193) >>> 0;
    }
    const p1 = h1.toString(16).padStart(8, '0');
    const p2 = h2.toString(16).padStart(8, '0');
    return `${p1}-${p2.slice(0, 4)}-3${p2.slice(5, 8)}-8${p1.slice(1, 4)}-${p1}${p2.slice(0, 4)}`;
  };
  const broadcastPlayerList = () => {
    const data = Array.from(clients).map((c) => ({
      uuid: c.uuid || offlineUuid(c.username || 'Player'),
      name: c.username || 'Player',
      properties: [],
      gamemode: 1,
      ping: 15,
    }));
    for (const c of clients) {
      try {
        c.write('player_info', { action: 0, data });
      } catch (err) {
        console.warn('[DemoMC] player_info warning:', err.message);
      }
    }
  };
  broadcastPlayerList();

  broadcastChat(`${client.username} đã vào server CraftWeb Demo!`, 'yellow');
  client.write('chat', {
    message: JSON.stringify({ text: 'Chào mừng! Gõ /help để xem lệnh. Tài khoản crack được hỗ trợ hoàn toàn.', color: 'green' }),
    position: 0,
    sender: '00000000-0000-0000-0000-000000000000',
  });

  client.on('chat', (pkt) => {
    const msg = String(pkt?.message || '').trim();
    if (!msg) return;
    if (msg === '/help') {
      client.write('chat', {
        message: JSON.stringify({ text: 'Lệnh: /help, /list, /time day|night, /spawn', color: 'aqua' }),
        position: 0,
        sender: '00000000-0000-0000-0000-000000000000',
      });
      return;
    }
    if (msg === '/list') {
      const names = Array.from(clients).map((c) => c.username).join(', ');
      client.write('chat', {
        message: JSON.stringify({ text: `Online (${clients.size}): ${names}`, color: 'green' }),
        position: 0,
        sender: '00000000-0000-0000-0000-000000000000',
      });
      return;
    }
    if (msg === '/spawn') {
      client.write('position', { x: 8.5, y: 66.2, z: 12.5, yaw: 180, pitch: 0, flags: 0x00 });
      return;
    }
    if (msg.startsWith('/time')) {
      const t = msg.includes('night') ? 18000 : 6000;
      for (const c of clients) {
        c.write('update_time', { age: [0, 0], time: [0, t] });
      }
      broadcastChat(`Thời gian đã đổi sang ${msg.includes('night') ? 'ban đêm' : 'ban ngày'}.`, 'gold');
      return;
    }
    broadcastChat(`<${client.username}> ${msg}`);
  });

  const starterItems = ['stone_bricks', 'oak_planks', 'bricks', 'glass', 'glowstone', 'oak_log', 'cobblestone', 'tnt', 'diamond_block'];
  const heldBySlot = new Array(9).fill(null);
  starterItems.forEach((name, i) => {
    const itemDef = mcData.itemsByName[name];
    const blkDef = mcData.blocksByName[name];
    if (!itemDef || !blkDef) return;
    heldBySlot[i] = { itemId: itemDef.id, stateId: blkDef.defaultState ?? blkDef.minStateId ?? 1 };
    client.write('set_slot', {
      windowId: 0,
      slot: 36 + i,
      item: { present: true, itemId: itemDef.id, itemCount: 64 },
    });
  });
  let activeSlot = 0;

  client.on('held_item_slot', (pkt) => {
    if (Number.isInteger(pkt?.slotId) && pkt.slotId >= 0 && pkt.slotId <= 8) {
      activeSlot = pkt.slotId;
    }
  });

  client.on('block_place', (pkt) => {
    if (!pkt?.location) return;
    const held = heldBySlot[activeSlot];
    if (!held) return;
    const offsets = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]];
    const off = offsets[pkt.direction];
    if (!off) return;
    const tx = pkt.location.x + off[0];
    const ty = pkt.location.y + off[1];
    const tz = pkt.location.z + off[2];
    const blkDef = mcData.blocksByStateId[held.stateId];
    if (blkDef) {
      setWorldBlock(tx, ty, tz, blkDef.name);
      for (const c of clients) {
        c.write('block_change', { location: { x: tx, y: ty, z: tz }, type: held.stateId });
      }
    }
  });

  client.on('block_dig', (pkt) => {
    if (!pkt?.location) return;
    // Creative break (status 0) or finished break (status 2)
    if (pkt.status === 0 || pkt.status === 2) {
      const { x, y, z } = pkt.location;
      setWorldBlock(x, y, z, 'air');
      for (const c of clients) {
        c.write('block_change', { location: { x, y, z }, type: 0 });
      }
    }
  });

  client.on('end', () => {
    clients.delete(client);
    console.log(`[DemoMC] - ${client.username} left`);
    broadcastChat(`${client.username} đã rời server.`, 'gray');
  });

  client.on('error', () => {
    clients.delete(client);
  });
});

console.log(`\n  CraftWeb Demo Minecraft Server (Java ${VERSION}, online-mode=false)`);
console.log(`  ➜  Listening on 0.0.0.0:${PORT}`);
console.log(`  ➜  Connect from CraftWeb web app OR Minecraft Java ${VERSION} (cracked/offline)\n`);
