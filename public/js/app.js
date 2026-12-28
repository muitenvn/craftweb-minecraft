// CraftWeb — Main Voxel Game Engine + Offline/Cracked Real Server Client
import * as THREE from '../vendor/three/three.module.js';
import {
  DEFAULT_HOTBAR,
  MC_CATALOG_VERSION,
  PLACEABLE_BLOCKS,
  TOTAL_REGISTERED_BLOCKS,
  getBlockDef,
  resolveMcBlockId,
} from './blocks.js';
import {
  applyCustomTileImages,
  createCrackTextures,
  getBlockThumbnail,
  resetDefaultAtlas,
} from './textures.js';
import { loadResourcePackZip } from './resourcepack.js';
import { VoxelWorld, raycastVoxel } from './world.js';
import {
  buildStarterHouse,
  generateSingleplayerChunk,
  getTerrainHeight,
} from './terrain.js';
import { PLAYER_EYE_HEIGHT, PlayerController } from './player.js';
import { EntityManager } from './entities.js';
import { ParticleSystem } from './particles.js';
import { sound } from './audio.js';
import {
  ITEM_DEFS,
  getAttackDamage,
  getBlockCategory,
  getBlockDrops,
  getItemDef,
  getItemIdByName,
  getItemThumbnail,
  getToolBreakSpeed,
  isItemId,
} from './items.js';
import { CRAFT_RECIPES, SMELT_RECIPES, matchGridRecipe } from './crafting.js';
import { PlayerInventory } from './inventory.js';
import { WorldSave } from './save.js';
import { LocalMobSystem } from './mobs.js';
import { BLOCK_BY_NAME } from './blocks.js';
import {
  deleteVersionPack,
  downloadVersionPack,
  fetchVersionCatalog,
  listCachedVersionKeys,
} from './versions.js';

const STORAGE_KEYS = {
  username: 'craftweb_username',
  authMode: 'craftweb_auth_mode',
  selectedVersion: 'craftweb_selected_version',
  servers: 'craftweb_servers',
  bridgeUrl: 'craftweb_bridge_url',
};

const DEFAULT_BRIDGE_URL = 'https://craftweb-minecraft.onrender.com';
const IS_STATIC_PAGES_HOST = /\.github\.io$/i.test(location.hostname);

function normalizeBridgeUrl(raw) {
  let u = String(raw || '').trim().replace(/\/+$/, '');
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) {
    u = (u.startsWith('localhost') || u.startsWith('127.0.0.1')) ? `http://${u}` : `https://${u}`;
  }
  return u;
}

function getBridgeHttpBase() {
  const input = document.getElementById('bridge-url-input');
  const saved = localStorage.getItem(STORAGE_KEYS.bridgeUrl) || '';
  const raw = (input ? input.value : saved).trim();
  if (raw) return normalizeBridgeUrl(raw);
  return IS_STATIC_PAGES_HOST ? DEFAULT_BRIDGE_URL : '';
}

function getBridgeWsUrl() {
  const base = getBridgeHttpBase();
  if (base) {
    return `${base.replace(/^http/i, 'ws')}/ws`;
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws`;
}

const DEFAULT_SERVERS = [
  {
    name: 'Hypixel (Cần tài khoản Microsoft)',
    host: 'mc.hypixel.net',
    port: 25565,
    version: 'auto',
  },
  {
    name: 'CrossplayVN (Server Crack)',
    host: 'crossplayvn.seedloaf.gg',
    port: 25565,
    version: 'auto',
  },
  {
    name: 'Server thử nghiệm nội bộ (Crack)',
    host: 'localhost',
    port: 25565,
    version: 'auto',
  },
];

// DOM helpers
const $ = (id) => document.getElementById(id);
const canvas = $('game-canvas');

const isTouchDevice =
  window.matchMedia?.('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0;
if (isTouchDevice) {
  document.body.classList.add('is-touch');
}

// Game state
const state = {
  mode: 'menu', // 'menu' | 'singleplayer' | 'multiplayer'
  spGamemode: 'creative', // 'creative' | 'survival'
  mpGamemode: 'survival',
  username: localStorage.getItem(STORAGE_KEYS.username) || 'SteveVN',
  authMode: localStorage.getItem(STORAGE_KEYS.authMode) === 'microsoft' ? 'microsoft' : 'offline',
  selectedVersion: localStorage.getItem(STORAGE_KEYS.selectedVersion) || '26.1',
  paused: false,
  optionsOpen: false,
  chatOpen: false,
  inventoryOpen: false,
  debugOpen: false,
  dead: false,
  pointerLocked: false,
  dragLooking: false,
  lastPointer: { x: 0, y: 0 },
  gfxQuality: localStorage.getItem('craftweb_gfx') || (isTouchDevice ? 'fast' : 'balanced'),
  renderRadius: Number(localStorage.getItem('craftweb_radius')) || (isTouchDevice ? 3 : 4),
  baseFov: Number(localStorage.getItem('craftweb_fov')) || 72,
  showClouds: localStorage.getItem('craftweb_clouds') !== '0',
  viewBob: localStorage.getItem('craftweb_bob') !== '0',
  useAO: localStorage.getItem('craftweb_ao') !== '0',
  timeOfDay: 6000, // 0..24000 (6000 = noon)
  health: 20,
  food: 20,
  xpProgress: 0,
  xpLevel: 0,
  serverInfo: null,
  playerList: [],
  chatHistory: [],
  chatHistIdx: -1,
  heldSlot: 0,
  spawnPos: null,
  cursorItem: null,
  activeChestKey: null,
  activeCraftTier: 2,
  recipeBookOpen: true,
  rbOnlyCraftable: false,
  activeCreativeCat: 'all',
  lastMoveSend: 0,
  toastTimer: null,
  ws: null,
  bridgeMode: 'none', // 'none' | 'ws' | 'http'
  httpSid: null,
  httpPollAbort: null,
  httpSendQueue: [],
  httpSendTimer: null,
  lastConnectParams: null,
  rotateDismissed: false,
  currentTarget: null,
  breaking: false,
  breakProgress: 0,
  fpsFrames: 0,
  fpsTimer: 0,
  fps: 60,
  panoramaAngle: 0,
};

const playerInv = new PlayerInventory();
Object.defineProperty(state, 'hotbar', {
  get() { return playerInv.hotbar; },
  set(arr) {
    playerInv.hotbar = Array.isArray(arr)
      ? Array.from({ length: 9 }, (_, i) => {
          const s = arr[i];
          return s && s.id > 0 ? { ...s } : null;
        })
      : new Array(9).fill(null);
  },
});
playerInv.hotbar = DEFAULT_HOTBAR.map((id) => ({ id, count: 64 }));
const cropTimers = new Map(); // "x,y,z" -> seconds remaining until mature wheat

// Load saved servers
function loadServers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.servers);
    if (!raw) return [...DEFAULT_SERVERS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_SERVERS];
  } catch {
    return [...DEFAULT_SERVERS];
  }
}
function saveServers(list) {
  localStorage.setItem(STORAGE_KEYS.servers, JSON.stringify(list));
}
let savedServers = loadServers();

// Three.js Setup
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
function applyGfxQuality(mode = state.gfxQuality) {
  state.gfxQuality = mode === 'fancy' ? 'fancy' : mode === 'fast' ? 'fast' : 'balanced';
  localStorage.setItem('craftweb_gfx', state.gfxQuality);
  const maxDpr = state.gfxQuality === 'fast' ? 1.0 : state.gfxQuality === 'fancy' ? 2.0 : 1.35;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  const sel = $('setting-gfx');
  if (sel) sel.value = state.gfxQuality;
  const btn = $('btn-opt-gfx');
  if (btn) {
    const label = state.gfxQuality === 'fast' ? 'Mượt' : state.gfxQuality === 'fancy' ? 'Đẹp' : 'Cân bằng';
    btn.textContent = `Đồ họa: ${label}`;
  }
}
applyGfxQuality(state.gfxQuality);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88c4f7);
scene.fog = new THREE.Fog(0x88c4f7, state.renderRadius * 9, state.renderRadius * 18);

const camera = new THREE.PerspectiveCamera(state.baseFov, window.innerWidth / window.innerHeight, 0.1, 160);
camera.rotation.order = 'YXZ';

// Lights (calibrated for sRGB CanvasTexture + linear vertex AO)
const hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x7d7264, 1.38);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xfff8e6, 1.28);
sunLight.position.set(45, 75, 35);
scene.add(sunLight);

// Sun & Moon & Clouds
const sunMesh = new THREE.Mesh(
  new THREE.BoxGeometry(8, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xfff3a8, fog: false })
);
scene.add(sunMesh);

const moonMesh = new THREE.Mesh(
  new THREE.BoxGeometry(6, 6, 6),
  new THREE.MeshBasicMaterial({ color: 0xdce6f5, fog: false })
);
scene.add(moonMesh);

const cloudGroup = new THREE.Group();
const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
for (let i = 0; i < 24; i++) {
  const cw = 8 + Math.random() * 14;
  const cd = 8 + Math.random() * 14;
  const m = new THREE.Mesh(new THREE.BoxGeometry(cw, 2.2, cd), cloudMat);
  m.position.set((Math.random() - 0.5) * 160, 58 + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 160);
  cloudGroup.add(m);
}
scene.add(cloudGroup);
cloudGroup.visible = state.showClouds;

// Block highlight wireframe
const highlightBox = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)),
  new THREE.LineBasicMaterial({ color: 0x111111, linewidth: 2 })
);
highlightBox.visible = false;
scene.add(highlightBox);

// Progressive 10-stage block-breaking crack overlay mesh
const crackTextures = createCrackTextures();
const crackMat = new THREE.MeshBasicMaterial({
  map: crackTextures[0],
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -1,
});
const crackMesh = new THREE.Mesh(new THREE.BoxGeometry(1.012, 1.012, 1.012), crackMat);
crackMesh.visible = false;
crackMesh.renderOrder = 5;
scene.add(crackMesh);

// First-person hand / held block viewmodel attached to camera
const handGroup = new THREE.Group();
handGroup.position.set(0.46, -0.38, -0.62);
const handMesh = new THREE.Mesh(
  new THREE.BoxGeometry(0.26, 0.26, 0.26),
  new THREE.MeshLambertMaterial({ color: 0xd8a882 })
);
handMesh.rotation.set(0.18, 0.48, 0);
handGroup.add(handMesh);
camera.add(handGroup);
scene.add(camera);

const world = new VoxelWorld(scene);
world.useAO = state.useAO;
const player = new PlayerController(world);
const entities = new EntityManager(scene);
const particles = new ParticleSystem(scene);
const worldSave = new WorldSave();
const localMobs = new LocalMobSystem(scene, world, particles);

// Night Starfield (320 crisp pixel stars fading in at dusk & out at dawn)
const starPositions = new Float32Array(320 * 3);
for (let i = 0; i < 320; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.45;
  const r = 105;
  starPositions[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
  starPositions[i * 3 + 1] = Math.sin(phi) * r + 10;
  starPositions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.4, transparent: true, opacity: 0, fog: false });
const starsPoints = new THREE.Points(starGeo, starMat);
scene.add(starsPoints);

// Warm dynamic PointLight when holding a torch, glowstone, or lava
const heldLight = new THREE.PointLight(0xffb85c, 0, 14, 1.5);
scene.add(heldLight);

// Survival fall damage & void rescue hooks
let hurtFlashTimer = null;
function triggerHurtFlash() {
  const el = $('hurt-flash');
  if (!el) return;
  el.style.opacity = '1';
  clearTimeout(hurtFlashTimer);
  hurtFlashTimer = setTimeout(() => { el.style.opacity = '0'; }, 240);
}

function applyPlayerDamage(dmg, knockX = 0, knockZ = 0) {
  if (state.mode !== 'singleplayer' || state.spGamemode !== 'survival' || dmg <= 0 || state.dead) return;
  const armorPts = playerInv.getArmorPoints();
  const reduced = Math.max(1, Math.round(dmg * (1 - armorPts * 0.032)));
  if (armorPts > 0) {
    playerInv.damageArmor(Math.max(1, Math.floor(dmg / 4)));
  }
  state.health = Math.max(0, state.health - reduced);
  sound.playHurt();
  triggerHurtFlash();
  if (knockX || knockZ) {
    const kl = Math.hypot(knockX, knockZ) || 1;
    player.vel.x += (knockX / kl) * 5.2;
    player.vel.z += (knockZ / kl) * 5.2;
    player.vel.y = Math.max(player.vel.y, 4.2);
  }
  renderVitals();
  if (state.health <= 0) {
    state.dead = true;
    exitLock();
    showScreen('screen-death');
  }
}

function addXp(amount) {
  if (state.mode !== 'singleplayer' || state.spGamemode !== 'survival' || amount <= 0) return;
  state.xpProgress += amount;
  let leveled = false;
  while (state.xpProgress >= 1) {
    state.xpProgress -= 1;
    state.xpLevel += 1;
    leveled = true;
  }
  if (leveled) {
    sound.playCraft();
    showToast(`Lên cấp XP ${state.xpLevel}!`);
  }
  renderVitals();
  saveLocalMeta();
}

function explodeAt(ex, ey, ez, radius = 2) {
  sound.playExplode();
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dz = -radius; dz <= radius; dz++) {
        if (dx * dx + dy * dy + dz * dz <= radius * radius + 1) {
          const bx = Math.floor(ex) + dx;
          const by = Math.floor(ey) + dy;
          const bz = Math.floor(ez) + dz;
          const bid = world.getBlock(bx, by, bz);
          if (bid !== 0 && getBlockDef(bid).hardness >= 0) {
            world.setBlock(bx, by, bz, 0);
            worldSave.recordBlock(bx, by, bz, 0);
            particles.burst(bx, by, bz, bid, 3);
          }
        }
      }
    }
  }
  const pd = Math.hypot(player.pos.x - ex, player.pos.y - ey, player.pos.z - ez);
  if (pd < radius + 3.5) {
    applyPlayerDamage(Math.max(2, Math.round((radius + 3.5 - pd) * 2.2)), player.pos.x - ex, player.pos.z - ez);
  }
}

player.onFallDamage = (dmg) => applyPlayerDamage(dmg);
player.onVoidFall = () => {
  if (state.mode === 'singleplayer') {
    const sp = state.spawnPos || { x: 0.5, y: getTerrainHeight(0, 0, worldSave.seed) + 2, z: 0.5 };
    player.reset(sp.x, sp.y, sp.z);
    addChatLine('Bạn đã rơi xuống vực và được đưa về điểm hồi sinh.', 'system');
  }
};

// Generate starter local world (with saved deltas when in Singleplayer)
function buildLocalWorld(seed = 2026, applySave = false) {
  world.clear();
  entities.clear();
  localMobs.clear();
  const r = Math.max(3, state.renderRadius);
  for (let cx = -r; cx <= r; cx++) {
    for (let cz = -r; cz <= r; cz++) {
      generateSingleplayerChunk(world, cx, cz, seed);
    }
  }
  const houseY = buildStarterHouse(world, 6, -6, seed);
  if (applySave) {
    worldSave.applyDeltas(world);
  }
  // Mark all generated sections dirty and build initial batches right away
  for (const key of world.sections.keys()) {
    world.dirtySections.add(key);
  }
  world.rebuildDirty(220, { x: 0, y: houseY, z: 0 });
  const spawnY = getTerrainHeight(0, 0, seed) + 2;
  player.reset(0.5, spawnY, 0.5, -Math.PI * 0.25, -0.1);
}

buildLocalWorld();

// Draw deterministic pixel avatar preview for the cracked username
function drawFullBodySkin(name, canvasId) {
  const c = $(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 31) + name.charCodeAt(i)) | 0;
  const hairs = ['#23201c', '#4a2e16', '#a87c32', '#6b2a22', '#3d568c'];
  const eyeColors = ['#c83b3b', '#2ea3c8', '#5aa340', '#7e5cc4', '#334d7a'];
  const shirts = ['#f4f5f7', '#2ea3c8', '#5aa340', '#c85b35', '#7e5cc4'];
  const pants = ['#e6e9ee', '#334d7a', '#2e3440', '#5a4332', '#3b4f6e'];
  const hair = hairs[Math.abs(h) % hairs.length];
  const eye = eyeColors[Math.abs(h >> 3) % eyeColors.length];
  const shirt = shirts[Math.abs(h >> 3) % shirts.length];
  const pant = pants[Math.abs(h >> 6) % pants.length];
  const skin = '#f2c7a8';

  // Head (8x8 centered at x=4, y=0)
  ctx.fillStyle = skin;
  ctx.fillRect(4, 0, 8, 8);
  ctx.fillStyle = hair;
  ctx.fillRect(4, 0, 8, 2);
  ctx.fillRect(4, 2, 1, 3);
  ctx.fillRect(11, 2, 1, 3);
  // Eyes
  ctx.fillStyle = '#fff';
  ctx.fillRect(5, 4, 2, 2);
  ctx.fillRect(9, 4, 2, 2);
  ctx.fillStyle = eye;
  ctx.fillRect(6, 4, 1, 2);
  ctx.fillRect(9, 4, 1, 2);
  // Torso (8x12 at x=4, y=8)
  ctx.fillStyle = shirt;
  ctx.fillRect(4, 8, 8, 12);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(4, 19, 8, 1);
  // Arms (4x12 each side)
  ctx.fillStyle = shirt;
  ctx.fillRect(0, 8, 4, 5);
  ctx.fillRect(12, 8, 4, 5);
  ctx.fillStyle = skin;
  ctx.fillRect(0, 13, 4, 7);
  ctx.fillRect(12, 13, 4, 7);
  // Legs (4x12 each)
  ctx.fillStyle = pant;
  ctx.fillRect(4, 20, 4, 10);
  ctx.fillRect(8, 20, 4, 10);
  // Shoes
  ctx.fillStyle = '#1d2229';
  ctx.fillRect(4, 30, 4, 2);
  ctx.fillRect(8, 30, 4, 2);
}

function drawAvatar(name, canvasId = 'avatar-preview') {
  const c = $(canvasId);
  if (!c) return;
  const ctx = c.getContext('2d');
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (Math.imul(h, 31) + name.charCodeAt(i)) | 0;
  const hairs = ['#23201c', '#4a2e16', '#a87c32', '#6b2a22', '#3d568c'];
  const eyeColors = ['#c83b3b', '#2ea3c8', '#5aa340', '#7e5cc4', '#334d7a'];
  const skin = '#f2c7a8';
  const hair = hairs[Math.abs(h) % hairs.length];
  const eye = eyeColors[Math.abs(h >> 3) % eyeColors.length];

  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 8, 8);
  // Hair top & sides
  ctx.fillStyle = hair;
  ctx.fillRect(0, 0, 8, 2);
  ctx.fillRect(0, 2, 1, 3);
  ctx.fillRect(7, 2, 1, 3);
  // Eyes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1, 4, 2, 2);
  ctx.fillRect(5, 4, 2, 2);
  ctx.fillStyle = eye;
  ctx.fillRect(2, 4, 1, 2);
  ctx.fillRect(5, 4, 1, 2);
  // Subtle blush/mouth
  ctx.fillStyle = '#dfa986';
  ctx.fillRect(3, 6, 2, 1);

  if (canvasId === 'avatar-preview') {
    drawFullBodySkin(name, 'zl-body-preview');
    drawFullBodySkin(name, 'zl-bg-skin');
    const nmEl = $('zl-account-name');
    if (nmEl && state.authMode !== 'microsoft') nmEl.textContent = name;
  }
}

$('username-input').value = state.username;
drawAvatar(state.username);
$('username-input').addEventListener('input', (e) => {
  const clean = e.target.value.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16);
  if (clean !== e.target.value) e.target.value = clean;
  state.username = clean || 'SteveVN';
  localStorage.setItem(STORAGE_KEYS.username, state.username);
  drawAvatar(state.username);
});

// Unified block + item helpers
function getEntryIcon(id) {
  return isItemId(id) ? getItemThumbnail(id) : getBlockThumbnail(id);
}
function getEntryLabel(id) {
  if (!id) return 'Tay không';
  return isItemId(id) ? (getItemDef(id)?.label || 'Vật phẩm') : getBlockDef(id).label;
}
function getEntryName(id) {
  if (!id) return '';
  return isItemId(id) ? (getItemDef(id)?.name || '') : getBlockDef(id).name;
}
function resolveAnyIdByName(name) {
  return getItemIdByName(name) || (BLOCK_BY_NAME.get(name)?.id ?? 0);
}
function addItemToInv(id, count = 1, dur = undefined) {
  if (!id || count <= 0) return count;
  const leftover = playerInv.addItem(id, count, dur);
  renderHotbar();
  saveLocalMeta();
  return leftover;
}
function countItemByName(name) {
  if (state.mode === 'singleplayer' && state.spGamemode === 'creative') return 999;
  return playerInv.countByMatcher((id) => getEntryName(id) === name);
}
function consumeItemByName(name, count = 1) {
  if (state.mode === 'singleplayer' && state.spGamemode === 'creative') return true;
  const ok = playerInv.consumeByMatcher((id) => getEntryName(id) === name, count);
  if (ok) {
    renderHotbar();
    saveLocalMeta();
  }
  return ok;
}
function saveLocalMeta() {
  if (state.mode !== 'singleplayer') return;
  worldSave.setMeta({
    gamemode: state.spGamemode,
    pos: { x: player.pos.x, y: player.pos.y, z: player.pos.z },
    spawnPos: state.spawnPos,
    timeOfDay: state.timeOfDay,
    health: state.health,
    food: state.food,
    xpLevel: state.xpLevel,
    xpProgress: state.xpProgress,
    inv: playerInv.serialize(),
  });
}

// Hand preview updater (real 3D mini-cube for blocks, crisp pixel tool sprite for tools/items)
const handImgLoader = new THREE.TextureLoader();
const handMatCache = new Map();
function updateHandModel() {
  const slot = state.hotbar[state.heldSlot];
  if (!slot || slot.id === 0) {
    handMesh.scale.set(0.55, 1.35, 0.55);
    handMesh.rotation.set(0.18, 0.48, 0);
    handMesh.material = new THREE.MeshLambertMaterial({ color: 0xd8a882 });
    return;
  }
  const cacheKey = `${slot.id}`;
  if (isItemId(slot.id)) {
    handMesh.scale.set(0.92, 0.92, 0.04);
    handMesh.rotation.set(0.05, -0.4, 0.08);
  } else {
    handMesh.scale.set(1, 1, 1);
    handMesh.rotation.set(0.18, 0.48, 0);
  }
  if (!handMatCache.has(cacheKey)) {
    const tex = handImgLoader.load(getEntryIcon(slot.id));
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    handMatCache.set(
      cacheKey,
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        alphaTest: isItemId(slot.id) ? 0.3 : 0,
        side: isItemId(slot.id) ? THREE.DoubleSide : THREE.FrontSide,
      })
    );
  }
  handMesh.material = handMatCache.get(cacheKey);
}

function appendDurBar(el, item) {
  if (!item || !isItemId(item.id)) return;
  const def = getItemDef(item.id);
  if (!def?.maxDur) return;
  const dur = item.dur ?? def.maxDur;
  if (dur >= def.maxDur) return;
  const pct = Math.max(0.02, Math.min(1, dur / def.maxDur));
  const bar = document.createElement('div');
  bar.className = 'dur-bar';
  const fill = document.createElement('div');
  fill.className = 'dur-fill';
  fill.style.width = `${Math.round(pct * 100)}%`;
  fill.style.background = pct > 0.55 ? '#55e04f' : pct > 0.25 ? '#f5b832' : '#f04438';
  bar.appendChild(fill);
  el.appendChild(bar);
}

// UI Renderers
function renderHotbar() {
  const bar = $('hotbar');
  bar.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const item = state.hotbar[i];
    const div = document.createElement('div');
    div.className = `hotbar-slot${i === state.heldSlot ? ' active' : ''}`;
    div.innerHTML = `<span class="slot-num">${i + 1}</span>`;
    if (item && item.id > 0) {
      const img = document.createElement('img');
      img.src = getEntryIcon(item.id);
      img.alt = getEntryLabel(item.id);
      div.appendChild(img);
      const showCount = (state.mode === 'multiplayer' || state.spGamemode === 'survival') && item.count > 1;
      if (showCount) {
        const c = document.createElement('span');
        c.className = 'slot-count';
        c.textContent = String(item.count);
        div.appendChild(c);
      }
      appendDurBar(div, item);
    }
    div.addEventListener('click', () => {
      selectHotbarSlot(i);
    });
    bar.appendChild(div);
  }
  updateHandModel();
}

function selectHotbarSlot(idx) {
  state.heldSlot = ((idx % 9) + 9) % 9;
  renderHotbar();
  const item = state.hotbar[state.heldSlot];
  const label = item && item.id > 0 ? (item.displayName || getEntryLabel(item.id)) : 'Tay không';
  showToast(label);
  if (state.mode === 'multiplayer') {
    bridgeSend({ type: 'slot', slot: state.heldSlot });
  }
}

function showToast(text) {
  const el = $('item-toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
}

function renderVitals() {
  const showVitals =
    (state.mode === 'singleplayer' && state.spGamemode === 'survival') ||
    (state.mode === 'multiplayer' && state.mpGamemode !== 'creative' && state.mpGamemode !== 'spectator');
  $('vitals-row').classList.toggle('hidden', !showVitals);
  $('xp-bar').classList.toggle('hidden', !showVitals);
  const armorEl = $('armor-bar');
  if (!showVitals) {
    armorEl?.classList.add('hidden');
    return;
  }

  const heartsFull = Math.ceil(Math.max(0, Math.min(20, state.health)) / 2);
  const foodFull = Math.ceil(Math.max(0, Math.min(20, state.food)) / 2);
  $('hearts-bar').textContent = '❤'.repeat(heartsFull) + '♡'.repeat(10 - heartsFull);
  $('food-bar').textContent = '🍖'.repeat(foodFull) + '·'.repeat(10 - foodFull);
  $('xp-fill').style.width = `${Math.round(Math.max(0, Math.min(1, state.xpProgress)) * 100)}%`;
  const xpLvl = $('xp-level');
  if (xpLvl) xpLvl.textContent = state.xpLevel > 0 ? String(state.xpLevel) : '';
  if (armorEl) {
    const pts = playerInv.getArmorPoints();
    armorEl.classList.toggle('hidden', pts <= 0);
    if (pts > 0) {
      const shields = Math.ceil(pts / 2);
      armorEl.textContent = '🛡'.repeat(shields) + ` ${pts}/20`;
    }
  }
}

function addChatLine(text, kind = 'normal') {
  const box = $('chat-messages');
  const div = document.createElement('div');
  div.className = `chat-line ${kind}`;
  div.textContent = text;
  box.appendChild(div);
  while (box.children.length > 80) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
}

// ==== CraftWeb v3.0 Inventory, Crafting Grid (2x2/3x3), Recipe Book, Creative Tabs & Chest Engine ====
const CREATIVE_CATS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'building', label: 'Khối xây' },
  { id: 'wood', label: 'Gỗ & Lá' },
  { id: 'ores', label: 'Đá & Quặng' },
  { id: 'tools', label: 'Công cụ' },
  { id: 'armor', label: 'Giáp' },
  { id: 'food', label: 'Thức ăn' },
  { id: 'items', label: 'Vật phẩm' },
  { id: 'colors', label: 'Màu sắc' },
];
const ARMOR_PLACEHOLDERS = ['Mũ', 'Áo', 'Quần', 'Ủng'];
const CRAFT_2X2_INDICES = [0, 1, 3, 4];

function renderCursorItem() {
  const el = $('cursor-item');
  const hint = $('inv-cursor-hint');
  if (!el) return;
  const c = state.cursorItem;
  if (!c || !c.id) {
    el.classList.add('hidden');
    el.innerHTML = '';
    if (hint) hint.textContent = '';
    return;
  }
  el.classList.remove('hidden');
  el.innerHTML = `<img src="${getEntryIcon(c.id)}" alt="" />${c.count > 1 ? `<span class="slot-count">${c.count}</span>` : ''}`;
  if (hint) hint.textContent = `Đang cầm: ${getEntryLabel(c.id)} ×${c.count}`;
}

window.addEventListener('pointermove', (e) => {
  const el = $('cursor-item');
  if (el && !el.classList.contains('hidden')) {
    el.style.left = `${e.clientX}px`;
    el.style.top = `${e.clientY}px`;
  }
});

function returnCursorAndCraftToInv() {
  if (state.cursorItem && state.cursorItem.id > 0) {
    playerInv.addItem(state.cursorItem.id, state.cursorItem.count, state.cursorItem.dur);
    state.cursorItem = null;
  }
  for (let i = 0; i < 9; i++) {
    const s = playerInv.craftGrid[i];
    if (s && s.id > 0) {
      playerInv.addItem(s.id, s.count, s.dur);
      playerInv.craftGrid[i] = null;
    }
  }
  renderCursorItem();
  renderHotbar();
  saveLocalMeta();
}

function getCurrentCraftRecipe() {
  const indices = state.activeCraftTier >= 3 ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : CRAFT_2X2_INDICES;
  // Also ensure nothing sits outside active 2x2 slots
  const names = indices.map((i) => {
    const s = playerInv.craftGrid[i];
    return s && s.id > 0 ? getEntryName(s.id) : null;
  });
  return matchGridRecipe(names, state.activeCraftTier);
}

function rerenderActiveModal() {
  renderHotbar();
  renderVitals();
  renderCursorItem();
  if (!$('screen-inventory').classList.contains('hidden')) renderSurvivalInventory();
  if (!$('screen-creative').classList.contains('hidden')) renderCreativeHotbar();
  if (!$('screen-chest').classList.contains('hidden')) renderChestModal();
  saveLocalMeta();
}

function canPlaceInArmorSlot(item, armorIdx) {
  if (!item || !isItemId(item.id)) return false;
  const def = getItemDef(item.id);
  return def?.kind === 'armor' && def.slot === armorIdx;
}

function handleSlotInteraction(container, idx, isRightClick = false) {
  const ref = playerInv.getListAndIdx(container, idx, state.activeChestKey);
  if (!ref) return;
  const target = ref.list[ref.idx];
  const cursor = state.cursorItem;

  // Empty cursor -> pick up full stack (left) or half stack (right)
  if (!cursor || !cursor.id) {
    if (!target || !target.id) return;
    if (isRightClick && target.count > 1) {
      const half = Math.ceil(target.count / 2);
      state.cursorItem = { ...target, count: half };
      target.count -= half;
      if (target.count <= 0) ref.list[ref.idx] = null;
    } else {
      state.cursorItem = { ...target };
      ref.list[ref.idx] = null;
    }
    sound.playClick();
    rerenderActiveModal();
    return;
  }

  // Validate armor slot
  if (container === 'armor' && !canPlaceInArmorSlot(cursor, idx)) {
    showToast(`Ô này chỉ nhận ${ARMOR_PLACEHOLDERS[idx]}!`);
    return;
  }

  const maxStack = playerInv.getSlotMaxStack(cursor.id);

  // Target empty -> place all (left) or place 1 (right)
  if (!target || !target.id) {
    if (isRightClick && cursor.count > 1) {
      ref.list[ref.idx] = { ...cursor, count: 1 };
      cursor.count -= 1;
    } else {
      ref.list[ref.idx] = { ...cursor };
      state.cursorItem = null;
    }
    sound.playClick();
    rerenderActiveModal();
    return;
  }

  // Same stackable item -> merge
  const canMerge =
    target.id === cursor.id &&
    target.dur === undefined &&
    cursor.dur === undefined &&
    target.count < maxStack;
  if (canMerge) {
    const move = isRightClick ? 1 : Math.min(maxStack - target.count, cursor.count);
    target.count += move;
    cursor.count -= move;
    if (cursor.count <= 0) state.cursorItem = null;
    sound.playClick();
    rerenderActiveModal();
    return;
  }

  // Different item -> swap (validate armor if swapping into armor slot)
  ref.list[ref.idx] = { ...cursor };
  state.cursorItem = { ...target };
  sound.playClick();
  rerenderActiveModal();
}

function makeSlotEl(item, container, idx, opts = {}) {
  const div = document.createElement('div');
  div.className = `inv-slot${opts.active ? ' active-hotbar' : ''}`;
  if (item && item.id > 0) {
    div.title = `${getEntryLabel(item.id)}${item.dur !== undefined && isItemId(item.id) ? ` (${item.dur}/${getItemDef(item.id)?.maxDur})` : ''}`;
    const img = document.createElement('img');
    img.src = getEntryIcon(item.id);
    img.alt = getEntryLabel(item.id);
    div.appendChild(img);
    if (item.count > 1) {
      const c = document.createElement('span');
      c.className = 'slot-count';
      c.textContent = String(item.count);
      div.appendChild(c);
    }
    appendDurBar(div, item);
  } else if (opts.placeholder) {
    const ph = document.createElement('span');
    ph.className = 'slot-placeholder';
    ph.textContent = opts.placeholder;
    div.appendChild(ph);
  }
  div.addEventListener('click', (e) => {
    e.preventDefault();
    if (opts.onCustomClick) opts.onCustomClick(false);
    else handleSlotInteraction(container, idx, false);
  });
  div.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (opts.onCustomClick) opts.onCustomClick(true);
    else handleSlotInteraction(container, idx, true);
  });
  return div;
}

function takeCraftResult(shiftHeld = false) {
  const recipe = getCurrentCraftRecipe();
  if (!recipe) return;
  const outId = resolveAnyIdByName(recipe.out.name);
  if (!outId) return;
  const outDef = isItemId(outId) ? getItemDef(outId) : null;
  const maxStack = outDef?.stack ?? 64;
  const indices = state.activeCraftTier >= 3 ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : CRAFT_2X2_INDICES;

  const consumeOneSet = () => {
    for (const idx of indices) {
      const s = playerInv.craftGrid[idx];
      if (s && s.id > 0) {
        s.count -= 1;
        if (s.count <= 0) playerInv.craftGrid[idx] = null;
      }
    }
  };

  if (shiftHeld) {
    let crafted = 0;
    while (getCurrentCraftRecipe()?.id === recipe.id && crafted < 64) {
      const left = playerInv.addItem(outId, recipe.out.count);
      consumeOneSet();
      crafted += recipe.out.count;
      if (left > 0) break;
    }
    sound.playCraft();
    showToast(`Đã chế tạo ${getEntryLabel(outId)} ×${crafted}!`);
    rerenderActiveModal();
    return;
  }

  const c = state.cursorItem;
  if (!c || !c.id) {
    state.cursorItem = {
      id: outId,
      count: recipe.out.count,
      ...(outDef?.maxDur ? { dur: outDef.maxDur } : {}),
    };
  } else if (c.id === outId && !outDef?.maxDur && c.count + recipe.out.count <= maxStack) {
    c.count += recipe.out.count;
  } else {
    showToast('Tay đang cầm vật phẩm khác!');
    return;
  }
  consumeOneSet();
  sound.playCraft();
  rerenderActiveModal();
}

function renderRecipeBook() {
  const panel = $('recipe-book-panel');
  const listEl = $('recipe-book-list');
  const filterBtn = $('btn-rb-filter');
  if (!panel || !listEl) return;
  panel.classList.toggle('hidden', !state.recipeBookOpen);
  if (filterBtn) filterBtn.textContent = `Đủ đồ: ${state.rbOnlyCraftable ? 'Bật' : 'Tắt'}`;
  if (!state.recipeBookOpen) return;

  listEl.innerHTML = '';
  const recipes = CRAFT_RECIPES.filter((r) => r.tier <= state.activeCraftTier);
  for (const r of recipes) {
    const outId = resolveAnyIdByName(r.out.name);
    if (!outId) continue;
    const reqEntries = Object.entries(r.in);
    const canCraft = reqEntries.every(([n, c]) => countItemByName(n) >= c);
    if (state.rbOnlyCraftable && !canCraft) continue;

    const reqText = reqEntries.map(([n, c]) => {
      const id = resolveAnyIdByName(n);
      return `${c}× ${getEntryLabel(id)} (${countItemByName(n)})`;
    }).join(' • ');

    const row = document.createElement('div');
    row.className = `rb-item ${canCraft ? 'ready' : 'disabled'}`;
    row.innerHTML = `
      <img src="${getEntryIcon(outId)}" alt="${r.out.name}" />
      <div class="rb-meta">
        <span class="rb-name">${getEntryLabel(outId)} ×${r.out.count}</span>
        <span class="rb-req">${reqText}</span>
      </div>
    `;
    row.addEventListener('click', () => {
      if (!canCraft) {
        showToast('Chưa đủ nguyên liệu!');
        return;
      }
      for (const [n, c] of reqEntries) consumeItemByName(n, c);
      addItemToInv(outId, r.out.count);
      sound.playCraft();
      showToast(`Đã chế tạo ${getEntryLabel(outId)} ×${r.out.count}!`);
      rerenderActiveModal();
    });
    listEl.appendChild(row);
  }
}

function renderSurvivalInventory() {
  const is3x3 = state.activeCraftTier >= 3;
  $('inv-title').textContent = is3x3 ? 'Bàn chế tạo (3×3)' : 'Túi đồ & Chế tạo (2×2)';
  $('craft-grid-label').textContent = is3x3 ? 'Lưới chế tạo 3×3' : 'Chế tạo nhanh 2×2';
  $('inv-player-name').textContent = state.username;
  drawAvatar(state.username, 'inv-avatar-preview');
  $('inv-armor-def').textContent = `🛡 ${playerInv.getArmorPoints()}/20`;

  // 4 Armor slots
  const armorEl = $('inv-armor-grid');
  armorEl.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    armorEl.appendChild(makeSlotEl(playerInv.armor[i], 'armor', i, { placeholder: ARMOR_PLACEHOLDERS[i] }));
  }

  // Interactive 2x2 or 3x3 Crafting Grid
  const craftEl = $('inv-craft-grid');
  craftEl.className = `craft-grid-ui ${is3x3 ? 'grid-3' : 'grid-2'}`;
  craftEl.innerHTML = '';
  const indices = is3x3 ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : CRAFT_2X2_INDICES;
  for (const idx of indices) {
    craftEl.appendChild(makeSlotEl(playerInv.craftGrid[idx], 'craft', idx));
  }

  // Crafting Result slot
  const resEl = $('inv-craft-result');
  resEl.innerHTML = '';
  const recipe = getCurrentCraftRecipe();
  if (recipe) {
    const outId = resolveAnyIdByName(recipe.out.name);
    if (outId) {
      resEl.title = `Nhấn để nhận ${getEntryLabel(outId)} ×${recipe.out.count} (Shift+Click: chế tối đa)`;
      const img = document.createElement('img');
      img.src = getEntryIcon(outId);
      img.alt = recipe.out.name;
      resEl.appendChild(img);
      if (recipe.out.count > 1) {
        const c = document.createElement('span');
        c.className = 'slot-count';
        c.textContent = String(recipe.out.count);
        resEl.appendChild(c);
      }
    }
  }
  resEl.onclick = (e) => {
    e.preventDefault();
    takeCraftResult(e.shiftKey);
  };

  // 27-slot Backpack
  const bpEl = $('inv-backpack-grid');
  bpEl.innerHTML = '';
  for (let i = 0; i < 27; i++) {
    bpEl.appendChild(makeSlotEl(playerInv.backpack[i], 'backpack', i));
  }

  // 9-slot Hotbar
  const hbEl = $('inv-hotbar-grid');
  hbEl.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    hbEl.appendChild(makeSlotEl(playerInv.hotbar[i], 'hotbar', i, { active: i === state.heldSlot }));
  }

  renderRecipeBook();
}

function renderCreativeHotbar() {
  const hbEl = $('creative-hotbar-grid');
  if (!hbEl) return;
  hbEl.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    hbEl.appendChild(makeSlotEl(playerInv.hotbar[i], 'hotbar', i, {
      active: i === state.heldSlot,
      onCustomClick: () => {
        state.heldSlot = i;
        renderCreativeHotbar();
        renderHotbar();
        sound.playClick();
      },
    }));
  }
}

function renderCreativeInventory(query = '') {
  const tabsEl = $('creative-tabs');
  if (tabsEl) {
    tabsEl.innerHTML = '';
    for (const cat of CREATIVE_CATS) {
      const btn = document.createElement('button');
      btn.className = `cat-tab${state.activeCreativeCat === cat.id ? ' active' : ''}`;
      btn.textContent = cat.label;
      btn.addEventListener('click', () => {
        state.activeCreativeCat = cat.id;
        renderCreativeInventory($('inv-search')?.value || '');
      });
      tabsEl.appendChild(btn);
    }
  }

  const grid = $('inv-grid');
  const title = $('creative-title');
  const countEl = $('creative-count');
  const allEntries = [
    ...ITEM_DEFS.map((it) => ({ id: it.id, name: it.name, label: it.label, cat: it.cat || 'items', count: it.stack ?? 64 })),
    ...PLACEABLE_BLOCKS.map((b) => ({ id: b.id, name: b.name, label: b.label, cat: getBlockCategory(b.name), count: 64 })),
  ];
  if (title) title.textContent = `Kho Sáng tạo (MC ${MC_CATALOG_VERSION})`;

  const q = String(query || '').trim().toLowerCase();
  const filtered = allEntries.filter((e) => {
    if (state.activeCreativeCat !== 'all' && e.cat !== state.activeCreativeCat) return false;
    if (q && !e.name.includes(q) && !e.label.toLowerCase().includes(q)) return false;
    return true;
  });
  const shown = filtered.slice(0, 180);

  if (countEl) {
    countEl.textContent = filtered.length > shown.length
      ? `${shown.length}/${filtered.length} mục`
      : `${filtered.length} mục`;
  }

  grid.innerHTML = '';
  for (const b of shown) {
    const el = document.createElement('div');
    el.className = 'inv-item';
    el.title = `${b.label} (${b.name})`;
    el.innerHTML = `<img src="${getEntryIcon(b.id)}" alt="${b.label}" loading="lazy" /><span>${b.label}</span>`;
    el.addEventListener('click', () => {
      const def = isItemId(b.id) ? getItemDef(b.id) : null;
      playerInv.hotbar[state.heldSlot] = {
        id: b.id,
        count: def?.stack ?? 64,
        ...(def?.maxDur ? { dur: def.maxDur } : {}),
      };
      renderCreativeHotbar();
      renderHotbar();
      sound.playClick();
      showToast(`Đã đặt ${b.label} vào ô ${state.heldSlot + 1}`);
      saveLocalMeta();
    });
    grid.appendChild(el);
  }
  renderCreativeHotbar();
}

function renderChestModal() {
  if (!state.activeChestKey) return;
  const labelEl = $('chest-coord-label');
  if (labelEl) labelEl.textContent = `(${state.activeChestKey})`;
  const chestArr = playerInv.getChest(state.activeChestKey);
  const chestEl = $('chest-slots-grid');
  chestEl.innerHTML = '';
  for (let i = 0; i < 27; i++) {
    chestEl.appendChild(makeSlotEl(chestArr[i], 'chest', i));
  }
  const bpEl = $('chest-backpack-grid');
  bpEl.innerHTML = '';
  for (let i = 0; i < 27; i++) {
    bpEl.appendChild(makeSlotEl(playerInv.backpack[i], 'backpack', i));
  }
  const hbEl = $('chest-hotbar-grid');
  hbEl.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    hbEl.appendChild(makeSlotEl(playerInv.hotbar[i], 'hotbar', i, { active: i === state.heldSlot }));
  }
}

function renderFurnace() {
  const listEl = $('furnace-list');
  if (!listEl) return;
  listEl.innerHTML = '';
  const fuelNames = ['coal', 'oak_planks', 'birch_planks', 'spruce_planks', 'oak_log'];
  const availFuel = fuelNames.find((fn) => countItemByName(fn) >= 1) || null;

  for (const r of SMELT_RECIPES) {
    const outId = resolveAnyIdByName(r.out);
    const canSmelt = countItemByName(r.in) >= 1 && Boolean(availFuel);
    const row = document.createElement('div');
    row.className = `craft-row ${canSmelt ? 'ready' : 'disabled'}`;
    row.innerHTML = `
      <img src="${getEntryIcon(outId)}" alt="${r.out}" />
      <div class="craft-meta">
        <span class="craft-name">${r.label}</span>
        <span class="craft-req">Cần: 1× ${getEntryLabel(resolveAnyIdByName(r.in))} + nhiên liệu (${availFuel ? getEntryLabel(resolveAnyIdByName(availFuel)) : 'Thiếu than/gỗ'})</span>
      </div>
    `;
    row.addEventListener('click', () => {
      if (!canSmelt) {
        showToast('Thiếu nguyên liệu hoặc nhiên liệu!');
        return;
      }
      consumeItemByName(r.in, 1);
      consumeItemByName(availFuel, 1);
      addItemToInv(outId, 1);
      addXp(0.14);
      sound.playCraft();
      showToast(`Đã nung ra ${getEntryLabel(outId)}!`);
      renderFurnace();
    });
    listEl.appendChild(row);
  }
}

function renderTabList() {
  const box = $('tab-players-container');
  box.innerHTML = '';
  const list = state.playerList.length ? state.playerList : [{ username: state.username, ping: 0 }];
  for (const p of list) {
    const row = document.createElement('div');
    row.className = 'tab-player';
    row.innerHTML = `<span>${p.username}</span><span style="color:#84d652">${p.ping ?? 0}ms</span>`;
    box.appendChild(row);
  }
}

function updateModeBadge() {
  const badge = $('hud-mode-badge');
  if (state.mode === 'singleplayer') {
    const label = state.spGamemode === 'creative' ? 'Sáng tạo' : 'Sinh tồn';
    badge.textContent = `Chơi đơn • ${label}`;
    badge.classList.remove('online');
    $('pause-mode-text').textContent = `Chơi đơn (${label})`;
    const gmBtn = $('btn-pause-gamemode');
    if (gmBtn) {
      gmBtn.classList.remove('hidden');
      gmBtn.textContent = `Chế độ: ${label}`;
    }
  } else if (state.mode === 'multiplayer' && state.serverInfo) {
    badge.textContent = `${state.serverInfo.host}:${state.serverInfo.port} • ${state.username}`;
    badge.classList.add('online');
    $('pause-mode-text').textContent = `Multiplayer (${state.serverInfo.version})`;
    $('btn-pause-gamemode')?.classList.add('hidden');
  }
}

function showScreen(name) {
  [
    'screen-title',
    'screen-account',
    'screen-zl-settings',
    'screen-versions',
    'screen-multiplayer',
    'screen-connecting',
    'screen-pause',
    'screen-options',
    'screen-inventory',
    'screen-creative',
    'screen-chest',
    'screen-furnace',
    'screen-death',
  ].forEach((id) => {
    $(id)?.classList.add('hidden');
  });
  if (name) $(name)?.classList.remove('hidden');
}

function applyAuthModeUi(mode) {
  state.authMode = mode === 'microsoft' ? 'microsoft' : 'offline';
  localStorage.setItem(STORAGE_KEYS.authMode, state.authMode);
  const isMs = state.authMode === 'microsoft';
  $('auth-offline-btn')?.classList.toggle('active', !isMs);
  $('auth-ms-btn')?.classList.toggle('active', isMs);
  $('offline-account-fields')?.classList.toggle('hidden', isMs);
  $('ms-account-fields')?.classList.toggle('hidden', !isMs);
  const nm = $('zl-account-name');
  const sub = $('zl-account-sub');
  if (nm) nm.textContent = isMs ? 'Tài khoản Microsoft' : state.username;
  if (sub) sub.textContent = isMs ? 'OAuth • microsoft.com/link' : 'Tài khoản offline';
}

function applySelectedVersionUi(ver) {
  state.selectedVersion = String(ver || '26.1');
  localStorage.setItem(STORAGE_KEYS.selectedVersion, state.selectedVersion);
  const vt = $('zl-ver-title');
  const vs = $('zl-ver-sub');
  if (vt) vt.textContent = `MC ${state.selectedVersion}`;
  if (vs) vs.textContent = `${state.selectedVersion} • Đã sẵn sàng`;
  const sel = $('mp-version');
  if (sel && Array.from(sel.options).some((o) => o.value === state.selectedVersion)) {
    sel.value = state.selectedVersion;
  }
}

let cachedVersionsSet = new Set(['26.1']);
let versionCatalogList = [];
const versionProgress = new Map();

async function openVersionManager() {
  sound.playClick();
  showScreen('screen-versions');
  const listEl = $('version-list');
  if (listEl) listEl.innerHTML = '<p style="font-size:0.84rem;color:#b4bcb6;">Đang tải danh sách phiên bản...</p>';
  const [catalog, cached] = await Promise.all([
    fetchVersionCatalog(getBridgeHttpBase()),
    listCachedVersionKeys(),
  ]);
  versionCatalogList = catalog;
  cachedVersionsSet = new Set(['26.1', ...cached]);
  renderVersionManager();
}

function renderVersionManager() {
  const listEl = $('version-list');
  const summaryEl = $('ver-summary');
  if (!listEl) return;
  if (summaryEl) {
    summaryEl.textContent = `Đã lưu ${cachedVersionsSet.size}/${versionCatalogList.length} phiên bản • Đang chọn: MC ${state.selectedVersion}`;
  }
  listEl.innerHTML = '';

  for (const v of versionCatalogList) {
    const isDownloaded = Boolean(v.bundled) || cachedVersionsSet.has(v.version);
    const isSelected = state.selectedVersion === v.version;
    const prog = versionProgress.get(v.version);

    const card = document.createElement('div');
    card.className = `version-card${isSelected ? ' selected' : ''}`;
    card.innerHTML = `
      <div class="ver-info">
        <div class="ver-title-row">
          <span class="ver-name">${escapeHtml(v.label)}</span>
          <span class="ver-badge">${escapeHtml(v.tag || 'Java')}</span>
          ${isDownloaded ? `<span class="ver-badge ok">${v.bundled ? 'Có sẵn' : 'Đã tải ✓'}</span>` : ''}
          ${isSelected ? '<span class="ver-badge ok">Đang dùng</span>' : ''}
        </div>
        <div class="ver-meta">Protocol ${v.protocol ?? '?'} • ${v.blockCount ?? '?'} khối • ${v.itemCount ?? '?'} vật phẩm</div>
        ${prog !== undefined ? `<div class="ver-progress"><div class="ver-progress-fill" style="width:${prog}%"></div></div>` : ''}
      </div>
      <div class="ver-actions"></div>
    `;

    const actions = card.querySelector('.ver-actions');
    if (isDownloaded) {
      const useBtn = document.createElement('button');
      useBtn.className = `mc-btn small${isSelected ? '' : ' primary'}`;
      useBtn.textContent = isSelected ? 'Đang chọn' : 'Chọn dùng';
      useBtn.disabled = isSelected;
      useBtn.addEventListener('click', () => {
        applySelectedVersionUi(v.version);
        sound.playClick();
        showToast(`Đã chuyển sang MC ${v.version}`);
        renderVersionManager();
      });
      actions.appendChild(useBtn);

      if (!v.bundled) {
        const delBtn = document.createElement('button');
        delBtn.className = 'mc-btn danger small';
        delBtn.textContent = 'Xóa';
        delBtn.addEventListener('click', async () => {
          await deleteVersionPack(v.version);
          cachedVersionsSet.delete(v.version);
          if (state.selectedVersion === v.version) applySelectedVersionUi('26.1');
          sound.playClick();
          renderVersionManager();
        });
        actions.appendChild(delBtn);
      }
    } else {
      const dlBtn = document.createElement('button');
      dlBtn.className = 'mc-btn primary small';
      dlBtn.textContent = prog !== undefined ? `Đang tải ${prog}%` : 'Tải & Chọn';
      dlBtn.disabled = prog !== undefined;
      dlBtn.addEventListener('click', async () => {
        versionProgress.set(v.version, 5);
        renderVersionManager();
        try {
          await downloadVersionPack(v.version, getBridgeHttpBase(), (pct) => {
            versionProgress.set(v.version, pct);
            renderVersionManager();
          });
          versionProgress.delete(v.version);
          cachedVersionsSet.add(v.version);
          applySelectedVersionUi(v.version);
          sound.playCraft();
          showToast(`Đã tải & chọn MC ${v.version}!`);
        } catch (err) {
          versionProgress.delete(v.version);
          showToast(err.message);
        }
        renderVersionManager();
      });
      actions.appendChild(dlBtn);
    }

    listEl.appendChild(card);
  }
}

function setAudioEnabled(on) {
  sound.enabled = on;
  const label = `Âm thanh: ${on ? 'Bật' : 'Tắt'}`;
  const menuBtn = $('btn-toggle-audio-menu');
  if (menuBtn) menuBtn.textContent = label;
  const pauseBtn = $('btn-pause-audio');
  if (pauseBtn) pauseBtn.textContent = label;
  const volSlider = $('setting-volume');
  const volVal = $('val-volume');
  if (volSlider) volSlider.value = String(on ? Math.round((sound.volume || 1) * 100) : 0);
  if (volVal) volVal.textContent = on ? `${Math.round((sound.volume || 1) * 100)}%` : 'Tắt';
}

function giveStarterSurvivalKit() {
  playerInv.clearAll();
  const tool = (n) => {
    const id = getItemIdByName(n);
    const def = getItemDef(id);
    return { id, count: 1, dur: def?.maxDur };
  };
  playerInv.hotbar = [
    tool('wooden_pickaxe'),
    tool('wooden_axe'),
    tool('wooden_sword'),
    tool('wooden_hoe'),
    { id: 9, count: 16 }, // oak_planks
    { id: 55, count: 8 }, // torch
    { id: getItemIdByName('apple'), count: 4 },
    { id: getItemIdByName('wheat_seeds'), count: 6 },
    null,
  ];
}

// Singleplayer entry
function startSingleplayer() {
  sound.ensure();
  sound.playClick();
  if (isTouchDevice) enterFullscreenLandscape();
  disconnectWsQuietly();
  state.mode = 'singleplayer';
  state.dead = false;
  state.paused = false;
  state.chatOpen = false;
  state.inventoryOpen = false;
  state.heldSlot = 0;
  state.cursorItem = null;
  cropTimers.clear();

  const saved = worldSave.load();
  const hasSavedDeltas = Boolean(saved && (saved.deltas?.length > 0 || saved.meta));
  if (hasSavedDeltas && saved.meta?.gamemode === state.spGamemode) {
    state.health = saved.meta.health ?? 20;
    state.food = saved.meta.food ?? 20;
    state.timeOfDay = saved.meta.timeOfDay ?? 6000;
    state.xpLevel = saved.meta.xpLevel ?? 0;
    state.xpProgress = saved.meta.xpProgress ?? 0;
    state.spawnPos = saved.meta.spawnPos || null;
    if (saved.meta.inv) {
      playerInv.deserialize(saved.meta.inv);
    } else if (Array.isArray(saved.meta.hotbar) && saved.meta.hotbar.length === 9) {
      playerInv.clearAll();
      state.hotbar = saved.meta.hotbar;
    } else {
      playerInv.clearAll();
      playerInv.hotbar = DEFAULT_HOTBAR.map((id) => ({ id, count: 64 }));
    }
  } else {
    state.health = 20;
    state.food = 20;
    state.xpLevel = 0;
    state.xpProgress = 0;
    state.spawnPos = null;
    if (state.spGamemode === 'survival') {
      giveStarterSurvivalKit();
    } else {
      playerInv.clearAll();
      playerInv.hotbar = DEFAULT_HOTBAR.map((id) => ({ id, count: 64 }));
    }
  }

  player.canFly = state.spGamemode === 'creative';
  player.flying = state.spGamemode === 'creative';
  $('mob-fly')?.classList.toggle('hidden', !player.canFly);

  buildLocalWorld(worldSave.seed, hasSavedDeltas);
  if (hasSavedDeltas && saved.meta?.pos) {
    player.reset(saved.meta.pos.x, saved.meta.pos.y, saved.meta.pos.z, player.yaw, player.pitch);
  }
  localMobs.spawnInitial(worldSave.seed);

  showScreen(null);
  $('hud').classList.remove('hidden');
  $('touch-controls').classList.add('active');
  $('chat-messages').innerHTML = '';
  addChatLine(
    hasSavedDeltas
      ? `Đã tải lại thế giới đã lưu (${worldSave.deltas.size} thay đổi, seed ${worldSave.seed}).`
      : `Thế giới mới đã sẵn sàng (seed ${worldSave.seed})! Nhấn E mở kho đồ/chế tạo, chuột phải Bàn chế tạo (3×3), Rương đồ, Lò nung hoặc Giường.`,
    'system'
  );
  updateModeBadge();
  renderHotbar();
  renderVitals();
  requestLock();
}

// Multiplayer server list & ping
function showMpFeedback(msg, isError = true) {
  const el = $('mp-feedback');
  if (!msg) {
    el.classList.add('hidden');
    return;
  }
  el.textContent = msg;
  el.classList.remove('hidden');
  el.style.color = isError ? '#ff8a80' : '#9ff0aa';
  el.style.borderColor = isError ? 'rgba(217,74,63,0.45)' : 'rgba(87,214,107,0.45)';
  el.style.background = isError ? 'rgba(217,74,63,0.14)' : 'rgba(87,214,107,0.12)';
}

function renderServerList() {
  const container = $('server-list');
  container.innerHTML = '';
  if (savedServers.length === 0) {
    container.innerHTML = '<p style="font-size:0.84rem;color:#b4bcb6;">Chưa có máy chủ nào được lưu.</p>';
    return;
  }

  savedServers.forEach((srv, idx) => {
    const row = document.createElement('div');
    row.className = 'server-item';
    const status = srv._ping;
    const statusHtml = status
      ? status.online
        ? `<span><span class="status-dot online"></span>${status.playersOnline}/${status.playersMax}</span><span style="color:#84d652">${status.latency ?? '?'}ms</span>`
        : `<span><span class="status-dot offline"></span>Offline</span>`
      : `<span><span class="status-dot"></span>Chưa rõ</span>`;

    const iconInner = status?.favicon ? `<img src="${status.favicon}" alt="icon" />` : 'MC';
    const motd = status?.online
      ? `${status.motd || 'Máy chủ Minecraft'} (${status.version})`
      : status?.error || 'Nhấn Ping để kiểm tra trạng thái';

    row.innerHTML = `
      <div class="server-icon">${iconInner}</div>
      <div class="server-info">
        <div class="server-name-row">
          <span class="server-name">${escapeHtml(srv.name || srv.host)}</span>
        </div>
        <div class="server-addr">${escapeHtml(srv.host)}:${srv.port} • ${srv.version === 'auto' ? 'Tự động' : escapeHtml(srv.version)}</div>
        <div class="server-motd">${escapeHtml(motd)}</div>
      </div>
      <div class="server-status">${statusHtml}</div>
      <div class="server-btns">
        <button class="mc-btn primary small" data-action="join">Vào</button>
        <button class="mc-btn small" data-action="ping">Ping</button>
        <button class="mc-btn danger small" data-action="del">Xóa</button>
      </div>
    `;

    row.querySelector('[data-action="join"]').addEventListener('click', () => {
      $('mp-host').value = srv.host;
      $('mp-port').value = srv.port;
      $('mp-version').value = srv.version || 'auto';
      connectMultiplayer(srv.host, srv.port, srv.version || 'auto');
    });
    row.querySelector('[data-action="ping"]').addEventListener('click', () => pingServerEntry(idx));
    row.querySelector('[data-action="del"]').addEventListener('click', () => {
      savedServers.splice(idx, 1);
      saveServers(savedServers);
      renderServerList();
    });
    container.appendChild(row);
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function pingServer(host, port, version) {
  const base = getBridgeHttpBase();
  if (!base && IS_STATIC_PAGES_HOST) {
    throw new Error('Bạn đang mở bản tĩnh GitHub Pages. Hãy nhập địa chỉ Bridge Server Node.js (VD: https://xxx.onrender.com) ở ô phía trên để Ping/kết nối server Minecraft thật.');
  }
  const qs = new URLSearchParams({ host, port: String(port || 25565), version: version || 'auto' });
  const res = await fetch(`${base}/api/ping?${qs.toString()}`);
  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.includes('application/json')) {
    throw new Error(`Không thể truy cập /api/ping (HTTP ${res.status}). Hãy kiểm tra địa chỉ Bridge Server Node.js.`);
  }
  return res.json();
}

async function pingServerEntry(idx) {
  const srv = savedServers[idx];
  if (!srv) return;
  srv._ping = null;
  renderServerList();
  try {
    const info = await pingServer(srv.host, srv.port, srv.version);
    srv._ping = info;
  } catch (err) {
    srv._ping = { online: false, error: err.message };
  }
  renderServerList();
}

// Real Minecraft Bridge Connection (WebSocket primary + automatic HTTP long-poll fallback)
function isBridgeReady() {
  return (
    (state.bridgeMode === 'ws' && state.ws?.readyState === 1) ||
    (state.bridgeMode === 'http' && Boolean(state.httpSid))
  );
}

function flushHttpSendQueue() {
  state.httpSendTimer = null;
  if (state.bridgeMode !== 'http' || !state.httpSid || state.httpSendQueue.length === 0) return;
  const batch = state.httpSendQueue.splice(0, 20);
  const sid = state.httpSid;
  fetch(`${getBridgeHttpBase()}/api/bridge/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid, messages: batch }),
  }).catch(() => {});
}

function bridgeSend(payload) {
  if (state.bridgeMode === 'ws' && state.ws?.readyState === 1) {
    state.ws.send(JSON.stringify(payload));
    return true;
  }
  if (state.bridgeMode === 'http' && state.httpSid) {
    state.httpSendQueue.push(payload);
    // Flush non-move messages immediately, batch move packets lightly for smoothness
    if (payload.type !== 'move') {
      if (state.httpSendTimer) clearTimeout(state.httpSendTimer);
      flushHttpSendQueue();
    } else if (!state.httpSendTimer) {
      state.httpSendTimer = setTimeout(flushHttpSendQueue, 45);
    }
    return true;
  }
  return false;
}

function disconnectWsQuietly() {
  if (state.ws) {
    const old = state.ws;
    state.ws = null;
    try {
      old.close();
    } catch {
      // ignore
    }
  }
  if (state.httpSendTimer) {
    clearTimeout(state.httpSendTimer);
    state.httpSendTimer = null;
  }
  state.httpSendQueue = [];
  if (state.httpPollAbort) {
    try {
      state.httpPollAbort.abort();
    } catch {
      // ignore
    }
    state.httpPollAbort = null;
  }
  if (state.httpSid) {
    const oldSid = state.httpSid;
    state.httpSid = null;
    fetch(`${getBridgeHttpBase()}/api/bridge/close`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid: oldSid }),
    }).catch(() => {});
  }
  state.bridgeMode = 'none';
}

function decodeSectionRle(rle, palette) {
  const blockIds = new Uint16Array(16 * 16 * 16);
  const mappedPalette = palette.map((name) => resolveMcBlockId(name));
  let offset = 0;
  for (let i = 0; i < rle.length; i += 2) {
    const pid = rle[i];
    const count = rle[i + 1];
    const bid = mappedPalette[pid] ?? 0;
    for (let k = 0; k < count && offset < blockIds.length; k++) {
      blockIds[offset++] = bid;
    }
  }
  return blockIds;
}

async function startHttpBridgeFallback(connectPayload) {
  const base = getBridgeHttpBase();
  if (!base && IS_STATIC_PAGES_HOST) {
    showConnectingError(
      'Hãy nhập URL Bridge Server Node.js (mặc định: https://craftweb-minecraft.onrender.com) vào ô cấu hình trong mục Chơi mạng.'
    );
    return;
  }
  $('connecting-message').textContent = 'WebSocket bị chặn — đang tự chuyển sang cầu nối HTTP...';

  const maxAttempts = 4;
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${base}/api/bridge/open`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connect: connectPayload }),
      });
      const ct = res.headers.get('content-type') || '';
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
        $('connecting-message').textContent = `Bridge Server đang khởi động (HTTP ${res.status}), tự thử lại (${attempt}/${maxAttempts})...`;
        await new Promise((r) => setTimeout(r, 1800 * attempt));
        continue;
      }
      if (!res.ok || !ct.includes('application/json')) {
        throw new Error(`Proxy/máy chủ từ chối /api/bridge/open (HTTP ${res.status}).`);
      }
      const data = await res.json();
      if (!data.ok || !data.sid) {
        throw new Error(data.error || 'Không tạo được phiên cầu nối HTTP.');
      }

      state.bridgeMode = 'http';
      state.httpSid = data.sid;
      const sid = data.sid;
      runHttpPollLoop(sid);
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        $('connecting-message').textContent = `Đang chờ Bridge Server phản hồi, tự thử lại (${attempt}/${maxAttempts})...`;
        await new Promise((r) => setTimeout(r, 1600 * attempt));
      }
    }
  }

  showConnectingError(
    `Không thể kết nối cầu nối CraftWeb (cả WebSocket lẫn HTTP đều thất bại: ${lastErr?.message || 'Lỗi mạng'}). Nếu Render vừa deploy hoặc đang thức dậy, hãy đợi ~10 giây rồi nhấn "Thử lại".`
  );
}

async function runHttpPollLoop(sid) {
  const base = getBridgeHttpBase();
  while (state.bridgeMode === 'http' && state.httpSid === sid) {
    const controller = new AbortController();
    state.httpPollAbort = controller;
    try {
      const res = await fetch(`${base}/api/bridge/poll?sid=${encodeURIComponent(sid)}&wait=1200`, {
        signal: controller.signal,
      });
      if (state.httpSid !== sid) break;
      if (!res.ok) {
        if (res.status === 404 && state.mode === 'multiplayer') {
          returnToMenu('Phiên kết nối cầu nối HTTP đã hết hạn.');
        } else if (res.status === 404) {
          showConnectingError('Phiên cầu nối HTTP không tồn tại hoặc đã bị đóng.');
        }
        break;
      }
      const data = await res.json();
      if (Array.isArray(data.messages)) {
        for (const msg of data.messages) {
          if (state.httpSid !== sid) break;
          handleBridgeMessage(msg);
        }
      }
      if (data.closed) break;
    } catch (err) {
      if (controller.signal.aborted || state.httpSid !== sid) break;
      await new Promise((r) => setTimeout(r, 450));
    }
  }
}

function connectMultiplayer(rawHost, rawPort, version) {
  const host = String(rawHost || '').trim();
  const port = Number(rawPort) || 25565;
  const authMode = state.authMode === 'microsoft' ? 'microsoft' : 'offline';
  const username = ($('username-input').value || state.username).trim();

  if (authMode === 'offline' && !/^[a-zA-Z0-9_]{3,16}$/.test(username)) {
    showMpFeedback('Tên người chơi crack phải dài 3–16 ký tự và chỉ gồm chữ cái, số hoặc dấu gạch dưới (_).');
    return;
  }
  if (!host) {
    showMpFeedback('Vui lòng nhập địa chỉ máy chủ Minecraft.');
    return;
  }

  const base = getBridgeHttpBase();
  if (!base && IS_STATIC_PAGES_HOST) {
    showMpFeedback(
      'Hãy nhập URL Bridge Server Node.js (mặc định: https://craftweb-minecraft.onrender.com) để vào server Minecraft thật.',
      true
    );
    return;
  }
  if (base && base !== DEFAULT_BRIDGE_URL) {
    localStorage.setItem(STORAGE_KEYS.bridgeUrl, base);
  }

  if (authMode === 'offline') {
    state.username = username;
    localStorage.setItem(STORAGE_KEYS.username, username);
  }
  const targetVer = version || state.selectedVersion || 'auto';
  state.lastConnectParams = { host, port, version: targetVer };
  showMpFeedback('');
  sound.ensure();
  sound.playClick();
  if (isTouchDevice) enterFullscreenLandscape();

  disconnectWsQuietly();
  showScreen('screen-connecting');
  $('connecting-title').textContent = `Đang kết nối tới ${host}:${port}`;
  $('connecting-message').textContent = authMode === 'microsoft'
    ? 'Đang mở cầu nối & yêu cầu mã xác thực Microsoft OAuth...'
    : `Đang mở cầu nối tới server cho tài khoản offline "${username}"...`;
  $('connecting-error').classList.add('hidden');
  $('msa-code-box')?.classList.add('hidden');
  $('btn-connecting-retry').classList.add('hidden');
  $('connecting-spinner').classList.remove('hidden');

  const connectPayload = {
    type: 'connect',
    auth: authMode,
    host,
    port,
    version: targetVer,
    username,
  };

  let opened = false;
  let fellBack = false;
  const fallbackToHttp = () => {
    if (opened || fellBack) return;
    fellBack = true;
    clearTimeout(openTimer);
    if (state.ws) {
      const old = state.ws;
      state.ws = null;
      try { old.close(); } catch {}
    }
    startHttpBridgeFallback(connectPayload);
  };

  const openTimer = setTimeout(fallbackToHttp, 2500);

  let ws;
  try {
    ws = new WebSocket(getBridgeWsUrl());
  } catch {
    fallbackToHttp();
    return;
  }

  state.ws = ws;
  state.bridgeMode = 'ws';

  ws.addEventListener('open', () => {
    if (state.ws !== ws || fellBack) return;
    opened = true;
    clearTimeout(openTimer);
    ws.send(JSON.stringify(connectPayload));
  });

  ws.addEventListener('message', (ev) => {
    if (state.ws !== ws) return;
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }
    handleBridgeMessage(msg);
  });

  ws.addEventListener('error', () => {
    if (state.ws !== ws) return;
    if (!opened) {
      fallbackToHttp();
    } else if (state.mode === 'multiplayer') {
      returnToMenu('Mất kết nối WebSocket tới cầu nối server.');
    }
  });

  ws.addEventListener('close', () => {
    if (state.ws !== ws) return;
    if (!opened) {
      fallbackToHttp();
    } else if (state.mode === 'multiplayer') {
      returnToMenu('Mất kết nối tới cầu nối server.');
    }
  });
}

function showConnectingError(errText) {
  $('connecting-spinner').classList.add('hidden');
  $('msa-code-box')?.classList.add('hidden');
  $('connecting-title').textContent = 'Không thể kết nối';
  $('connecting-error').textContent = errText;
  $('connecting-error').classList.remove('hidden');
  $('btn-connecting-retry').classList.toggle('hidden', !state.lastConnectParams);
}

function handleBridgeMessage(msg) {
  switch (msg.type) {
    case 'status':
      $('connecting-message').textContent = msg.message || 'Đang kết nối...';
      if (msg.stage === 'login') $('msa-code-box')?.classList.add('hidden');
      break;
    case 'msa_code': {
      $('connecting-title').textContent = 'Đăng nhập Microsoft';
      $('connecting-message').textContent = 'Mở liên kết Microsoft bên dưới và nhập mã xác nhận để tiếp tục vào server.';
      const box = $('msa-code-box');
      const codeEl = $('msa-code-value');
      const linkEl = $('btn-msa-open');
      if (codeEl) codeEl.textContent = msg.userCode || '----';
      if (linkEl) linkEl.href = msg.verificationUri || 'https://www.microsoft.com/link';
      box?.classList.remove('hidden');
      break;
    }
    case 'error':
      if (state.mode === 'multiplayer') {
        addChatLine(`[Lỗi] ${msg.message}`, 'error');
      } else {
        showConnectingError(msg.message);
      }
      break;
    case 'joined':
      $('msa-code-box')?.classList.add('hidden');
      state.mode = 'multiplayer';
      state.serverInfo = {
        host: msg.host,
        port: msg.port,
        version: msg.version,
      };
      state.mpGamemode = msg.gamemode || 'survival';
      state.health = msg.health ?? 20;
      state.food = msg.food ?? 20;
      state.dead = false;
      state.paused = false;
      state.chatOpen = false;
      state.inventoryOpen = false;
      player.canFly = msg.gamemode === 'creative' || msg.gamemode === 'spectator';
      player.flying = false;

      world.clear();
      entities.clear();
      player.reset(msg.position.x, msg.position.y, msg.position.z, msg.yaw || 0, msg.pitch || 0);
      showScreen(null);
      $('hud').classList.remove('hidden');
      $('touch-controls').classList.add('active');
      $('chat-messages').innerHTML = '';
      const modeTag = state.bridgeMode === 'http' ? 'HTTP Bridge' : 'WebSocket';
      const authTag = msg.auth === 'microsoft' ? 'tài khoản Microsoft' : 'tài khoản crack';
      addChatLine(`Đã vào server ${msg.host}:${msg.port} (MC ${msg.version}, ${modeTag}) với ${authTag} "${msg.username}".`, 'system');
      addChatLine('Nếu server yêu cầu đăng nhập (AuthMe), mở chat và gõ /register hoặc /login.', 'system');
      updateModeBadge();
      renderHotbar();
      renderVitals();
      bridgeSend({ type: 'set_radius', radius: state.renderRadius });
      $('mob-fly')?.classList.toggle('hidden', !player.canFly);
      requestLock();
      break;
    case 'chunk_section': {
      const ids = decodeSectionRle(msg.rle, msg.palette);
      world.setSectionData(msg.cx, msg.sy, msg.cz, ids);
      break;
    }
    case 'chunk_unload':
      world.unloadChunkColumn(msg.cx, msg.cz);
      break;
    case 'block_update':
      world.setBlock(msg.x, msg.y, msg.z, resolveMcBlockId(msg.name));
      break;
    case 'teleport':
      player.reset(msg.position.x, msg.position.y, msg.position.z, msg.yaw ?? player.yaw, msg.pitch ?? player.pitch);
      break;
    case 'dimension_change':
      world.clear();
      entities.clear();
      addChatLine(`Đã chuyển chiều không gian: ${msg.dimension}`, 'system');
      break;
    case 'gamemode':
      state.mpGamemode = msg.gamemode;
      player.canFly = msg.gamemode === 'creative' || msg.gamemode === 'spectator';
      if (!player.canFly) player.flying = false;
      renderVitals();
      break;
    case 'entities':
      entities.sync(msg.list || []);
      break;
    case 'players':
      state.playerList = msg.list || [];
      renderTabList();
      break;
    case 'inventory':
      if (Array.isArray(msg.hotbar)) {
        state.hotbar = msg.hotbar.map((it) =>
          it ? { id: resolveMcBlockId(it.name), count: it.count, displayName: it.displayName } : { id: 0, count: 0 }
        );
        if (Number.isInteger(msg.heldSlot)) state.heldSlot = msg.heldSlot;
        renderHotbar();
      }
      break;
    case 'chat':
      addChatLine(msg.text, msg.system ? 'system' : 'normal');
      break;
    case 'vitals':
      state.health = msg.health ?? state.health;
      state.food = msg.food ?? state.food;
      renderVitals();
      break;
    case 'xp':
      state.xpLevel = msg.level ?? 0;
      state.xpProgress = msg.progress ?? 0;
      renderVitals();
      break;
    case 'time':
      state.timeOfDay = msg.timeOfDay ?? state.timeOfDay;
      break;
    case 'death':
      state.dead = true;
      exitLock();
      showScreen('screen-death');
      break;
    case 'disconnected':
      if (state.mode === 'multiplayer') {
        returnToMenu(msg.reason || 'Đã rời máy chủ.');
      } else {
        showConnectingError(msg.reason || 'Không thể kết nối tới máy chủ.');
      }
      break;
    default:
      break;
  }
}

function returnToMenu(feedbackMsg = '') {
  disconnectWsQuietly();
  exitLock();
  state.mode = 'menu';
  state.paused = false;
  state.chatOpen = false;
  state.inventoryOpen = false;
  state.dead = false;
  state.serverInfo = null;
  $('hud').classList.add('hidden');
  $('touch-controls').classList.remove('active');
  $('tab-list').classList.add('hidden');
  buildLocalWorld(2026);

  if (feedbackMsg) {
    showScreen('screen-multiplayer');
    renderServerList();
    showMpFeedback(feedbackMsg, true);
  } else {
    showScreen('screen-title');
  }
}

// Pointer Lock helpers
function requestLock() {
  if (state.paused || state.chatOpen || state.inventoryOpen || state.dead || state.mode === 'menu') return;
  try {
    canvas.focus();
    const res = canvas.requestPointerLock?.();
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch {
    // Fallback drag-look stays active automatically
  }
}

function exitLock() {
  try {
    if (document.pointerLockElement) document.exitPointerLock?.();
  } catch {
    // ignore
  }
}

document.addEventListener('pointerlockchange', () => {
  state.pointerLocked = document.pointerLockElement === canvas;
  $('lock-hint').classList.toggle('hidden', state.pointerLocked || state.mode === 'menu');
});

// Chat / Commands
function toggleChat(open, prefill = '') {
  state.chatOpen = open;
  $('chat-wrap').classList.toggle('open', open);
  $('chat-input-row').classList.toggle('hidden', !open);
  $('chat-quick').classList.toggle('hidden', !open);
  if (open) {
    exitLock();
    const input = $('chat-input');
    input.value = prefill;
    input.focus();
  } else {
    $('chat-input').blur();
    if (!state.paused && !state.inventoryOpen && !state.dead && state.mode !== 'menu') {
      requestLock();
    }
  }
}

function submitChat(raw) {
  const text = String(raw || '').trim();
  if (!text) return;
  state.chatHistory.unshift(text);
  state.chatHistIdx = -1;

  if (state.mode === 'multiplayer') {
    bridgeSend({ type: 'chat', text });
    return;
  }

  // Singleplayer built-in commands
  if (text.startsWith('/')) {
    const parts = text.slice(1).split(/\s+/);
    const cmd = parts[0].toLowerCase();
    if (cmd === 'help') {
      addChatLine('Lệnh: /time set day|night | /gamemode creative|survival | /tp x y z | /clear', 'system');
    } else if (cmd === 'time' && parts[1] === 'set') {
      state.timeOfDay = parts[2] === 'night' ? 18000 : parts[2] === 'sunset' ? 12500 : 6000;
      addChatLine(`Đã đổi thời gian sang ${parts[2] || 'day'}.`, 'system');
    } else if (cmd === 'gamemode') {
      const m = (parts[1] || '').toLowerCase();
      if (m === 'creative' || m === '1' || m === 'c') {
        state.spGamemode = 'creative';
        player.canFly = true;
      } else {
        state.spGamemode = 'survival';
        player.canFly = false;
        player.flying = false;
      }
      updateModeBadge();
      renderVitals();
      addChatLine(`Đã chuyển sang chế độ ${state.spGamemode === 'creative' ? 'Sáng tạo' : 'Sinh tồn'}.`, 'system');
    } else if (cmd === 'tp' && parts.length >= 4) {
      const x = Number(parts[1]);
      const y = Number(parts[2]);
      const z = Number(parts[3]);
      if ([x, y, z].every(Number.isFinite)) {
        player.reset(x, y, z, player.yaw, player.pitch);
        addChatLine(`Đã dịch chuyển tới ${x}, ${y}, ${z}.`, 'system');
      }
    } else if (cmd === 'clear') {
      $('chat-messages').innerHTML = '';
    } else {
      addChatLine(`Không rõ lệnh: ${text}. Gõ /help để xem danh sách.`, 'error');
    }
  } else {
    addChatLine(`<${state.username}> ${text}`);
  }
}

function toggleInventory(open, mode = 'auto', craftTier = 2) {
  if (state.mode === 'menu' || state.dead) return;
  if (!open) {
    returnCursorAndCraftToInv();
    state.inventoryOpen = false;
    state.activeChestKey = null;
    showScreen(null);
    requestLock();
    return;
  }

  exitLock();
  state.inventoryOpen = true;
  if (mode === 'chest') {
    showScreen('screen-chest');
    renderChestModal();
    return;
  }

  const isCreative = mode === 'creative' || (mode === 'auto' && state.mode === 'singleplayer' && state.spGamemode === 'creative');
  if (isCreative) {
    const search = $('inv-search');
    if (search) search.value = '';
    renderCreativeInventory('');
    showScreen('screen-creative');
    if (search && !isTouchDevice) setTimeout(() => search.focus(), 40);
  } else {
    state.activeCraftTier = craftTier;
    renderSurvivalInventory();
    showScreen('screen-inventory');
  }
}

$('btn-recipe-book')?.addEventListener('click', () => {
  state.recipeBookOpen = !state.recipeBookOpen;
  $('btn-recipe-book')?.classList.toggle('primary', state.recipeBookOpen);
  renderRecipeBook();
  sound.playClick();
});
$('btn-rb-filter')?.addEventListener('click', () => {
  state.rbOnlyCraftable = !state.rbOnlyCraftable;
  renderRecipeBook();
  sound.playClick();
});
$('btn-craft-clear')?.addEventListener('click', () => {
  returnCursorAndCraftToInv();
  renderSurvivalInventory();
  sound.playClick();
});
$('btn-creative-close')?.addEventListener('click', () => toggleInventory(false));
$('btn-creative-trash')?.addEventListener('click', () => {
  playerInv.hotbar[state.heldSlot] = null;
  renderCreativeHotbar();
  renderHotbar();
  sound.playClick();
  saveLocalMeta();
});
$('btn-creative-clear')?.addEventListener('click', () => {
  playerInv.hotbar.fill(null);
  renderCreativeHotbar();
  renderHotbar();
  sound.playClick();
  saveLocalMeta();
});
$('btn-chest-close')?.addEventListener('click', () => toggleInventory(false));
$('btn-furnace-close')?.addEventListener('click', () => {
  state.inventoryOpen = false;
  showScreen(null);
  requestLock();
});
$('btn-new-world')?.addEventListener('click', () => {
  const nextSeed = Math.floor(Math.random() * 900000) + 1000;
  worldSave.reset(nextSeed);
  state.paused = false;
  startSingleplayer();
});

$('inv-search')?.addEventListener('input', (e) => {
  renderCreativeInventory(e.target.value);
});

// Local Browser Resource Pack (.zip) Loader
$('btn-load-rp')?.addEventListener('click', () => {
  $('rp-file-input')?.click();
});
$('rp-file-input')?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  const statusEl = $('rp-status');
  if (statusEl) statusEl.textContent = `Đang đọc "${file.name}"...`;
  try {
    const res = await loadResourcePackZip(file);
    if (res.count === 0) {
      if (statusEl) statusEl.textContent = 'Không tìm thấy ảnh block PNG hợp lệ trong file .zip.';
      return;
    }
    const updated = applyCustomTileImages(res.tileImages);
    renderHotbar();
    if (statusEl) statusEl.textContent = `Đã nạp ${updated} texture từ "${file.name}"!`;
    showToast(`Đã áp dụng Resource Pack (${updated} texture)`);
  } catch (err) {
    if (statusEl) statusEl.textContent = `Lỗi nạp pack: ${err.message}`;
  }
});
$('btn-reset-rp')?.addEventListener('click', () => {
  resetDefaultAtlas();
  renderHotbar();
  const statusEl = $('rp-status');
  if (statusEl) statusEl.textContent = 'Đã khôi phục bộ texture pixel-art mặc định.';
  showToast('Đã về texture mặc định');
});

function togglePause(open) {
  if (state.mode === 'menu' || state.dead) return;
  state.paused = open;
  state.optionsOpen = false;
  if (open) {
    exitLock();
    showScreen('screen-pause');
  } else {
    showScreen(null);
    requestLock();
  }
}

// Block breaking / placing & tool wear helper
function wearHeldTool(amount = 1) {
  if (state.mode !== 'singleplayer' || state.spGamemode !== 'survival') return;
  const prevSlot = state.hotbar[state.heldSlot];
  const prevLabel = prevSlot ? getEntryLabel(prevSlot.id) : '';
  const broke = playerInv.damageHeldTool(state.heldSlot, amount);
  if (broke) {
    sound.playHurt();
    showToast(`${prevLabel} đã bị gãy!`);
  }
  renderHotbar();
  saveLocalMeta();
}

function breakTargetBlock() {
  const hit = state.currentTarget;
  if (!hit) return;
  player.triggerSwing();
  const def = getBlockDef(hit.id);

  if (state.mode === 'multiplayer') {
    if (bridgeSend({ type: 'dig', x: hit.x, y: hit.y, z: hit.z })) {
      sound.playBreak(def.sound || 'stone');
      particles.burst(hit.x, hit.y, hit.z, hit.id, 8);
    }
    return;
  }

  if (state.spGamemode === 'survival' && def.hardness < 0) return; // bedrock unbreakable
  const coordKey = `${hit.x},${hit.y},${hit.z}`;
  cropTimers.delete(coordKey);

  world.setBlock(hit.x, hit.y, hit.z, 0);
  worldSave.recordBlock(hit.x, hit.y, hit.z, 0);
  particles.burst(hit.x, hit.y, hit.z, hit.id, 12);
  sound.playBreak(def.sound || 'stone');

  if (state.spGamemode === 'survival') {
    if (def.name === 'wheat') {
      localMobs.spawnDrop(hit.x, hit.y, hit.z, 'wheat', 1);
      localMobs.spawnDrop(hit.x, hit.y, hit.z, 'wheat_seeds', 1 + (Math.random() < 0.6 ? 1 : 0));
    } else {
      const drops = getBlockDrops(def.name);
      for (const d of drops) {
        localMobs.spawnDrop(hit.x, hit.y, hit.z, d.name, d.count);
      }
    }
    if (def.name === 'coal_ore') addXp(0.18);
    else if (def.name === 'iron_ore') addXp(0.22);
    else if (def.name === 'gold_ore') addXp(0.28);
    else if (def.name === 'diamond_ore' || def.name === 'emerald_ore') addXp(0.55);

    wearHeldTool(1);
    state.food = Math.max(0, state.food - 0.08);
    renderVitals();
  }
}

function placeTargetBlock() {
  player.triggerSwing();
  const slot = state.hotbar[state.heldSlot];
  const heldDef = slot && isItemId(slot.id) ? getItemDef(slot.id) : null;

  // Right-click with food to eat (Survival!)
  if (state.mode === 'singleplayer' && heldDef?.kind === 'food' && (state.spGamemode === 'creative' || state.food < 20 || (heldDef.heal && state.health < 20))) {
    sound.playEat();
    state.food = Math.min(20, state.food + (heldDef.food || 4));
    state.health = Math.min(20, state.health + (heldDef.heal || 1));
    if (state.spGamemode === 'survival') {
      slot.count -= 1;
      if (slot.count <= 0) state.hotbar[state.heldSlot] = null;
      renderHotbar();
    }
    renderVitals();
    showToast(`Đã ăn ${heldDef.label} (+${heldDef.food} đói)`);
    saveLocalMeta();
    return;
  }

  // Right-click sheep with shears -> drop wool!
  if (state.mode === 'singleplayer' && heldDef?.name === 'shears') {
    if (localMobs.raycastShearSheep(player.getEyePosition(), player.getLookDirection(), 4.2)) {
      sound.playHit();
      showToast('Đã cắt lông cừu!');
      wearHeldTool(1);
      return;
    }
  }

  // Right-click with armor in hand -> quick-equip!
  if (state.mode === 'singleplayer' && heldDef?.kind === 'armor') {
    const prevArmor = playerInv.armor[heldDef.slot];
    playerInv.armor[heldDef.slot] = { ...slot };
    state.hotbar[state.heldSlot] = prevArmor || null;
    sound.playClick();
    showToast(`Đã mặc ${heldDef.label}`);
    renderHotbar();
    renderVitals();
    saveLocalMeta();
    return;
  }

  const hit = state.currentTarget;
  if (!hit) {
    if (state.mode === 'multiplayer') bridgeSend({ type: 'use_item' });
    return;
  }

  if (state.mode === 'multiplayer') {
    if (bridgeSend({
      type: 'place',
      x: hit.x,
      y: hit.y,
      z: hit.z,
      faceX: hit.normal[0],
      faceY: hit.normal[1],
      faceZ: hit.normal[2],
    })) {
      sound.playPlace('stone');
    }
    return;
  }

  const hitDef = getBlockDef(hit.id);

  // Interactive utility blocks in Singleplayer (when not sneaking)
  if (!player.keys.sneak && state.mode === 'singleplayer') {
    if (hitDef.name === 'crafting_table') {
      toggleInventory(true, 'survival', 3);
      return;
    }
    if (hitDef.name === 'furnace') {
      exitLock();
      state.inventoryOpen = true;
      renderFurnace();
      showScreen('screen-furnace');
      return;
    }
    if (hitDef.name === 'chest') {
      state.activeChestKey = `${hit.x},${hit.y},${hit.z}`;
      toggleInventory(true, 'chest');
      return;
    }
    if (hitDef.name.endsWith('_bed')) {
      state.spawnPos = { x: hit.x + 0.5, y: hit.y + 1.2, z: hit.z + 0.5 };
      const t = ((state.timeOfDay % 24000) + 24000) % 24000;
      if (t > 12500 && t < 23500) {
        state.timeOfDay = 1000;
        state.health = Math.min(20, state.health + 4);
        renderVitals();
        showToast('Đã ngủ qua đêm & đặt điểm hồi sinh!');
      } else {
        showToast('Đã đặt điểm hồi sinh tại giường (chỉ ngủ được ban đêm).');
      }
      saveLocalMeta();
      return;
    }
  }

  // Tool & Utility Item Interactions
  if (heldDef) {
    // Hoe: dirt / grass_block -> farmland
    if (heldDef.tool === 'hoe' && (hitDef.name === 'dirt' || hitDef.name === 'grass_block')) {
      const farmId = BLOCK_BY_NAME.get('farmland')?.id;
      if (farmId) {
        world.setBlock(hit.x, hit.y, hit.z, farmId);
        worldSave.recordBlock(hit.x, hit.y, hit.z, farmId);
        sound.playPlace('grass');
        wearHeldTool(1);
        return;
      }
    }
    // Seeds: farmland -> plant wheat
    if (heldDef.name === 'wheat_seeds' && hitDef.name === 'farmland') {
      const wheatId = BLOCK_BY_NAME.get('wheat')?.id;
      if (wheatId && world.getBlock(hit.x, hit.y + 1, hit.z) === 0) {
        world.setBlock(hit.x, hit.y + 1, hit.z, wheatId);
        worldSave.recordBlock(hit.x, hit.y + 1, hit.z, wheatId);
        cropTimers.set(`${hit.x},${hit.y + 1},${hit.z}`, 18 + Math.random() * 14);
        sound.playPlace('grass');
        if (state.spGamemode === 'survival') {
          slot.count -= 1;
          if (slot.count <= 0) state.hotbar[state.heldSlot] = null;
          renderHotbar();
          saveLocalMeta();
        }
        return;
      }
    }
    // Flint & Steel on TNT -> boom!
    if (heldDef.name === 'flint_and_steel' && hitDef.name === 'tnt') {
      world.setBlock(hit.x, hit.y, hit.z, 0);
      worldSave.recordBlock(hit.x, hit.y, hit.z, 0);
      showToast('TNT phát nổ!');
      wearHeldTool(1);
      setTimeout(() => explodeAt(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, 2), 650);
      return;
    }
    // Bucket <-> Water / Lava
    if (heldDef.name === 'bucket' && (hitDef.name === 'water' || hitDef.name === 'lava')) {
      const filledName = hitDef.name === 'water' ? 'water_bucket' : 'lava_bucket';
      const filledId = getItemIdByName(filledName);
      world.setBlock(hit.x, hit.y, hit.z, 0);
      worldSave.recordBlock(hit.x, hit.y, hit.z, 0);
      sound.playSplash();
      if (state.spGamemode === 'survival') {
        if (slot.count > 1) {
          slot.count -= 1;
          addItemToInv(filledId, 1);
        } else {
          state.hotbar[state.heldSlot] = { id: filledId, count: 1 };
        }
        renderHotbar();
        saveLocalMeta();
      }
      showToast(`Đã múc ${getEntryLabel(filledId)}`);
      return;
    }
    if (heldDef.name === 'water_bucket' || heldDef.name === 'lava_bucket') {
      const fluidName = heldDef.name === 'water_bucket' ? 'water' : 'lava';
      const fluidId = BLOCK_BY_NAME.get(fluidName)?.id;
      const fx = hit.x + hit.normal[0];
      const fy = hit.y + hit.normal[1];
      const fz = hit.z + hit.normal[2];
      if (fluidId && world.getBlock(fx, fy, fz) === 0) {
        world.setBlock(fx, fy, fz, fluidId);
        worldSave.recordBlock(fx, fy, fz, fluidId);
        sound.playSplash();
        if (state.spGamemode === 'survival') {
          state.hotbar[state.heldSlot] = { id: getItemIdByName('bucket'), count: 1 };
          renderHotbar();
          saveLocalMeta();
        }
      }
      return;
    }
    return;
  }

  if (!slot || slot.id === 0 || isItemId(slot.id)) return;
  const tx = hit.x + hit.normal[0];
  const ty = hit.y + hit.normal[1];
  const tz = hit.z + hit.normal[2];
  if (world.getBlock(tx, ty, tz) !== 0 && !getBlockDef(world.getBlock(tx, ty, tz)).liquid) return;
  if (getBlockDef(slot.id).solid && player.intersectsBlock(tx, ty, tz)) return;

  world.setBlock(tx, ty, tz, slot.id);
  worldSave.recordBlock(tx, ty, tz, slot.id);
  sound.playPlace(getBlockDef(slot.id).sound || 'stone');

  if (state.spGamemode === 'survival') {
    slot.count -= 1;
    if (slot.count <= 0) state.hotbar[state.heldSlot] = null;
    renderHotbar();
    saveLocalMeta();
  }
}

// Event Listeners — Menus & Buttons
applyAuthModeUi(state.authMode);
applySelectedVersionUi(state.selectedVersion);
$('auth-offline-btn')?.addEventListener('click', () => {
  applyAuthModeUi('offline');
  sound.playClick();
});
$('auth-ms-btn')?.addEventListener('click', () => {
  applyAuthModeUi('microsoft');
  sound.playClick();
});
$('btn-open-versions')?.addEventListener('click', openVersionManager);
$('zl-version-card')?.addEventListener('click', openVersionManager);
$('btn-ver-close')?.addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-title');
});
$('btn-zl-accounts')?.addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-account');
});
$('zl-account-card')?.addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-account');
});
$('btn-account-close')?.addEventListener('click', () => {
  sound.playClick();
  applyAuthModeUi(state.authMode);
  drawAvatar(state.username);
  showScreen('screen-title');
});
$('btn-zl-folder')?.addEventListener('click', () => {
  sound.playClick();
  $('rp-file-input')?.click();
});
$('btn-zl-settings')?.addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-zl-settings');
});
$('btn-zl-settings-close')?.addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-title');
});
$('btn-zl-fs-settings')?.addEventListener('click', () => {
  sound.playClick();
  enterFullscreenLandscape();
});
$('btn-zl-open-mp')?.addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-multiplayer');
  renderServerList();
  showMpFeedback('');
});
$('btn-zl-open-rp')?.addEventListener('click', () => {
  sound.playClick();
  $('rp-file-input')?.click();
});
$('btn-msa-copy')?.addEventListener('click', async () => {
  const code = $('msa-code-value')?.textContent?.trim() || '';
  if (!code || code === '----') return;
  try {
    await navigator.clipboard.writeText(code);
    $('btn-msa-copy').textContent = 'Đã sao chép ✓';
    setTimeout(() => { if ($('btn-msa-copy')) $('btn-msa-copy').textContent = 'Sao chép mã'; }, 1800);
  } catch {
    showToast(`Mã Microsoft: ${code}`);
  }
});

$('btn-singleplayer').addEventListener('click', startSingleplayer);
$('btn-sp-mode').addEventListener('click', () => {
  state.spGamemode = state.spGamemode === 'creative' ? 'survival' : 'creative';
  const lbl = $('zl-mode-short');
  if (lbl) lbl.textContent = state.spGamemode === 'creative' ? 'Sáng tạo' : 'Sinh tồn';
  sound.playClick();
});
$('btn-toggle-audio-menu')?.addEventListener('click', () => setAudioEnabled(!sound.enabled));
$('btn-pause-audio')?.addEventListener('click', () => setAudioEnabled(!sound.enabled));

$('btn-multiplayer').addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-multiplayer');
  renderServerList();
  showMpFeedback('');
});
$('btn-mp-back').addEventListener('click', () => {
  sound.playClick();
  showScreen('screen-title');
});
$('btn-mp-connect').addEventListener('click', () => {
  connectMultiplayer($('mp-host').value, $('mp-port').value, $('mp-version').value);
});
$('btn-mp-ping').addEventListener('click', async () => {
  const host = $('mp-host').value.trim();
  const port = Number($('mp-port').value) || 25565;
  const version = $('mp-version').value;
  if (!host) return showMpFeedback('Vui lòng nhập địa chỉ máy chủ trước khi ping.');
  showMpFeedback(`Đang ping ${host}:${port}...`, false);
  try {
    const info = await pingServer(host, port, version);
    if (info.online) {
      showMpFeedback(
        `Online (${info.latency ?? '?'}ms) • ${info.playersOnline}/${info.playersMax} người chơi • ${info.version} • ${info.motd || 'Không có MOTD'}`,
        false
      );
    } else {
      showMpFeedback(`Offline: ${info.error || 'Không phản hồi'}`, true);
    }
  } catch (err) {
    showMpFeedback(`Lỗi ping: ${err.message}`, true);
  }
});
$('btn-mp-save').addEventListener('click', () => {
  const host = $('mp-host').value.trim();
  const port = Number($('mp-port').value) || 25565;
  const version = $('mp-version').value;
  if (!host) return showMpFeedback('Vui lòng nhập địa chỉ máy chủ.');
  savedServers.push({ name: host, host, port, version });
  saveServers(savedServers);
  renderServerList();
  showMpFeedback(`Đã lưu ${host}:${port} vào danh sách.`, false);
});
$('btn-mp-refresh-all').addEventListener('click', () => {
  savedServers.forEach((_, idx) => pingServerEntry(idx));
});

const bridgeInput = $('bridge-url-input');
if (bridgeInput) {
  const savedBridge = localStorage.getItem(STORAGE_KEYS.bridgeUrl) || '';
  bridgeInput.value = savedBridge || (IS_STATIC_PAGES_HOST ? DEFAULT_BRIDGE_URL : '');
  bridgeInput.addEventListener('change', () => {
    const clean = normalizeBridgeUrl(bridgeInput.value);
    bridgeInput.value = clean;
    if (clean && clean !== DEFAULT_BRIDGE_URL) localStorage.setItem(STORAGE_KEYS.bridgeUrl, clean);
    else localStorage.removeItem(STORAGE_KEYS.bridgeUrl);
  });
}
$('btn-bridge-check')?.addEventListener('click', async () => {
  const base = getBridgeHttpBase();
  if (!base && IS_STATIC_PAGES_HOST) {
    showMpFeedback('Hãy nhập URL Bridge Server Node.js (mặc định: https://craftweb-minecraft.onrender.com).', true);
    return;
  }
  if (base && base !== DEFAULT_BRIDGE_URL) localStorage.setItem(STORAGE_KEYS.bridgeUrl, base);
  showMpFeedback(`Đang kiểm tra Bridge Server tại ${base || location.origin}...`, false);
  try {
    const res = await fetch(`${base}/api/health`);
    const data = await res.json();
    if (data?.ok) {
      const auths = Array.isArray(data.authModes) ? data.authModes.join(', ') : 'offline';
      showMpFeedback(`Bridge OK! Auth: ${auths} • Transports: ${(data.transports || ['ws']).join(', ')} (${base || location.origin}).`, false);
    } else {
      showMpFeedback('Bridge phản hồi nhưng không hợp lệ.', true);
    }
  } catch (err) {
    showMpFeedback(`Không kết nối được Bridge Server: ${err.message}`, true);
  }
});

$('btn-connecting-cancel').addEventListener('click', () => {
  disconnectWsQuietly();
  $('msa-code-box')?.classList.add('hidden');
  showScreen('screen-multiplayer');
  renderServerList();
});

$('btn-inv-close').addEventListener('click', () => toggleInventory(false));
$('btn-resume').addEventListener('click', () => togglePause(false));
$('btn-disconnect').addEventListener('click', () => returnToMenu());
$('btn-pause-gamemode').addEventListener('click', () => {
  state.spGamemode = state.spGamemode === 'creative' ? 'survival' : 'creative';
  player.canFly = state.spGamemode === 'creative';
  if (!player.canFly) player.flying = false;
  updateModeBadge();
  renderVitals();
  sound.playClick();
});
$('btn-connecting-retry')?.addEventListener('click', () => {
  if (state.lastConnectParams) {
    const p = state.lastConnectParams;
    connectMultiplayer(p.host, p.port, p.version);
  }
});

$('btn-pause-respawn').addEventListener('click', () => {
  if (state.mode === 'multiplayer') {
    bridgeSend({ type: 'chat', text: '/spawn' });
  } else {
    const sp = state.spawnPos || { x: 0.5, y: getTerrainHeight(0, 0, worldSave.seed) + 2, z: 0.5 };
    player.reset(sp.x, sp.y, sp.z);
  }
  togglePause(false);
});
$('btn-respawn-death').addEventListener('click', () => {
  state.dead = false;
  if (state.mode === 'multiplayer') {
    bridgeSend({ type: 'respawn' });
  } else {
    const sp = state.spawnPos || { x: 0.5, y: getTerrainHeight(0, 0, worldSave.seed) + 2, z: 0.5 };
    player.reset(sp.x, sp.y, sp.z);
    state.health = 20;
    state.food = 20;
    renderVitals();
  }
  showScreen(null);
  requestLock();
});
$('btn-death-menu').addEventListener('click', () => returnToMenu());

function syncOptionsUi() {
  const fovSlider = $('setting-fov');
  const fovVal = $('val-fov');
  if (fovSlider) fovSlider.value = String(state.baseFov);
  if (fovVal) fovVal.textContent = String(state.baseFov);

  const radSlider = $('setting-radius');
  const radVal = $('val-radius');
  if (radSlider) radSlider.value = String(state.renderRadius);
  if (radVal) radVal.textContent = String(state.renderRadius);

  const volPct = Math.round((sound.volume ?? 1) * 100);
  const volSlider = $('setting-volume');
  const volVal = $('val-volume');
  if (volSlider) volSlider.value = String(sound.enabled ? volPct : 0);
  if (volVal) volVal.textContent = sound.enabled && volPct > 0 ? `${volPct}%` : 'Tắt';

  const sensRaw = Math.round(player.sensitivity * 10000);
  const sensSlider = $('setting-sens');
  const sensVal = $('val-sens');
  if (sensSlider) sensSlider.value = String(sensRaw);
  if (sensVal) sensVal.textContent = `${Math.round((sensRaw / 22) * 100)}%`;

  const gfxBtn = $('btn-opt-gfx');
  if (gfxBtn) {
    const label = state.gfxQuality === 'fast' ? 'Mượt' : state.gfxQuality === 'fancy' ? 'Đẹp' : 'Cân bằng';
    gfxBtn.textContent = `Đồ họa: ${label}`;
  }
  const aoBtn = $('btn-opt-ao');
  if (aoBtn) aoBtn.textContent = `Ánh sáng mịn (AO): ${state.useAO ? 'Bật' : 'Tắt'}`;
  const cloudBtn = $('btn-opt-clouds');
  if (cloudBtn) cloudBtn.textContent = `Mây: ${state.showClouds ? 'Bật' : 'Tắt'}`;
  const bobBtn = $('btn-opt-bob');
  if (bobBtn) bobBtn.textContent = `Lắc góc nhìn: ${state.viewBob ? 'Bật' : 'Tắt'}`;
}
syncOptionsUi();

$('btn-open-options')?.addEventListener('click', () => {
  sound.playClick();
  syncOptionsUi();
  state.optionsOpen = true;
  showScreen('screen-options');
});
$('btn-options-done')?.addEventListener('click', () => {
  sound.playClick();
  state.optionsOpen = false;
  showScreen('screen-pause');
});

$('setting-fov')?.addEventListener('input', (e) => {
  state.baseFov = Number(e.target.value);
  localStorage.setItem('craftweb_fov', String(state.baseFov));
  camera.fov = player.sprinting ? state.baseFov + 8 : state.baseFov;
  camera.updateProjectionMatrix();
  if ($('val-fov')) $('val-fov').textContent = String(state.baseFov);
});
$('setting-radius')?.addEventListener('input', (e) => {
  state.renderRadius = Number(e.target.value);
  localStorage.setItem('craftweb_radius', String(state.renderRadius));
  scene.fog.near = state.renderRadius * 9;
  scene.fog.far = state.renderRadius * 18;
  if ($('val-radius')) $('val-radius').textContent = String(state.renderRadius);
  if (state.mode === 'multiplayer') {
    bridgeSend({ type: 'set_radius', radius: state.renderRadius });
  }
});
$('setting-volume')?.addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  sound.setVolume(pct / 100);
  if ($('val-volume')) $('val-volume').textContent = pct > 0 ? `${pct}%` : 'Tắt';
  const menuBtn = $('btn-toggle-audio-menu');
  if (menuBtn) menuBtn.textContent = `Âm thanh: ${pct > 0 ? 'Bật' : 'Tắt'}`;
});
$('setting-sens')?.addEventListener('input', (e) => {
  const val = Number(e.target.value);
  player.sensitivity = val / 10000;
  if ($('val-sens')) $('val-sens').textContent = `${Math.round((val / 22) * 100)}%`;
});
$('setting-gfx')?.addEventListener('change', (e) => {
  applyGfxQuality(e.target.value);
  showToast(`Đồ họa: ${e.target.value === 'fast' ? 'Mượt (FPS)' : e.target.value === 'fancy' ? 'Đẹp' : 'Cân bằng'}`);
});
$('btn-opt-gfx')?.addEventListener('click', () => {
  const order = ['fast', 'balanced', 'fancy'];
  const next = order[(order.indexOf(state.gfxQuality) + 1) % order.length];
  applyGfxQuality(next);
  sound.playClick();
  showToast(`Đồ họa: ${next === 'fast' ? 'Mượt (FPS)' : next === 'fancy' ? 'Đẹp' : 'Cân bằng'}`);
});
$('btn-opt-ao')?.addEventListener('click', () => {
  state.useAO = !state.useAO;
  localStorage.setItem('craftweb_ao', state.useAO ? '1' : '0');
  world.useAO = state.useAO;
  world.markAllDirty();
  sound.playClick();
  syncOptionsUi();
});
$('btn-opt-clouds')?.addEventListener('click', () => {
  state.showClouds = !state.showClouds;
  localStorage.setItem('craftweb_clouds', state.showClouds ? '1' : '0');
  cloudGroup.visible = state.showClouds;
  sound.playClick();
  syncOptionsUi();
});
$('btn-opt-bob')?.addEventListener('click', () => {
  state.viewBob = !state.viewBob;
  localStorage.setItem('craftweb_bob', state.viewBob ? '1' : '0');
  sound.playClick();
  syncOptionsUi();
});

document.querySelectorAll('.chat-chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = $('chat-input');
    input.value = btn.dataset.cmd;
    input.focus();
  });
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (state.chatOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      toggleChat(false);
    } else if (e.code === 'Enter') {
      e.preventDefault();
      submitChat($('chat-input').value);
      toggleChat(false);
    } else if (e.code === 'ArrowUp' && state.chatHistory.length > 0) {
      e.preventDefault();
      state.chatHistIdx = Math.min(state.chatHistory.length - 1, state.chatHistIdx + 1);
      $('chat-input').value = state.chatHistory[state.chatHistIdx];
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      state.chatHistIdx = Math.max(-1, state.chatHistIdx - 1);
      $('chat-input').value = state.chatHistIdx >= 0 ? state.chatHistory[state.chatHistIdx] : '';
    }
    return;
  }

  if (state.mode === 'menu' || state.dead) return;

  if (e.code === 'Escape') {
    e.preventDefault();
    if (state.inventoryOpen) toggleInventory(false);
    else if (state.optionsOpen) {
      state.optionsOpen = false;
      showScreen('screen-pause');
    } else togglePause(!state.paused);
    return;
  }
  if (e.code === 'KeyE') {
    e.preventDefault();
    if (!state.paused) toggleInventory(!state.inventoryOpen);
    return;
  }
  if (e.code === 'KeyT' && !state.paused && !state.inventoryOpen) {
    e.preventDefault();
    toggleChat(true, '');
    return;
  }
  if (e.code === 'Slash' && !state.paused && !state.inventoryOpen) {
    e.preventDefault();
    toggleChat(true, '/');
    return;
  }
  if (e.code === 'F3') {
    e.preventDefault();
    state.debugOpen = !state.debugOpen;
    $('hud-debug').classList.toggle('hidden', !state.debugOpen);
    document.body.classList.toggle('debug-open', state.debugOpen);
    return;
  }
  if (e.code === 'Tab' && state.mode === 'multiplayer') {
    e.preventDefault();
    renderTabList();
    $('tab-list').classList.remove('hidden');
    return;
  }

  if (state.paused || state.inventoryOpen) return;

  if (e.code.startsWith('Digit')) {
    const num = Number(e.code.slice(5));
    if (num >= 1 && num <= 9) selectHotbarSlot(num - 1);
  }

  switch (e.code) {
    case 'KeyW': player.keys.forward = true; break;
    case 'KeyS': player.keys.back = true; break;
    case 'KeyA': player.keys.left = true; break;
    case 'KeyD': player.keys.right = true; break;
    case 'Space': {
      e.preventDefault();
      if (!player.keys.jump) {
        const now = performance.now();
        if (now - player.lastSpaceTime < 280 && player.canFly) {
          const flying = player.toggleFlight();
          showToast(flying ? 'Đang bay (Double Space / F)' : 'Tắt bay');
        }
        player.lastSpaceTime = now;
      }
      player.keys.jump = true;
      break;
    }
    case 'ShiftLeft':
    case 'ShiftRight': player.keys.sneak = true; break;
    case 'ControlLeft':
    case 'ControlRight':
    case 'KeyR': player.keys.sprint = true; break;
    case 'KeyF': {
      if (player.canFly) {
        const flying = player.toggleFlight();
        showToast(flying ? 'Chế độ bay: Bật' : 'Chế độ bay: Tắt');
      }
      break;
    }
    case 'KeyQ': {
      const slot = state.hotbar[state.heldSlot];
      if (!slot || slot.id === 0) break;
      if (state.mode === 'multiplayer') {
        bridgeSend({ type: 'drop_item' });
        showToast('Đã ném vật phẩm');
      } else {
        const name = getEntryName(slot.id);
        const dir = player.getLookDirection();
        localMobs.spawnDrop(player.pos.x + dir.x * 1.1, player.pos.y + 1.0, player.pos.z + dir.z * 1.1, name, 1);
        if (state.spGamemode === 'survival') {
          slot.count -= 1;
          if (slot.count <= 0) state.hotbar[state.heldSlot] = null;
          renderHotbar();
          saveLocalMeta();
        }
      }
      break;
    }
    default: break;
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Tab') $('tab-list').classList.add('hidden');
  switch (e.code) {
    case 'KeyW': player.keys.forward = false; break;
    case 'KeyS': player.keys.back = false; break;
    case 'KeyA': player.keys.left = false; break;
    case 'KeyD': player.keys.right = false; break;
    case 'Space': player.keys.jump = false; break;
    case 'ShiftLeft':
    case 'ShiftRight': player.keys.sneak = false; break;
    case 'ControlLeft':
    case 'ControlRight':
    case 'KeyR': player.keys.sprint = false; break;
    default: break;
  }
});

// Mouse Look & Block Interaction (Pointer Lock + Drag Fallback)
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (state.mode === 'menu' || state.paused || state.chatOpen || state.inventoryOpen || state.dead) return;
  sound.ensure();
  if (!state.pointerLocked) {
    requestLock();
    state.dragLooking = true;
    state.lastPointer = { x: e.clientX, y: e.clientY };
    return;
  }
  if (e.button === 0) {
    if (state.mode === 'singleplayer') {
      const heldId = state.hotbar[state.heldSlot]?.id || 0;
      const hitMob = localMobs.raycastAttack(
        player.getEyePosition(),
        player.getLookDirection(),
        4.2,
        getAttackDamage(heldId),
        (killed) => {
          showToast(`Đã hạ gục ${killed.cfg.label}!`);
          addXp(killed.cfg.hostile ? 0.35 : 0.16);
        }
      );
      if (hitMob) {
        player.triggerSwing();
        wearHeldTool(1);
        return;
      }
    }
    if (state.mode === 'singleplayer' && state.spGamemode === 'survival') {
      state.breaking = true;
    } else {
      breakTargetBlock();
    }
  } else if (e.button === 2) {
    placeTargetBlock();
  } else if (e.button === 1 && state.currentTarget) {
    // Pick block
    const id = state.currentTarget.id;
    const found = state.hotbar.findIndex((s) => s?.id === id);
    if (found >= 0) selectHotbarSlot(found);
    else if (state.mode === 'singleplayer' && state.spGamemode === 'creative') {
      state.hotbar[state.heldSlot] = { id, count: 64 };
      renderHotbar();
    }
  }
});

window.addEventListener('mouseup', () => {
  state.dragLooking = false;
  state.breaking = false;
  state.breakProgress = 0;
  crackMesh.visible = false;
});

window.addEventListener('mousemove', (e) => {
  if (state.mode === 'menu' || state.paused || state.chatOpen || state.inventoryOpen || state.dead) return;
  if (state.pointerLocked) {
    player.handleMouseDelta(e.movementX, e.movementY);
  } else if (state.dragLooking) {
    const dx = e.clientX - state.lastPointer.x;
    const dy = e.clientY - state.lastPointer.y;
    state.lastPointer = { x: e.clientX, y: e.clientY };
    player.handleMouseDelta(dx, dy);
  }
});

window.addEventListener('wheel', (e) => {
  if (state.mode === 'menu' || state.paused || state.chatOpen || state.inventoryOpen) return;
  selectHotbarSlot(state.heldSlot + (e.deltaY > 0 ? 1 : -1));
}, { passive: true });

// Fullscreen + Landscape Orientation Helpers (Mobile optimized)
async function enterFullscreenLandscape() {
  const el = document.documentElement;
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    }
  } catch {
    // ignore fullscreen restriction
  }
  try {
    if (screen.orientation?.lock) {
      await screen.orientation.lock('landscape').catch(() => {});
    }
  } catch {
    // iOS Safari / restricted webviews may disallow orientation.lock
  }
  setTimeout(updateViewportLayout, 180);
}

function updateViewportLayout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  const isPortrait = h > w && (isTouchDevice || w < 900);
  const overlay = $('rotate-overlay');
  if (overlay) {
    overlay.classList.toggle('hidden', !isPortrait || state.rotateDismissed);
  }
}

$('btn-rotate-fullscreen')?.addEventListener('click', async () => {
  sound.ensure();
  sound.playClick();
  await enterFullscreenLandscape();
  // If browser still blocks locking portrait -> landscape, keep overlay dismissible
  setTimeout(updateViewportLayout, 250);
});
$('btn-rotate-dismiss')?.addEventListener('click', () => {
  state.rotateDismissed = true;
  updateViewportLayout();
});

['btn-fullscreen-title', 'btn-mp-fs', 'btn-pause-fs', 'mob-fs'].forEach((id) => {
  $(id)?.addEventListener('click', () => {
    sound.ensure();
    sound.playClick();
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    } else {
      enterFullscreenLandscape();
    }
  });
});

// Mobile Top-Right Quick Action Bar
$('mob-chat')?.addEventListener('click', () => {
  if (state.mode === 'menu' || state.dead) return;
  toggleChat(!state.chatOpen, '');
});
$('mob-inv')?.addEventListener('click', () => {
  if (state.mode === 'menu' || state.dead) return;
  toggleInventory(!state.inventoryOpen);
});
$('mob-fly')?.addEventListener('click', () => {
  if (!player.canFly) return;
  const flying = player.toggleFlight();
  showToast(flying ? 'Chế độ bay: Bật' : 'Chế độ bay: Tắt');
});
$('mob-menu')?.addEventListener('click', () => {
  if (state.mode === 'menu' || state.dead) return;
  togglePause(!state.paused);
});
$('chat-send-btn')?.addEventListener('click', () => {
  submitChat($('chat-input').value);
  toggleChat(false);
});

// Virtual Floating Analog Joystick (smooth 360° movement + outer-ring auto-sprint)
const joyBase = $('joy-base');
const joyStick = $('joy-stick');
let joyTouchId = null;

function resetJoystick() {
  joyTouchId = null;
  player.analogMove.x = 0;
  player.analogMove.z = 0;
  player.analogSprint = false;
  if (joyStick) joyStick.style.transform = 'translate(0px, 0px)';
  joyBase?.classList.remove('sprinting');
}

function updateJoystickFromTouch(touch) {
  if (!joyBase || !joyStick) return;
  const rect = joyBase.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxR = rect.width * 0.4;
  let dx = touch.clientX - cx;
  let dy = touch.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyStick.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

  const normX = dx / maxR;
  const normY = -dy / maxR; // up on screen = forward (+z)
  const mag = Math.hypot(normX, normY);
  const deadzone = 0.14;
  if (mag < deadzone) {
    player.analogMove.x = 0;
    player.analogMove.z = 0;
    player.analogSprint = false;
    joyBase.classList.remove('sprinting');
  } else {
    player.analogMove.x = normX;
    player.analogMove.z = normY;
    const isSprint = mag > 0.84 && normY > 0.45;
    player.analogSprint = isSprint;
    joyBase.classList.toggle('sprinting', isSprint);
  }
}

joyBase?.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  sound.ensure();
  if (joyTouchId === null && e.changedTouches.length > 0) {
    const t = e.changedTouches[0];
    joyTouchId = t.identifier;
    updateJoystickFromTouch(t);
  }
}, { passive: false });
joyBase?.addEventListener('touchmove', (e) => {
  e.preventDefault();
  e.stopPropagation();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      updateJoystickFromTouch(t);
    }
  }
}, { passive: false });
const onJoyEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) resetJoystick();
  }
};
joyBase?.addEventListener('touchend', onJoyEnd, { passive: true });
joyBase?.addEventListener('touchcancel', onJoyEnd, { passive: true });

// Sneak / Fly-Down toggle pill
const sneakBtn = $('touch-sneak');
sneakBtn?.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (player.flying) {
    player.keys.sneak = true;
    sneakBtn.classList.add('active');
  } else {
    player.keys.sneak = !player.keys.sneak;
    sneakBtn.classList.toggle('active', player.keys.sneak);
    showToast(player.keys.sneak ? 'Đang cúi' : 'Đứng thẳng');
  }
}, { passive: false });
sneakBtn?.addEventListener('touchend', (e) => {
  e.stopPropagation();
  if (player.flying) {
    player.keys.sneak = false;
    sneakBtn.classList.remove('active');
  }
}, { passive: true });

// Jump button (double-tap toggles creative flight!)
let lastTouchJumpTap = 0;
const jumpBtn = $('touch-jump');
jumpBtn?.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  sound.ensure();
  const now = performance.now();
  if (now - lastTouchJumpTap < 300 && player.canFly) {
    const flying = player.toggleFlight();
    showToast(flying ? 'Chế độ bay: Bật' : 'Chế độ bay: Tắt');
  }
  lastTouchJumpTap = now;
  player.keys.jump = true;
  jumpBtn.classList.add('pressed');
}, { passive: false });
const onJumpEnd = (e) => {
  e.stopPropagation();
  player.keys.jump = false;
  jumpBtn?.classList.remove('pressed');
};
jumpBtn?.addEventListener('touchend', onJumpEnd, { passive: true });
jumpBtn?.addEventListener('touchcancel', onJumpEnd, { passive: true });

// Hold-to-mine and tap/hold-to-place buttons
let breakHoldTimer = null;
let placeHoldTimer = null;
const breakBtn = $('touch-break');
const placeBtn = $('touch-place');

breakBtn?.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  sound.ensure();
  breakBtn.classList.add('pressed');
  if (state.mode === 'singleplayer' && state.spGamemode === 'survival') {
    state.breaking = true;
  } else {
    breakTargetBlock();
    clearInterval(breakHoldTimer);
    breakHoldTimer = setInterval(breakTargetBlock, 240);
  }
}, { passive: false });
const stopBreakHold = () => {
  clearInterval(breakHoldTimer);
  breakHoldTimer = null;
  state.breaking = false;
  state.breakProgress = 0;
  crackMesh.visible = false;
  breakBtn?.classList.remove('pressed');
};
breakBtn?.addEventListener('touchend', stopBreakHold, { passive: true });
breakBtn?.addEventListener('touchcancel', stopBreakHold, { passive: true });

placeBtn?.addEventListener('touchstart', (e) => {
  e.preventDefault();
  e.stopPropagation();
  sound.ensure();
  placeBtn.classList.add('pressed');
  placeTargetBlock();
  clearInterval(placeHoldTimer);
  placeHoldTimer = setInterval(placeTargetBlock, 280);
}, { passive: false });
const stopPlaceHold = () => {
  clearInterval(placeHoldTimer);
  placeHoldTimer = null;
  placeBtn?.classList.remove('pressed');
};
placeBtn?.addEventListener('touchend', stopPlaceHold, { passive: true });
placeBtn?.addEventListener('touchcancel', stopPlaceHold, { passive: true });

// Independent multi-touch camera look on canvas (works simultaneously with joystick & buttons!)
let touchLookId = null;
let touchLast = { x: 0, y: 0 };
canvas.addEventListener('touchstart', (e) => {
  if (state.mode === 'menu' || state.paused || state.chatOpen || state.inventoryOpen || state.dead) return;
  sound.ensure();
  for (const t of e.changedTouches) {
    if (touchLookId === null && t.identifier !== joyTouchId) {
      touchLookId = t.identifier;
      touchLast = { x: t.clientX, y: t.clientY };
      break;
    }
  }
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (state.mode === 'menu' || state.paused || state.chatOpen || state.inventoryOpen || state.dead) return;
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      e.preventDefault();
      player.handleMouseDelta((t.clientX - touchLast.x) * 1.9, (t.clientY - touchLast.y) * 1.9);
      touchLast = { x: t.clientX, y: t.clientY };
      break;
    }
  }
}, { passive: false });
const endTouchLook = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId) {
      touchLookId = null;
      break;
    }
  }
};
canvas.addEventListener('touchend', endTouchLook, { passive: true });
canvas.addEventListener('touchcancel', endTouchLook, { passive: true });

window.addEventListener('resize', updateViewportLayout);
window.addEventListener('orientationchange', () => setTimeout(updateViewportLayout, 180));
updateViewportLayout();

// Sky & day/night cycle update
function updateSky(dt) {
  if (state.mode === 'singleplayer' && !state.paused) {
    state.timeOfDay = (state.timeOfDay + dt * 22) % 24000;
  }
  const t = ((state.timeOfDay % 24000) + 24000) % 24000;
  const angle = ((t - 6000) / 24000) * Math.PI * 2;
  const sunHeight = Math.cos(angle);
  const dayFactor = Math.max(0, Math.min(1, (sunHeight + 0.25) / 0.85));

  const dayColor = new THREE.Color(0x88c0f0);
  const sunsetColor = new THREE.Color(0xe69560);
  const nightColor = new THREE.Color(0x131b2e);

  let skyColor;
  if (sunHeight > 0.22) {
    skyColor = dayColor.clone();
  } else if (sunHeight > -0.22) {
    const f = (sunHeight + 0.22) / 0.44;
    skyColor = nightColor.clone().lerp(sunsetColor, Math.sin(f * Math.PI)).lerp(dayColor, f * 0.85);
  } else {
    skyColor = nightColor.clone();
  }

  scene.background.copy(skyColor);
  scene.fog.color.copy(skyColor);
  sunLight.intensity = 0.3 + dayFactor * 1.1;
  hemiLight.intensity = 0.45 + dayFactor * 1.0;

  const anchor = camera.position;
  sunMesh.position.set(
    anchor.x + Math.sin(angle) * 95,
    anchor.y + Math.cos(angle) * 95,
    anchor.z - 25
  );
  moonMesh.position.set(
    anchor.x - Math.sin(angle) * 95,
    anchor.y - Math.cos(angle) * 95,
    anchor.z - 25
  );
  sunLight.position.copy(sunMesh.position);

  cloudGroup.position.x = (cloudGroup.position.x + dt * 0.8) % 64;
  starsPoints.position.copy(anchor);
  starMat.opacity = Math.max(0, Math.min(0.95, 1 - dayFactor * 1.4));

  // Underwater blue fog & subtle overlay when eyes are submerged
  const eyeBlock = getBlockDef(world.getBlock(anchor.x, anchor.y, anchor.z));
  const underwater = state.mode !== 'menu' && eyeBlock.name === 'water';
  const uwOverlay = $('underwater-overlay');
  if (uwOverlay) uwOverlay.style.opacity = underwater ? '1' : '0';
  if (underwater) {
    scene.background.setHex(0x1e5ca8);
    scene.fog.color.setHex(0x1e5ca8);
    scene.fog.near = 2;
    scene.fog.far = 16;
  } else {
    scene.fog.near = state.renderRadius * 9;
    scene.fog.far = state.renderRadius * 18;
  }
}

let hungerTickTimer = 0;

// Main Animation Loop
let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Rebuild dirty voxel sections incrementally
  world.rebuildDirty(isTouchDevice ? 4 : (state.mode === 'multiplayer' ? 6 : 8), camera.position);
  particles.update(dt);
  entities.update(dt);

  if (state.mode === 'menu') {
    state.panoramaAngle += dt * 0.08;
    const rad = 28;
    const baseY = getTerrainHeight(0, 0, worldSave.seed) + 15;
    camera.position.set(Math.cos(state.panoramaAngle) * rad, baseY, Math.sin(state.panoramaAngle) * rad);
    camera.lookAt(4, baseY - 12, -4);
    handGroup.visible = false;
    highlightBox.visible = false;
    heldLight.intensity = 0;
    updateSky(dt);
    renderer.render(scene, camera);
    return;
  }

  const frozen = state.paused || state.chatOpen || state.inventoryOpen || state.dead;
  player.update(dt, frozen);

  // Singleplayer living mobs, pickups, Creeper explosions & survival hunger/regen
  if (state.mode === 'singleplayer' && !frozen) {
    const t = ((state.timeOfDay % 24000) + 24000) % 24000;
    const isNight = t > 13000 && t < 23000;
    const isSurv = state.spGamemode === 'survival';
    localMobs.update(
      dt,
      player,
      isNight,
      isSurv,
      (dmg, kx, kz) => applyPlayerDamage(dmg, kx, kz),
      (itemId, name, count) => {
        const resolved = isItemId(itemId) ? itemId : resolveAnyIdByName(name);
        addItemToInv(resolved, count);
        showToast(`+ ${count}× ${getEntryLabel(resolved)}`);
      },
      (ex, ey, ez) => explodeAt(ex, ey, ez, 2)
    );

    if (cropTimers.size > 0) {
      for (const [key, rem] of cropTimers.entries()) {
        const next = rem - dt;
        if (next <= 0) {
          cropTimers.delete(key);
          const [cx, cy, cz] = key.split(',').map(Number);
          const wheatId = BLOCK_BY_NAME.get('wheat')?.id;
          if (wheatId && world.getBlock(cx, cy, cz) === wheatId) {
            particles.burst(cx, cy, cz, wheatId, 6);
          }
        } else {
          cropTimers.set(key, next);
        }
      }
    }

    if (isSurv) {
      hungerTickTimer += dt;
      if (hungerTickTimer >= 3.5) {
        hungerTickTimer = 0;
        if (player.sprinting) state.food = Math.max(0, state.food - 0.25);
        else if (Math.hypot(player.vel.x, player.vel.z) > 1.0) state.food = Math.max(0, state.food - 0.06);
        if (state.food >= 18 && state.health < 20) state.health = Math.min(20, state.health + 1);
        else if (state.food <= 0 && state.health > 1) applyPlayerDamage(1);
        renderVitals();
      }
    }
  }

  // Sync position to real MC server bridge (~15Hz on WS, ~10Hz batched on HTTP fallback)
  const moveInterval = state.bridgeMode === 'http' ? 95 : 65;
  if (state.mode === 'multiplayer' && isBridgeReady() && now - state.lastMoveSend >= moveInterval) {
    state.lastMoveSend = now;
    bridgeSend({
      type: 'move',
      x: player.pos.x,
      y: player.pos.y,
      z: player.pos.z,
      yaw: player.yaw,
      pitch: player.pitch,
      onGround: player.onGround,
    });
  }

  // Camera + walk bob + sprint FOV
  const eye = player.getEyePosition();
  const bobAmp = state.viewBob && player.onGround && Math.hypot(player.vel.x, player.vel.z) > 0.8 ? 0.045 : 0;
  camera.position.set(eye.x, eye.y + Math.sin(player.walkPhase * 2) * bobAmp, eye.z);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  // Dynamic held light when holding Torch / Glowstone / Lava
  const heldSlotObj = state.hotbar[state.heldSlot];
  const heldName = heldSlotObj ? getEntryName(heldSlotObj.id) : '';
  const emitsLight = heldName.includes('torch') || heldName === 'glowstone' || heldName === 'lantern' || heldName === 'sea_lantern';
  heldLight.position.set(eye.x, eye.y, eye.z);
  heldLight.intensity = emitsLight ? 1.8 : 0;

  const targetFov = player.sprinting ? state.baseFov + 8 : state.baseFov;
  if (Math.abs(camera.fov - targetFov) > 0.1) {
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
  }

  // Hand swing & bob
  handGroup.visible = true;
  const sw = Math.sin(player.swingTime * Math.PI);
  handGroup.position.set(
    0.46 + Math.cos(player.walkPhase) * 0.018 * (bobAmp > 0 ? 1 : 0),
    -0.38 + Math.abs(Math.sin(player.walkPhase)) * 0.02 * (bobAmp > 0 ? 1 : 0) + sw * 0.1,
    -0.62 - sw * 0.14
  );
  handGroup.rotation.set(-sw * 0.75, 0, sw * 0.25);

  // Raycast target block & progressive survival mining cracks
  const reachDist = (state.mode === 'singleplayer' && state.spGamemode === 'survival') ? 4.5 : 5.5;
  state.currentTarget = raycastVoxel(world, eye, player.getLookDirection(), reachDist);
  if (state.currentTarget && !frozen) {
    highlightBox.visible = true;
    highlightBox.position.set(
      state.currentTarget.x + 0.5,
      state.currentTarget.y + 0.5,
      state.currentTarget.z + 0.5
    );
    if (state.breaking && state.mode === 'singleplayer' && state.spGamemode === 'survival') {
      const def = getBlockDef(state.currentTarget.id);
      if (def.hardness >= 0) {
        const key = `${state.currentTarget.x},${state.currentTarget.y},${state.currentTarget.z}`;
        if (state.lastBreakKey !== key) {
          state.lastBreakKey = key;
          state.breakProgress = 0;
        }
        const heldId = state.hotbar[state.heldSlot]?.id || 0;
        const toolSpeed = getToolBreakSpeed(heldId, def);
        const breakTime = def.hardness <= 0.02 ? 0.04 : Math.max(0.14, Math.min(4.8, (def.hardness * 0.9) / toolSpeed));
        state.breakProgress += dt / breakTime;
        player.triggerSwing();
        const stage = Math.min(9, Math.floor(state.breakProgress * 10));
        crackMat.map = crackTextures[stage];
        crackMat.needsUpdate = true;
        crackMesh.position.copy(highlightBox.position);
        crackMesh.visible = true;
        if (state.breakProgress >= 1) {
          state.breakProgress = 0;
          state.lastBreakKey = '';
          crackMesh.visible = false;
          breakTargetBlock();
        }
      } else {
        crackMesh.visible = false;
      }
    } else {
      crackMesh.visible = false;
    }
  } else {
    highlightBox.visible = false;
    crackMesh.visible = false;
    state.breakProgress = 0;
  }

  updateSky(dt);
  renderer.render(scene, camera);

  // HUD coordinates & F3 debug
  state.fpsFrames++;
  state.fpsTimer += dt;
  if (state.fpsTimer >= 0.4) {
    state.fps = Math.round(state.fpsFrames / state.fpsTimer);
    state.fpsFrames = 0;
    state.fpsTimer = 0;
  }

  const px = player.pos.x.toFixed(1);
  const py = player.pos.y.toFixed(1);
  const pz = player.pos.z.toFixed(1);
  $('hud-pos-mini').textContent = `XYZ: ${px}, ${py}, ${pz}`;

  if (state.debugOpen) {
    const cx = Math.floor(player.pos.x / 16);
    const cz = Math.floor(player.pos.z / 16);
    const dirNames = ['Bắc (-Z)', 'Tây (-X)', 'Nam (+Z)', 'Đông (+X)'];
    const normYaw = (((-player.yaw * 180) / Math.PI) % 360 + 360) % 360;
    const facing = dirNames[Math.round(normYaw / 90) % 4];
    const targetTxt = state.currentTarget
      ? `${getBlockDef(state.currentTarget.id).name} (h=${getBlockDef(state.currentTarget.id).hardness}) @ ${state.currentTarget.x}, ${state.currentTarget.y}, ${state.currentTarget.z}`
      : 'none';
    $('hud-debug').textContent =
      `CraftWeb v3.0 • MC ${MC_CATALOG_VERSION} (${TOTAL_REGISTERED_BLOCKS} khối, ${ITEM_DEFS.length} vật phẩm) • ${state.mode === 'multiplayer' ? (state.bridgeMode === 'http' ? 'HTTP Bridge' : 'WS Bridge') : 'Local Voxel'}\n` +
      `FPS: ${state.fps} | Tam giác: ${world.triangleCount} | Mob: ${localMobs.mobs.length} | Giáp: ${playerInv.getArmorPoints()}/20 | XP: Lv.${state.xpLevel}\n` +
      `XYZ: ${px} / ${py} / ${pz} | Seed: ${worldSave.seed}\n` +
      `Chunk: ${cx}, ${cz} | Hướng: ${facing}\n` +
      `Nhìn vào: ${targetTxt}\n` +
      `Section: ${world.sections.size} | Rương: ${playerInv.chests.size} | Deltas: ${worldSave.deltas.size}`;
  }
}

requestAnimationFrame(animate);
