import { NormalizedMatch, NormalizedPlayer } from './henrik-api';

export function matchToJSON(match: NormalizedMatch | null): string {
  if (!match) return '{}';
  return JSON.stringify(match, null, 2);
}

export function matchToDiscordMarkdown(match: NormalizedMatch | null): string {
  if (!match) return '';
  const lines: string[] = [];
  lines.push(`**${match?.mapName ?? 'Unknown'} - ${match?.mode ?? 'Unknown'}**`);
  lines.push(`${match?.blueScore ?? 0} - ${match?.redScore ?? 0}`);
  lines.push('');
  lines.push('```');
  lines.push('Player          | K  | D  | A  | ACS | HS%');
  lines.push('----------------|----|----|----|----|----');

  const players = match?.players ?? [];
  const sorted = [...players].sort((a: NormalizedPlayer, b: NormalizedPlayer) => (b?.acs ?? 0) - (a?.acs ?? 0));
  for (const p of sorted) {
    const name = (p?.name ?? 'Unknown').padEnd(16).slice(0, 16);
    lines.push(
      `${name}| ${String(p?.kills ?? 0).padStart(2)} | ${String(p?.deaths ?? 0).padStart(2)} | ${String(p?.assists ?? 0).padStart(2)} | ${String(p?.acs ?? 0).padStart(3)} | ${String(p?.headshotPct ?? 0).padStart(2)}%`
    );
  }
  lines.push('```');
  return lines.join('\n');
}

export function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}
