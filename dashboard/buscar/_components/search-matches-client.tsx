'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Search, Download, Eye, Loader2, Trophy, Skull, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { REGIONS } from '@/lib/constants';
import { NormalizedMatch } from '@/lib/henrik-api';
import { MatchDetailModal } from './match-detail-modal';

export function SearchMatchesClient() {
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [region, setRegion] = useState('eu');
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<Array<{ raw: any; normalized: NormalizedMatch }>>([]);
  const [selectedMatch, setSelectedMatch] = useState<{ raw: any; normalized: NormalizedMatch } | null>(null);
  const [importing, setImporting] = useState<Record<string, boolean>>({});

  const handleSearch = async () => {
    if (!name || !tag) {
      toast.error('Introduce nombre y tag (ej: Player#TAG)');
      return;
    }
    setLoading(true);
    setMatches([]);
    try {
      const res = await fetch(`/api/matches/search?name=${encodeURIComponent(name)}&tag=${encodeURIComponent(tag)}&region=${region}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error ?? 'Error al buscar');
        return;
      }
      setMatches(data?.matches ?? []);
      if ((data?.matches ?? []).length === 0) {
        toast.info('No se encontraron partidas');
      }
    } catch {
      toast.error('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (match: { raw: any; normalized: NormalizedMatch }) => {
    const mId = match?.normalized?.matchId;
    if (!mId) return;
    setImporting((prev) => ({ ...(prev ?? {}), [mId]: true }));
    try {
      const res = await fetch('/api/matches/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: mId,
          rawData: match.raw,
          mapName: match?.normalized?.mapName,
          mode: match?.normalized?.mode,
          startedAt: match?.normalized?.startedAt,
        }),
      });
      if (res.ok) {
        toast.success('Partida importada');
      } else {
        toast.error('Error al importar');
      }
    } catch {
      toast.error('Error al importar');
    } finally {
      setImporting((prev) => ({ ...(prev ?? {}), [mId]: false }));
    }
  };

  const handleRiotIdInput = (val: string) => {
    if (val?.includes?.('#')) {
      const parts = val.split('#');
      setName(parts?.[0] ?? '');
      setTag(parts?.[1] ?? '');
    } else {
      setName(val);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label className="mb-2 block">Riot ID (Nombre#Tag)</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Nombre"
                  value={name}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleRiotIdInput(e.target.value)}
                  className="flex-1"
                />
                <span className="flex items-center text-muted-foreground font-bold">#</span>
                <Input
                  placeholder="Tag"
                  value={tag}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTag(e.target.value)}
                  className="w-28"
                />
              </div>
            </div>
            <div className="w-40">
              <Label className="mb-2 block">Región</Label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full h-10 rounded-lg border border-input bg-background px-3 text-sm"
              >
                {REGIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <Button onClick={handleSearch} disabled={loading} className="gap-2">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Buscar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {matches.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display font-semibold text-lg">
            {matches.length} partida{matches.length !== 1 ? 's' : ''} encontrada{matches.length !== 1 ? 's' : ''}
          </h3>
          {matches.map((m: any, idx: number) => {
            const norm = m?.normalized as NormalizedMatch;
            if (!norm) return null;
            const isWin = (norm?.blueScore ?? 0) > (norm?.redScore ?? 0);
            return (
              <Card key={norm?.matchId ?? idx} className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/20 transition-all">
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <div className={`w-1 h-12 rounded-full ${isWin ? 'bg-green-500' : 'bg-red-500'}`} />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-semibold">{norm?.mapName ?? 'Unknown'}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">
                            {norm?.mode ?? 'Unknown'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Trophy className="h-3 w-3" />
                            {norm?.blueScore ?? 0} - {norm?.redScore ?? 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {norm?.roundsPlayed ?? 0} rondas
                          </span>
                          <span className="text-xs">{norm?.startedAt ?? ''}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={() => setSelectedMatch(m)}
                      >
                        <Eye className="h-3 w-3" /> Ver
                      </Button>
                      <Button
                        size="sm"
                        className="gap-1"
                        onClick={() => handleImport(m)}
                        disabled={importing?.[norm?.matchId ?? ''] ?? false}
                      >
                        {importing?.[norm?.matchId ?? ''] ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Download className="h-3 w-3" />
                        )}
                        Importar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {selectedMatch && (
        <MatchDetailModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </div>
  );
}
