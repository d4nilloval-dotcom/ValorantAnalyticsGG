// Cache for Valorant API responses
const cache: Record<string, { data: any; timestamp: number }> = {};
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

function getCached(key: string): any | null {
  const entry = cache[key];
  if (entry && Date.now() - entry.timestamp < CACHE_TTL) {
    return entry.data;
  }
  return null;
}

function setCache(key: string, data: any): void {
  cache[key] = { data, timestamp: Date.now() };
}

export async function fetchMaps(): Promise<any[]> {
  const cached = getCached('maps');
  if (cached) return cached;

  try {
    const res = await fetch('https://valorant-api.com/v1/maps', { next: { revalidate: 3600 } });
    const json = await res.json();
    const maps = json?.data ?? [];
    setCache('maps', maps);
    return maps;
  } catch (err) {
    console.error('Error fetching maps:', err);
    return [];
  }
}

export async function fetchAgents(): Promise<any[]> {
  const cached = getCached('agents');
  if (cached) return cached;

  try {
    const res = await fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true', { next: { revalidate: 3600 } });
    const json = await res.json();
    const agents = json?.data ?? [];
    setCache('agents', agents);
    return agents;
  } catch (err) {
    console.error('Error fetching agents:', err);
    return [];
  }
}

export async function fetchWeapons(): Promise<any[]> {
  const cached = getCached('weapons');
  if (cached) return cached;

  try {
    const res = await fetch('https://valorant-api.com/v1/weapons', { next: { revalidate: 3600 } });
    const json = await res.json();
    const weapons = json?.data ?? [];
    setCache('weapons', weapons);
    return weapons;
  } catch (err) {
    console.error('Error fetching weapons:', err);
    return [];
  }
}

export interface MapData {
  uuid: string;
  displayName: string;
  displayIcon: string | null;
  listViewIcon: string | null;
  listViewIconTall: string | null;
  splash: string | null;
  miniMapUrl: string | null;
  xMultiplier: number;
  xScalarToAdd: number;
  yMultiplier: number;
  yScalarToAdd: number;
}

export function normalizeMapData(raw: any): MapData {
  return {
    uuid: raw?.uuid ?? '',
    displayName: raw?.displayName ?? 'Unknown',
    displayIcon: raw?.displayIcon ?? null,
    listViewIcon: raw?.listViewIcon ?? null,
    listViewIconTall: raw?.listViewIconTall ?? null,
    splash: raw?.splash ?? null,
    miniMapUrl: raw?.displayIcon ?? null,
    xMultiplier: raw?.xMultiplier ?? 0,
    xScalarToAdd: raw?.xScalarToAdd ?? 0,
    yMultiplier: raw?.yMultiplier ?? 0,
    yScalarToAdd: raw?.yScalarToAdd ?? 0,
  };
}

/**
 * Convert world coordinates to normalized [0,1] coordinates for map overlay.
 * CRITICAL: yMultiplier is already negative, do NOT apply additional 1-ny inversion.
 */
export function worldToNormalized(
  worldX: number,
  worldY: number,
  map: MapData
): { nx: number; ny: number } {
  const nx = worldX * map.xMultiplier + map.xScalarToAdd;
  const ny = worldY * map.yMultiplier + map.yScalarToAdd;
  return { nx: Math.max(0, Math.min(1, nx)), ny: Math.max(0, Math.min(1, ny)) };
}
