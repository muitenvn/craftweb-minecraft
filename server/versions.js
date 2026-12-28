// Open-source Minecraft Java version metadata catalog powered by minecraft-data.
// Contains ZERO proprietary JARs, source code, or copyrighted assets.
import mcData from 'minecraft-data';

// Precomputed metadata avoids loading all 13 minecraft-data bundles into RAM (~108 MB saved on Render Free Tier).
const VERSION_DEFS = [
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

const MAX_PACK_CACHE = 2;
const packCache = new Map();

export function getSupportedVersions() {
  return VERSION_DEFS;
}

export function buildVersionPack(ver) {
  const clean = String(ver || '').trim();
  const entry = VERSION_DEFS.find((v) => v.version === clean);
  if (!entry) return null;
  if (packCache.has(clean)) return packCache.get(clean);

  const data = mcData(clean);
  if (!data) return null;

  const pack = {
    version: clean,
    label: entry.label,
    protocol: data.version?.version ?? entry.protocol,
    blockCount: data.blocksArray?.length ?? entry.blockCount,
    itemCount: data.itemsArray?.length ?? entry.itemCount,
    generatedAt: Date.now(),
    blocks: (data.blocksArray || []).map((b) => b.name),
    items: (data.itemsArray || []).map((i) => i.name),
  };

  if (packCache.size >= MAX_PACK_CACHE) {
    const oldestKey = packCache.keys().next().value;
    packCache.delete(oldestKey);
  }
  packCache.set(clean, pack);
  return pack;
}
