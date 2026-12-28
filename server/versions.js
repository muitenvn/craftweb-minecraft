// Open-source Minecraft Java version metadata catalog powered by minecraft-data.
// Contains ZERO proprietary JARs, source code, or copyrighted assets.
import mcData from 'minecraft-data';

const VERSION_DEFS = [
  { version: '26.1', label: 'MC 26.1', tag: 'Mới nhất', bundled: true },
  { version: '1.21.11', label: 'MC 1.21.11', tag: 'Mới' },
  { version: '1.21.8', label: 'MC 1.21.8', tag: 'Ổn định' },
  { version: '1.21.5', label: 'MC 1.21.5', tag: 'Phổ biến' },
  { version: '1.21.4', label: 'MC 1.21.4', tag: 'Phổ biến' },
  { version: '1.21.1', label: 'MC 1.21.1', tag: 'Mod / SMP' },
  { version: '1.20.4', label: 'MC 1.20.4', tag: 'Ổn định' },
  { version: '1.20.1', label: 'MC 1.20.1', tag: 'Phổ biến' },
  { version: '1.19.4', label: 'MC 1.19.4', tag: 'Ổn định' },
  { version: '1.18.2', label: 'MC 1.18.2', tag: 'Hang động' },
  { version: '1.16.5', label: 'MC 1.16.5', tag: 'Nhẹ / Nether' },
  { version: '1.12.2', label: 'MC 1.12.2', tag: 'Nhẹ / Cổ điển' },
  { version: '1.8.9', label: 'MC 1.8.9', tag: 'PvP cổ điển' },
];

const catalogCache = [];
const packCache = new Map();

export function getSupportedVersions() {
  if (catalogCache.length > 0) return catalogCache;
  for (const def of VERSION_DEFS) {
    try {
      const data = mcData(def.version);
      if (!data) continue;
      catalogCache.push({
        version: def.version,
        label: def.label,
        tag: def.tag,
        bundled: Boolean(def.bundled),
        protocol: data.version?.version ?? null,
        blockCount: data.blocksArray?.length ?? 0,
        itemCount: data.itemsArray?.length ?? 0,
      });
    } catch {
      // Skip unsupported version cleanly
    }
  }
  return catalogCache;
}

export function buildVersionPack(ver) {
  const clean = String(ver || '').trim();
  const entry = getSupportedVersions().find((v) => v.version === clean);
  if (!entry) return null;
  if (packCache.has(clean)) return packCache.get(clean);

  const data = mcData(clean);
  if (!data) return null;

  const pack = {
    version: clean,
    label: entry.label,
    protocol: data.version?.version ?? null,
    blockCount: data.blocksArray?.length ?? 0,
    itemCount: data.itemsArray?.length ?? 0,
    generatedAt: Date.now(),
    blocks: (data.blocksArray || []).map((b) => b.name),
    items: (data.itemsArray || []).map((i) => i.name),
  };

  packCache.set(clean, pack);
  return pack;
}
