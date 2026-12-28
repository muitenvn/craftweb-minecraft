// Client-side Version Manager (mobile-launcher style) backed by IndexedDB.
// Stores open-source minecraft-data metadata packs (blocks/items/protocol) locally —
// ZERO copyrighted JARs or binary assets.

const DB_NAME = 'craftweb_versions_db';
const STORE_NAME = 'packs';
const DB_VER = 1;

export const FALLBACK_VERSIONS = [
  { version: '26.1', label: 'MC 26.1', tag: 'Mới nhất', bundled: true, protocol: 775, blockCount: 1168, itemCount: 1506 },
  { version: '1.21.11', label: 'MC 1.21.11', tag: 'Mới', bundled: false, protocol: 774, blockCount: 1166, itemCount: 1505 },
  { version: '1.21.8', label: 'MC 1.21.8', tag: 'Ổn định', bundled: false, protocol: 772, blockCount: 1105, itemCount: 1416 },
  { version: '1.21.5', label: 'MC 1.21.5', tag: 'Phổ biến', bundled: false, protocol: 770, blockCount: 1104, itemCount: 1396 },
  { version: '1.21.4', label: 'MC 1.21.4', tag: 'Phổ biến', bundled: false, protocol: 769, blockCount: 1095, itemCount: 1385 },
  { version: '1.21.1', label: 'MC 1.21.1', tag: 'Mod / SMP', bundled: false, protocol: 767, blockCount: 1060, itemCount: 1333 },
  { version: '1.20.4', label: 'MC 1.20.4', tag: 'Ổn định', bundled: false, protocol: 765, blockCount: 1058, itemCount: 1312 },
  { version: '1.20.1', label: 'MC 1.20.1', tag: 'Phổ biến', bundled: false, protocol: 763, blockCount: 1003, itemCount: 1255 },
  { version: '1.19.4', label: 'MC 1.19.4', tag: 'Ổn định', bundled: false, protocol: 762, blockCount: 998, itemCount: 1228 },
  { version: '1.18.2', label: 'MC 1.18.2', tag: 'Hang động', bundled: false, protocol: 758, blockCount: 898, itemCount: 1100 },
  { version: '1.16.5', label: 'MC 1.16.5', tag: 'Nhẹ / Nether', bundled: false, protocol: 754, blockCount: 763, itemCount: 975 },
  { version: '1.12.2', label: 'MC 1.12.2', tag: 'Nhẹ / Cổ điển', bundled: false, protocol: 340, blockCount: 254, itemCount: 410 },
  { version: '1.8.9', label: 'MC 1.8.9', tag: 'PvP cổ điển', bundled: false, protocol: 47, blockCount: 198, itemCount: 336 },
];

const memFallback = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB unavailable'));
    }
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'version' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listCachedVersionKeys() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => {
        db.close();
        resolve(new Set((req.result || []).map(String)));
      };
      req.onerror = () => {
        db.close();
        reject(req.error);
      };
    });
  } catch {
    return new Set(memFallback.keys());
  }
}

export async function saveVersionPack(pack) {
  if (!pack?.version) return;
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(pack);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    memFallback.set(pack.version, pack);
  }
}

export async function deleteVersionPack(version) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(version);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch {
    memFallback.delete(version);
  }
}

export async function fetchVersionCatalog(bridgeBase = '') {
  try {
    const res = await fetch(`${bridgeBase}/api/versions`);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data.versions) && data.versions.length > 0) {
        return data.versions;
      }
    }
  } catch {
    // Offline or bridge unreachable — use built-in fallback list
  }
  return FALLBACK_VERSIONS;
}

export async function downloadVersionPack(version, bridgeBase = '', onProgress = null) {
  if (onProgress) onProgress(15);
  const res = await fetch(`${bridgeBase}/api/versions/${encodeURIComponent(version)}`);
  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.includes('application/json')) {
    throw new Error(`Không tải được gói ${version} (HTTP ${res.status}). Hãy kiểm tra Bridge Server.`);
  }
  if (onProgress) onProgress(65);
  const data = await res.json();
  if (!data?.ok || !data?.pack) {
    throw new Error(data?.error || 'Dữ liệu gói phiên bản không hợp lệ.');
  }
  await saveVersionPack(data.pack);
  if (onProgress) onProgress(100);
  return data.pack;
}
