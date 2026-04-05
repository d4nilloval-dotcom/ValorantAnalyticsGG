const HENRIK_BASE = 'https://api.henrikdev.xyz/valorant';

export interface NormalizedMatch {
  matchId: string;
  mapName: string;
  mapId: string;
  mode: string;
  startedAt: string;
  duration: number;
  roundsPlayed: number;
  blueScore: number;
  redScore: number;
  players: NormalizedPlayer[];
  rounds: NormalizedRound[];
  kills: NormalizedKill[];
}

export interface NormalizedPlayer {
  puuid: string;
  name: string;
  tag: string;
  team: string;
  agent: string;
  agentIcon: string;
  kills: number;
  deaths: number;
  assists: number;
  score: number;
  acs: number;
  headshots: number;
  bodyshots: number;
  legshots: number;
  headshotPct: number;
  firstBloods: number;
  plants: number;
  defuses: number;
  damageDealt: number;
  damageReceived: number;
}

export interface NormalizedKill {
  round: number;
  killer: string;
  killerTeam: string;
  victim: string;
  victimTeam: string;
  weapon: string;
  headshot: boolean;
  assistants: string[];
  killerX: number;
  killerY: number;
  victimX: number;
  victimY: number;
  roundTimeMs: number;
}

export interface RoundPlayerStat {
  puuid: string;
  name: string;
  team: string;
  agent: string;
  kills: number;
  deaths: number;
  assists: number;
  score: number;
  economy: {
    loadoutValue: number;
    spent: number;
    remaining: number;
    weapon: string;
    armor: string;
  };
  damage: number;
}

export interface NormalizedRound {
  roundNum: number;
  winnerTeam: string;
  winCondition: string;
  blueScore: number;
  redScore: number;
  blueEconomy: number;
  redEconomy: number;
  plantEvents: any[];
  defuseEvents: any[];
  playerStats: RoundPlayerStat[];
}

function safeNumber(val: any): number {
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

export function normalizeMatchData(raw: any): NormalizedMatch | null {
  try {
    const data = raw?.data ?? raw;
    const metadata = data?.metadata ?? {};
    const playersRaw = data?.players?.all_players ?? data?.players ?? [];
    const roundsRaw = data?.rounds ?? [];
    const killsRaw = data?.kills ?? [];
    const teamsRaw = data?.teams ?? {};

    const players: NormalizedPlayer[] = (playersRaw ?? []).map((p: any) => {
      const stats = p?.stats ?? {};
      const totalShots = safeNumber(stats?.headshots) + safeNumber(stats?.bodyshots) + safeNumber(stats?.legshots);
      return {
        puuid: p?.puuid ?? '',
        name: p?.name ?? 'Unknown',
        tag: p?.tag ?? '',
        team: p?.team ?? 'Unknown',
        agent: p?.character ?? p?.agent?.displayName ?? 'Unknown',
        agentIcon: p?.assets?.agent?.small ?? '',
        kills: safeNumber(stats?.kills),
        deaths: safeNumber(stats?.deaths),
        assists: safeNumber(stats?.assists),
        score: safeNumber(stats?.score),
        acs: Math.round(safeNumber(stats?.score) / Math.max(1, roundsRaw?.length ?? 1)),
        headshots: safeNumber(stats?.headshots),
        bodyshots: safeNumber(stats?.bodyshots),
        legshots: safeNumber(stats?.legshots),
        headshotPct: totalShots > 0 ? Math.round((safeNumber(stats?.headshots) / totalShots) * 100) : 0,
        firstBloods: safeNumber(p?.behavior?.first_bloods ?? 0),
        plants: safeNumber(p?.behavior?.plants ?? 0),
        defuses: safeNumber(p?.behavior?.defuses ?? 0),
        damageDealt: safeNumber(p?.damage_made ?? stats?.damage_made ?? 0),
        damageReceived: safeNumber(p?.damage_received ?? stats?.damage_received ?? 0),
      };
    });

    let blueScoreFinal = safeNumber(teamsRaw?.blue?.rounds_won ?? 0);
    let redScoreFinal = safeNumber(teamsRaw?.red?.rounds_won ?? 0);

    // Build puuid->player map for round stats
    const playerMap: Record<string, { name: string; team: string; agent: string }> = {};
    for (const p of (playersRaw ?? [])) {
      if (p?.puuid) {
        playerMap[p.puuid] = {
          name: p?.name ?? 'Unknown',
          team: p?.team ?? 'Unknown',
          agent: p?.character ?? p?.agent?.displayName ?? 'Unknown',
        };
      }
    }

    const rounds: NormalizedRound[] = (Array.isArray(roundsRaw) ? roundsRaw : []).map((r: any, idx: number) => {
      const playerStatsArr = Array.isArray(r?.player_stats) ? r.player_stats : [];
      const roundPlayerStats: RoundPlayerStat[] = playerStatsArr.map((ps: any) => {
        const pInfo = playerMap[ps?.player_puuid ?? ''] ?? { name: 'Unknown', team: 'Unknown', agent: 'Unknown' };
        const econ = ps?.economy ?? {};
        const damageArr = Array.isArray(ps?.damage) ? ps.damage : [];
        const totalDamage = damageArr.reduce((sum: number, d: any) => sum + safeNumber(d?.damage ?? 0), 0);
        return {
          puuid: ps?.player_puuid ?? '',
          name: pInfo.name,
          team: pInfo.team,
          agent: pInfo.agent,
          kills: Array.isArray(ps?.kills) ? ps.kills.length : safeNumber(ps?.kills ?? 0),
          deaths: ps?.was_killed ? 1 : 0,
          assists: safeNumber(ps?.assists ?? 0),
          score: safeNumber(ps?.score ?? 0),
          economy: {
            loadoutValue: safeNumber(econ?.loadout_value ?? 0),
            spent: safeNumber(econ?.spent ?? 0),
            remaining: safeNumber(econ?.remaining ?? 0),
            weapon: econ?.weapon?.name ?? econ?.weapon?.id ?? '',
            armor: econ?.armor?.name ?? econ?.armor?.id ?? '',
          },
          damage: totalDamage,
        };
      });

      // Calculate team economies
      const blueEcon = roundPlayerStats
        .filter(ps => ps.team.toLowerCase() === 'blue')
        .reduce((sum, ps) => sum + ps.economy.loadoutValue, 0);
      const redEcon = roundPlayerStats
        .filter(ps => ps.team.toLowerCase() === 'red')
        .reduce((sum, ps) => sum + ps.economy.loadoutValue, 0);

      return {
        roundNum: idx + 1,
        winnerTeam: r?.winning_team ?? 'Unknown',
        winCondition: r?.end_type ?? 'Unknown',
        blueScore: safeNumber(r?.player_stats?.[0]?.team_score ?? 0),
        redScore: safeNumber(r?.player_stats?.[0]?.enemy_team_score ?? 0),
        blueEconomy: blueEcon || safeNumber(r?.blue_economy ?? 0),
        redEconomy: redEcon || safeNumber(r?.red_economy ?? 0),
        plantEvents: r?.plant_events ? [r.plant_events] : [],
        defuseEvents: r?.defuse_events ? [r.defuse_events] : [],
        playerStats: roundPlayerStats,
      };
    });

    const kills: NormalizedKill[] = (killsRaw ?? []).map((k: any) => ({
      round: safeNumber(k?.round),
      killer: k?.killer_display_name ?? 'Unknown',
      killerTeam: k?.killer_team ?? 'Unknown',
      victim: k?.victim_display_name ?? 'Unknown',
      victimTeam: k?.victim_team ?? 'Unknown',
      weapon: k?.damage_weapon_name ?? k?.damage_weapon_id ?? 'Unknown',
      headshot: k?.damage_type === 'headshot',
      assistants: (k?.assistants ?? []).map((a: any) => a?.assistant_display_name ?? 'Unknown'),
      killerX: safeNumber(k?.player_locations_on_kill?.killer?.x ?? 0),
      killerY: safeNumber(k?.player_locations_on_kill?.killer?.y ?? 0),
      victimX: safeNumber(k?.player_locations_on_kill?.victim?.x ?? 0),
      victimY: safeNumber(k?.player_locations_on_kill?.victim?.y ?? 0),
      roundTimeMs: safeNumber(k?.kill_time_in_round ?? 0),
    }));

    return {
      matchId: metadata?.matchid ?? '',
      mapName: metadata?.map ?? 'Unknown',
      mapId: metadata?.map_id ?? '',
      mode: metadata?.mode ?? 'Unknown',
      startedAt: metadata?.game_start_patched ?? metadata?.game_start ?? '',
      duration: safeNumber(metadata?.game_length ?? 0),
      roundsPlayed: safeNumber(metadata?.rounds_played ?? roundsRaw?.length ?? 0),
      blueScore: blueScoreFinal,
      redScore: redScoreFinal,
      players,
      rounds,
      kills,
    };
  } catch (err) {
    console.error('Error normalizing match:', err);
    return null;
  }
}

export async function fetchMatchHistory(
  name: string,
  tag: string,
  region: string = 'eu',
  mode: string = 'competitive',
  apiKey?: string | null
): Promise<any[]> {
  try {
    const url = `${HENRIK_BASE}/v3/matches/${encodeURIComponent(region)}/${encodeURIComponent(name)}/${encodeURIComponent(tag)}?mode=${mode}&size=10`;
    const headers: Record<string, string> = { 'Accept': 'application/json' };
    if (apiKey) {
      headers['Authorization'] = apiKey;
    }
    const res = await fetch(url, { headers });

    if (!res.ok) {
      const text = await res.text();
      console.error('Henrik API error:', res.status, text);
      if (res.status === 401) {
        throw new Error('HENRIK_UNAUTHORIZED');
      }
      return [];
    }

    const json = await res.json();
    return json?.data ?? [];
  } catch (err: any) {
    if (err?.message === 'HENRIK_UNAUTHORIZED') throw err;
    console.error('Error fetching match history:', err);
    return [];
  }
}
