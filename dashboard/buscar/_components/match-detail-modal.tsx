'use client';

import { useState, useMemo } from 'react';
import { NormalizedMatch, NormalizedPlayer, NormalizedKill, NormalizedRound, RoundPlayerStat } from '@/lib/henrik-api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Copy, FileJson, Crosshair, Swords, Shield, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { matchToJSON, matchToDiscordMarkdown, copyToClipboard } from '@/lib/export-utils';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, BarChart, Bar, Cell } from 'recharts';

interface Props {
  match: { raw: any; normalized: NormalizedMatch };
  onClose: () => void;
}

const teamColor = (t: string) => t?.toLowerCase?.() === 'blue' ? 'text-blue-400' : 'text-red-400';
const teamBg = (t: string) => t?.toLowerCase?.() === 'blue' ? 'bg-blue-500/10 border-blue-500/30' : 'bg-red-500/10 border-red-500/30';

export function MatchDetailModal({ match, onClose }: Props) {
  const norm = match?.normalized;
  if (!norm) return null;

  const players = [...(norm?.players ?? [])].sort((a, b) => (b?.acs ?? 0) - (a?.acs ?? 0));
  const bluePlayers = players.filter(p => p?.team?.toLowerCase?.() === 'blue');
  const redPlayers = players.filter(p => p?.team?.toLowerCase?.() === 'red');
  const kills = norm?.kills ?? [];
  const rounds = norm?.rounds ?? [];

  const handleCopyDiscord = async () => {
    const md = matchToDiscordMarkdown(norm);
    const ok = await copyToClipboard(md);
    if (ok) toast.success('Copiado al portapapeles');
  };
  const handleCopyJSON = async () => {
    const json = matchToJSON(norm);
    const ok = await copyToClipboard(json);
    if (ok) toast.success('JSON copiado');
  };

  const durationMin = norm?.duration ? Math.floor(norm.duration / 60) : 0;
  const durationSec = norm?.duration ? norm.duration % 60 : 0;

  return (
    <Dialog open onOpenChange={() => onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col p-0">
        {/* Header - tracker.gg style */}
        <div className="bg-gradient-to-r from-blue-900/40 via-card to-red-900/40 px-6 py-4 border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Badge variant="outline" className="text-xs">{norm?.mode ?? ''}</Badge>
              <span className="font-display font-bold text-lg">{norm?.mapName ?? 'Unknown'}</span>
              <div className="flex items-center gap-2">
                <span className="text-blue-400 font-mono font-bold text-2xl">{norm?.blueScore ?? 0}</span>
                <span className="text-muted-foreground font-bold">:</span>
                <span className="text-red-400 font-mono font-bold text-2xl">{norm?.redScore ?? 0}</span>
              </div>
              <span className="text-xs text-muted-foreground">{norm?.startedAt ?? ''}</span>
              {durationMin > 0 && (
                <span className="text-xs text-muted-foreground">{durationMin}m {durationSec}s</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleCopyDiscord} className="gap-1 h-7 text-xs">
                <Copy className="h-3 w-3" /> Discord
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopyJSON} className="gap-1 h-7 text-xs">
                <FileJson className="h-3 w-3" /> JSON
              </Button>
            </div>
          </div>
        </div>

        {/* Round timeline strip */}
        <RoundStrip rounds={rounds} />

        <Tabs defaultValue="scoreboard" className="flex-1 overflow-hidden flex flex-col">
          <TabsList className="grid w-full grid-cols-5 mx-0 rounded-none border-b border-border/50">
            <TabsTrigger value="scoreboard">Scoreboard</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="economy">Economía</TabsTrigger>
            <TabsTrigger value="rounds">Rondas</TabsTrigger>
            <TabsTrigger value="duels">Duelos</TabsTrigger>
          </TabsList>

          <TabsContent value="scoreboard" className="flex-1 overflow-auto p-4">
            <ScoreboardTab bluePlayers={bluePlayers} redPlayers={redPlayers} norm={norm} />
          </TabsContent>
          <TabsContent value="performance" className="flex-1 overflow-auto p-4">
            <PerformanceTab players={players} kills={kills} rounds={rounds} norm={norm} />
          </TabsContent>
          <TabsContent value="economy" className="flex-1 overflow-auto p-4">
            <EconomyTab rounds={rounds} bluePlayers={bluePlayers} redPlayers={redPlayers} />
          </TabsContent>
          <TabsContent value="rounds" className="flex-1 overflow-auto p-4">
            <RoundsTab rounds={rounds} kills={kills} />
          </TabsContent>
          <TabsContent value="duels" className="flex-1 overflow-auto p-4">
            <DuelsTab kills={kills} bluePlayers={bluePlayers} redPlayers={redPlayers} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

/* ────────── Round Strip ────────── */
function RoundStrip({ rounds }: { rounds: NormalizedRound[] }) {
  return (
    <div className="flex gap-0.5 px-4 py-2 bg-card/80 overflow-x-auto">
      {rounds.map((r, i) => {
        const isBlue = r.winnerTeam?.toLowerCase?.() === 'blue';
        const isHalf = r.roundNum === 13;
        return (
          <div key={i} className="flex items-center">
            {isHalf && i > 0 && <div className="w-px h-6 bg-muted-foreground/50 mx-1" />}
            <div
              className={`w-6 h-6 rounded-sm flex items-center justify-center text-[9px] font-mono font-bold ${
                isBlue ? 'bg-blue-500/30 text-blue-300' : 'bg-red-500/30 text-red-300'
              }`}
              title={`R${r.roundNum}: ${r.winnerTeam} - ${r.winCondition}`}
            >
              {r.roundNum}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ────────── Scoreboard ────────── */
function ScoreboardTab({ bluePlayers, redPlayers, norm }: {
  bluePlayers: NormalizedPlayer[];
  redPlayers: NormalizedPlayer[];
  norm: NormalizedMatch;
}) {
  const renderTeam = (players: NormalizedPlayer[], teamLabel: string, teamClass: string) => (
    <div className="mb-4">
      <div className={`flex items-center gap-2 mb-2 px-2 py-1 rounded ${teamClass}`}>
        <span className={`font-display font-semibold text-sm ${teamColor(teamLabel)}`}>Team {teamLabel}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-muted-foreground border-b border-border/50">
              <th className="text-left py-1.5 px-2 w-40">Jugador</th>
              <th className="text-center py-1.5 px-1 w-12">ACS</th>
              <th className="text-center py-1.5 px-1 w-10">K</th>
              <th className="text-center py-1.5 px-1 w-10">D</th>
              <th className="text-center py-1.5 px-1 w-10">A</th>
              <th className="text-center py-1.5 px-1 w-12">+/-</th>
              <th className="text-center py-1.5 px-1 w-12">K/D</th>
              <th className="text-center py-1.5 px-1 w-14">DDΔ</th>
              <th className="text-center py-1.5 px-1 w-14">ADR</th>
              <th className="text-center py-1.5 px-1 w-12">HS%</th>
              <th className="text-center py-1.5 px-1 w-10">FK</th>
              <th className="text-center py-1.5 px-1 w-10">P</th>
              <th className="text-center py-1.5 px-1 w-10">D</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p, i) => {
              const kd = p.deaths > 0 ? (p.kills / p.deaths).toFixed(1) : p.kills.toFixed(1);
              const diff = p.kills - p.deaths;
              const ddd = p.damageDealt - p.damageReceived;
              const adr = norm.roundsPlayed > 0 ? Math.round(p.damageDealt / norm.roundsPlayed) : 0;
              return (
                <tr key={p.puuid || i} className="border-b border-border/30 hover:bg-muted/20">
                  <td className="py-1.5 px-2">
                    <div className="flex items-center gap-2">
                      {p.agentIcon && <img src={p.agentIcon} alt={p.agent} className="h-6 w-6 rounded-full" />}
                      <div>
                        <span className="font-medium text-xs">{p.name}</span>
                        <span className="text-muted-foreground ml-1">#{p.tag}</span>
                      </div>
                    </div>
                  </td>
                  <td className="text-center font-mono font-bold">{p.acs}</td>
                  <td className="text-center font-mono text-green-400">{p.kills}</td>
                  <td className="text-center font-mono text-red-400">{p.deaths}</td>
                  <td className="text-center font-mono">{p.assists}</td>
                  <td className={`text-center font-mono ${diff > 0 ? 'text-green-400' : diff < 0 ? 'text-red-400' : ''}`}>
                    {diff > 0 ? `+${diff}` : diff}
                  </td>
                  <td className={`text-center font-mono ${parseFloat(kd) >= 1 ? 'text-green-400' : 'text-red-400'}`}>{kd}</td>
                  <td className={`text-center font-mono ${ddd > 0 ? 'text-green-400' : ddd < 0 ? 'text-red-400' : ''}`}>
                    {ddd > 0 ? `+${ddd}` : ddd}
                  </td>
                  <td className="text-center font-mono">{adr}</td>
                  <td className="text-center font-mono">{p.headshotPct}%</td>
                  <td className="text-center font-mono">{p.firstBloods}</td>
                  <td className="text-center font-mono">{p.plants}</td>
                  <td className="text-center font-mono">{p.defuses}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <ScrollArea className="h-[55vh]">
      {renderTeam(bluePlayers, 'Blue', 'bg-blue-500/5 border border-blue-500/20')}
      {renderTeam(redPlayers, 'Red', 'bg-red-500/5 border border-red-500/20')}
    </ScrollArea>
  );
}

/* ────────── Performance ────────── */
function PerformanceTab({ players, kills, rounds, norm }: {
  players: NormalizedPlayer[];
  kills: NormalizedKill[];
  rounds: NormalizedRound[];
  norm: NormalizedMatch;
}) {
  const [selectedPuuid, setSelectedPuuid] = useState(players[0]?.puuid ?? '');
  const player = players.find(p => p.puuid === selectedPuuid) ?? players[0];
  if (!player) return <p className="text-muted-foreground text-center py-8">Sin datos</p>;

  // Attack vs Defense breakdown (first 12 rounds = team's attack or defense based on team)
  const halfRound = 12;
  const atkRounds = rounds.filter(r => r.roundNum <= halfRound);
  const defRounds = rounds.filter(r => r.roundNum > halfRound);

  const getPlayerKillsInRounds = (roundNums: number[], isKiller: boolean) => {
    return kills.filter(k => {
      if (!roundNums.includes(k.round + 1)) return false;
      return isKiller ? k.killer === player.name : k.victim === player.name;
    }).length;
  };

  const atkKills = getPlayerKillsInRounds(atkRounds.map(r => r.roundNum), true);
  const atkDeaths = getPlayerKillsInRounds(atkRounds.map(r => r.roundNum), false);
  const defKills = getPlayerKillsInRounds(defRounds.map(r => r.roundNum), true);
  const defDeaths = getPlayerKillsInRounds(defRounds.map(r => r.roundNum), false);
  const atkAssists = Math.round(player.assists * (atkRounds.length / Math.max(rounds.length, 1)));
  const defAssists = player.assists - atkAssists;

  // Weapon breakdown
  const weaponStats = useMemo(() => {
    const wm: Record<string, { kills: number; hs: number }> = {};
    for (const k of kills) {
      if (k.killer !== player.name) continue;
      const w = k.weapon || 'Unknown';
      if (!wm[w]) wm[w] = { kills: 0, hs: 0 };
      wm[w].kills++;
      if (k.headshot) wm[w].hs++;
    }
    return Object.entries(wm)
      .sort(([, a], [, b]) => b.kills - a.kills)
      .slice(0, 5);
  }, [kills, player.name]);

  const kd = player.deaths > 0 ? (player.kills / player.deaths).toFixed(2) : player.kills.toFixed(2);
  const adr = norm.roundsPlayed > 0 ? Math.round(player.damageDealt / norm.roundsPlayed) : 0;

  return (
    <ScrollArea className="h-[55vh]">
      {/* Player selector */}
      <div className="mb-4">
        <Select value={selectedPuuid} onValueChange={setSelectedPuuid}>
          <SelectTrigger className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {players.map(p => (
              <SelectItem key={p.puuid} value={p.puuid}>
                <span className={teamColor(p.team)}>{p.name}</span>
                <span className="text-muted-foreground ml-1">({p.agent})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Player card */}
      <div className={`rounded-lg p-4 mb-4 border ${teamBg(player.team)}`}>
        <div className="flex items-center gap-4">
          {player.agentIcon && <img src={player.agentIcon} alt={player.agent} className="h-14 w-14 rounded-full" />}
          <div>
            <h3 className="font-display font-bold text-lg">{player.name} <span className="text-muted-foreground text-sm">#{player.tag}</span></h3>
            <div className="flex gap-6 mt-1 text-sm">
              <div><span className="text-muted-foreground">K/D/A</span> <span className="font-mono font-bold">{player.kills}/{player.deaths}/{player.assists}</span></div>
              <div><span className="text-muted-foreground">K/D</span> <span className="font-mono font-bold">{kd}</span></div>
              <div><span className="text-muted-foreground">ADR</span> <span className="font-mono font-bold">{adr}</span></div>
              <div><span className="text-muted-foreground">ACS</span> <span className="font-mono font-bold">{player.acs}</span></div>
              <div><span className="text-muted-foreground">HS%</span> <span className="font-mono font-bold">{player.headshotPct}%</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Attack vs Defense */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="rounded-lg border border-border/50 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Swords className="h-4 w-4 text-red-400" />
            <span className="font-medium text-sm">Ataque</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-bold font-mono text-green-400">{atkKills}</p>
              <p className="text-[10px] text-muted-foreground">Kills</p>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-red-400">{atkDeaths}</p>
              <p className="text-[10px] text-muted-foreground">Deaths</p>
            </div>
            <div>
              <p className="text-lg font-bold font-mono">{atkDeaths > 0 ? (atkKills / atkDeaths).toFixed(2) : atkKills.toFixed(2)}</p>
              <p className="text-[10px] text-muted-foreground">K/D</p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-border/50 p-3">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-4 w-4 text-blue-400" />
            <span className="font-medium text-sm">Defensa</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-bold font-mono text-green-400">{defKills}</p>
              <p className="text-[10px] text-muted-foreground">Kills</p>
            </div>
            <div>
              <p className="text-lg font-bold font-mono text-red-400">{defDeaths}</p>
              <p className="text-[10px] text-muted-foreground">Deaths</p>
            </div>
            <div>
              <p className="text-lg font-bold font-mono">{defDeaths > 0 ? (defKills / defDeaths).toFixed(2) : defKills.toFixed(2)}</p>
              <p className="text-[10px] text-muted-foreground">K/D</p>
            </div>
          </div>
        </div>
      </div>

      {/* Weapon usage */}
      {weaponStats.length > 0 && (
        <div className="rounded-lg border border-border/50 p-3">
          <h4 className="text-sm font-medium mb-2">Armas</h4>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground border-b border-border/30">
                <th className="text-left py-1">Arma</th>
                <th className="text-center py-1">Kills</th>
                <th className="text-center py-1">HS</th>
              </tr>
            </thead>
            <tbody>
              {weaponStats.map(([weapon, s]) => (
                <tr key={weapon} className="border-b border-border/20">
                  <td className="py-1 font-medium">{weapon}</td>
                  <td className="py-1 text-center font-mono text-green-400">{s.kills}</td>
                  <td className="py-1 text-center font-mono">{s.hs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ScrollArea>
  );
}

/* ────────── Economy ────────── */
function EconomyTab({ rounds, bluePlayers, redPlayers }: {
  rounds: NormalizedRound[];
  bluePlayers: NormalizedPlayer[];
  redPlayers: NormalizedPlayer[];
}) {
  const chartData = rounds.map(r => ({
    round: `R${r.roundNum}`,
    blueLoadout: r.blueEconomy,
    redLoadout: r.redEconomy,
    winner: r.winnerTeam?.toLowerCase?.(),
  }));

  const blueAvgLoadout = rounds.length > 0
    ? Math.round(rounds.reduce((s, r) => s + r.blueEconomy, 0) / rounds.length)
    : 0;
  const redAvgLoadout = rounds.length > 0
    ? Math.round(rounds.reduce((s, r) => s + r.redEconomy, 0) / rounds.length)
    : 0;

  if (rounds.length === 0 || rounds.every(r => r.blueEconomy === 0 && r.redEconomy === 0)) {
    return <p className="text-muted-foreground text-center py-8">Sin datos de economía disponibles</p>;
  }

  return (
    <ScrollArea className="h-[55vh]">
      {/* Avg loadout */}
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="text-sm">
          <span className="text-muted-foreground">Avg Loadout: </span>
          <span className="text-blue-400 font-mono font-bold">${blueAvgLoadout.toLocaleString()}</span>
          <span className="text-muted-foreground mx-2">/</span>
          <span className="text-red-400 font-mono font-bold">${redAvgLoadout.toLocaleString()}</span>
        </div>
      </div>

      {/* Economy chart */}
      <div className="h-52 mb-6">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
            <XAxis dataKey="round" tick={{ fontSize: 9, fill: '#888' }} />
            <YAxis tick={{ fontSize: 9, fill: '#888' }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <RechartsTooltip
              contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: 8, fontSize: 11 }}
              formatter={(value: number, name: string) => [`$${value.toLocaleString()}`, name === 'blueLoadout' ? 'Team Blue' : 'Team Red']}
            />
            <Area type="monotone" dataKey="blueLoadout" stroke="#3b82f6" fill="#3b82f680" strokeWidth={2} />
            <Area type="monotone" dataKey="redLoadout" stroke="#ef4444" fill="#ef444480" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Round win indicator */}
      <div className="flex gap-0.5 px-2 mb-6">
        {rounds.map((r, i) => (
          <div key={i} className={`flex-1 h-3 rounded-sm ${
            r.winnerTeam?.toLowerCase?.() === 'blue' ? 'bg-blue-500/50' : 'bg-red-500/50'
          }`} />
        ))}
      </div>

      {/* Per-round economy table */}
      <div className="overflow-x-auto">
        <table className="w-full text-[10px]">
          <thead>
            <tr className="text-muted-foreground border-b border-border/50">
              <th className="text-left py-1 px-1">Ronda</th>
              <th className="text-center py-1 px-1">Resultado</th>
              <th className="text-center py-1 px-1 text-blue-400">Blue Loadout</th>
              <th className="text-center py-1 px-1 text-red-400">Red Loadout</th>
              <th className="text-left py-1 px-1">Condición</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map(r => (
              <tr key={r.roundNum} className="border-b border-border/20 hover:bg-muted/10">
                <td className="py-1 px-1 font-mono">R{r.roundNum}</td>
                <td className="py-1 px-1 text-center">
                  <span className={`font-bold ${r.winnerTeam?.toLowerCase?.() === 'blue' ? 'text-blue-400' : 'text-red-400'}`}>
                    {r.winnerTeam}
                  </span>
                </td>
                <td className="py-1 px-1 text-center font-mono text-blue-400">${r.blueEconomy.toLocaleString()}</td>
                <td className="py-1 px-1 text-center font-mono text-red-400">${r.redEconomy.toLocaleString()}</td>
                <td className="py-1 px-1">
                  {r.winCondition === 'Eliminated' ? 'Eliminación' : r.winCondition === 'Bomb detonated' ? 'Spike detonado' : r.winCondition === 'Bomb defused' ? 'Spike desactivado' : r.winCondition}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ScrollArea>
  );
}

/* ────────── Rounds ────────── */
function RoundsTab({ rounds, kills }: { rounds: NormalizedRound[]; kills: NormalizedKill[] }) {
  const [selectedRound, setSelectedRound] = useState<number | null>(null);

  const roundKills = selectedRound !== null
    ? kills.filter(k => k.round === selectedRound)
    : [];

  const roundPlayers = selectedRound !== null
    ? (rounds.find(r => r.roundNum === selectedRound + 1)?.playerStats ?? [])
    : [];

  return (
    <ScrollArea className="h-[55vh]">
      {/* Round selector */}
      <div className="flex flex-wrap gap-1 mb-4">
        {rounds.map((r, i) => {
          const isBlue = r.winnerTeam?.toLowerCase?.() === 'blue';
          const isSelected = selectedRound === i;
          return (
            <button
              key={i}
              onClick={() => setSelectedRound(isSelected ? null : i)}
              className={`w-8 h-8 rounded text-[10px] font-mono font-bold border transition-all ${
                isSelected ? 'ring-2 ring-primary' : ''
              } ${isBlue ? 'bg-blue-500/20 border-blue-500/40 text-blue-300' : 'bg-red-500/20 border-red-500/40 text-red-300'}`}
            >
              {r.roundNum}
            </button>
          );
        })}
      </div>

      {selectedRound !== null && rounds[selectedRound] && (
        <div className="space-y-4">
          {/* Round header */}
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-lg">RONDA {selectedRound + 1}</span>
            <Badge variant={rounds[selectedRound].winnerTeam?.toLowerCase?.() === 'blue' ? 'default' : 'destructive'}>
              {rounds[selectedRound].winnerTeam}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {rounds[selectedRound].winCondition === 'Eliminated' ? 'Eliminación'
                : rounds[selectedRound].winCondition === 'Bomb detonated' ? 'Spike detonado'
                : rounds[selectedRound].winCondition === 'Bomb defused' ? 'Spike desactivado'
                : rounds[selectedRound].winCondition}
            </span>
          </div>

          {/* Kill feed for round */}
          {roundKills.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Kill Feed</h4>
              <div className="space-y-1">
                {roundKills.sort((a, b) => a.roundTimeMs - b.roundTimeMs).map((k, i) => (
                  <div key={i} className="flex items-center gap-2 px-2 py-1 rounded bg-secondary/30 text-xs">
                    <span className="text-muted-foreground w-10 font-mono text-[10px]">
                      {Math.floor(k.roundTimeMs / 1000)}s
                    </span>
                    <span className={teamColor(k.killerTeam)}>{k.killer}</span>
                    <Crosshair className="h-3 w-3 text-muted-foreground" />
                    <span className={teamColor(k.victimTeam)}>{k.victim}</span>
                    <span className="ml-auto text-muted-foreground">{k.weapon}</span>
                    {k.headshot && <span className="text-yellow-400 text-[10px]">HS</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Player stats for round */}
          {roundPlayers.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Jugadores esta ronda</h4>
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-muted-foreground border-b border-border/50">
                    <th className="text-left py-1 px-1">Jugador</th>
                    <th className="text-center py-1 px-1">K</th>
                    <th className="text-center py-1 px-1">D</th>
                    <th className="text-center py-1 px-1">Daño</th>
                    <th className="text-center py-1 px-1">Econ</th>
                    <th className="text-left py-1 px-1">Arma</th>
                  </tr>
                </thead>
                <tbody>
                  {roundPlayers.sort((a, b) => b.kills - a.kills || b.damage - a.damage).map((ps, i) => (
                    <tr key={i} className="border-b border-border/20">
                      <td className={`py-1 px-1 font-medium ${teamColor(ps.team)}`}>{ps.name}</td>
                      <td className="py-1 px-1 text-center font-mono text-green-400">{ps.kills}</td>
                      <td className="py-1 px-1 text-center font-mono text-red-400">{ps.deaths}</td>
                      <td className="py-1 px-1 text-center font-mono">{ps.damage}</td>
                      <td className="py-1 px-1 text-center font-mono">${ps.economy.loadoutValue.toLocaleString()}</td>
                      <td className="py-1 px-1 text-muted-foreground">{ps.economy.weapon || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedRound === null && (
        <p className="text-muted-foreground text-center py-8 text-sm">Selecciona una ronda para ver los detalles</p>
      )}
    </ScrollArea>
  );
}

/* ────────── Duels ────────── */
function DuelsTab({ kills, bluePlayers, redPlayers }: {
  kills: NormalizedKill[];
  bluePlayers: NormalizedPlayer[];
  redPlayers: NormalizedPlayer[];
}) {
  // Build duel matrix
  const duelMatrix = useMemo(() => {
    const matrix: Record<string, Record<string, { kills: number; deaths: number }>> = {};
    for (const bp of bluePlayers) {
      matrix[bp.name] = {};
      for (const rp of redPlayers) {
        matrix[bp.name][rp.name] = { kills: 0, deaths: 0 };
      }
    }
    for (const k of kills) {
      const isBlueKiller = bluePlayers.some(p => p.name === k.killer);
      const isRedVictim = redPlayers.some(p => p.name === k.victim);
      const isRedKiller = redPlayers.some(p => p.name === k.killer);
      const isBlueVictim = bluePlayers.some(p => p.name === k.victim);

      if (isBlueKiller && isRedVictim && matrix[k.killer]?.[k.victim]) {
        matrix[k.killer][k.victim].kills++;
      }
      if (isRedKiller && isBlueVictim && matrix[k.victim]?.[k.killer]) {
        matrix[k.victim][k.killer].deaths++;
      }
    }
    return matrix;
  }, [kills, bluePlayers, redPlayers]);

  // Find top rivalry and mismatches
  const duels: { blueP: string; redP: string; blueKills: number; redKills: number; total: number }[] = [];
  for (const [bp, reds] of Object.entries(duelMatrix)) {
    for (const [rp, stats] of Object.entries(reds)) {
      duels.push({ blueP: bp, redP: rp, blueKills: stats.kills, redKills: stats.deaths, total: stats.kills + stats.deaths });
    }
  }
  duels.sort((a, b) => b.total - a.total);
  const topRivalry = duels[0];

  if (kills.length === 0) {
    return <p className="text-muted-foreground text-center py-8">Sin datos de duelos</p>;
  }

  return (
    <ScrollArea className="h-[55vh]">
      {/* Duel matrix */}
      <div className="overflow-x-auto">
        <table className="text-xs">
          <thead>
            <tr>
              <th className="py-2 px-2 text-left text-blue-400">Blue \ Red →</th>
              {redPlayers.map(rp => (
                <th key={rp.puuid} className="py-2 px-2 text-center">
                  <div className="flex flex-col items-center gap-1">
                    {rp.agentIcon && <img src={rp.agentIcon} alt={rp.agent} className="h-6 w-6 rounded-full" />}
                    <span className="text-red-400 text-[10px] whitespace-nowrap">{rp.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bluePlayers.map(bp => (
              <tr key={bp.puuid}>
                <td className="py-2 px-2">
                  <div className="flex items-center gap-2">
                    {bp.agentIcon && <img src={bp.agentIcon} alt={bp.agent} className="h-6 w-6 rounded-full" />}
                    <span className="text-blue-400 text-[10px] whitespace-nowrap">{bp.name}</span>
                  </div>
                </td>
                {redPlayers.map(rp => {
                  const d = duelMatrix[bp.name]?.[rp.name] ?? { kills: 0, deaths: 0 };
                  const isWinning = d.kills > d.deaths;
                  const isLosing = d.kills < d.deaths;
                  return (
                    <td key={rp.puuid} className="py-2 px-2 text-center">
                      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono ${
                        isWinning ? 'bg-green-500/20 text-green-400' :
                        isLosing ? 'bg-red-500/20 text-red-400' :
                        'bg-muted/20'
                      }`}>
                        <span className="text-green-400">{d.kills}</span>
                        <span className="text-muted-foreground">&nbsp;&nbsp;</span>
                        <span className="text-red-400">{d.deaths}</span>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Top rivalry */}
      {topRivalry && topRivalry.total > 0 && (
        <div className="mt-6 p-4 rounded-lg border border-border/50 bg-card/50">
          <h4 className="text-sm font-medium mb-3">Top Rivalidad</h4>
          <div className="flex items-center justify-center gap-6">
            <div className="text-center">
              <span className="text-blue-400 font-bold">{topRivalry.blueP}</span>
              <p className="text-2xl font-mono font-bold text-green-400">{topRivalry.blueKills}</p>
              <p className="text-[10px] text-muted-foreground">Kills</p>
            </div>
            <span className="text-lg font-bold text-muted-foreground">VS</span>
            <div className="text-center">
              <span className="text-red-400 font-bold">{topRivalry.redP}</span>
              <p className="text-2xl font-mono font-bold text-green-400">{topRivalry.redKills}</p>
              <p className="text-[10px] text-muted-foreground">Kills</p>
            </div>
          </div>
        </div>
      )}
    </ScrollArea>
  );
}
