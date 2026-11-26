import type { HighScoreEntry, TaxiColor } from './types';

export const MAX_HIGHSCORES = 5;

export function sortHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  return [...entries]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.drops - a.drops;
    })
    .slice(0, MAX_HIGHSCORES);
}

export function insertHighScore(
  entries: HighScoreEntry[],
  candidate: HighScoreEntry
): { updated: HighScoreEntry[]; rank: number | null } {
  const cleanName = candidate.name.trim().slice(0, 24) || 'Driver';
  const normalized: HighScoreEntry = {
    ...candidate,
    name: cleanName,
  };

  const combined = [...entries, normalized].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.drops - a.drops;
  });

  const idx = combined.findIndex(
    (e) =>
      e.name === normalized.name &&
      e.score === normalized.score &&
      e.drops === normalized.drops &&
      e.date === normalized.date
  );

  const updated = combined.slice(0, MAX_HIGHSCORES);
  const madeList = idx >= 0 && idx < MAX_HIGHSCORES;

  return {
    updated,
    rank: madeList ? idx + 1 : null,
  };
}

/**
 * Parses highscores.txt format:
 * Each line: name|score|taxiColor|drops|date
 */
export function parseHighScoresText(raw: string): HighScoreEntry[] {
  if (!raw || !raw.trim()) return [];
  const entries: HighScoreEntry[] = [];
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split('|');
    if (parts.length < 2) continue;

    const name = parts[0].trim();
    const score = Number.parseInt(parts[1], 10);
    if (!name || Number.isNaN(score)) continue;

    const taxiColor: TaxiColor = parts[2] === 'red' ? 'red' : 'yellow';
    const drops = Number.parseInt(parts[3] ?? '0', 10);
    const date = (parts[4] ?? '').trim() || new Date().toISOString().slice(0, 10);

    entries.push({
      name,
      score,
      taxiColor,
      drops: Number.isNaN(drops) ? 0 : drops,
      date,
    });
  }

  return sortHighScores(entries);
}

export function serializeHighScoresText(entries: HighScoreEntry[]): string {
  const top = sortHighScores(entries);
  if (top.length === 0) return '';
  return (
    top
      .map(
        (e) =>
          `${e.name.replace(/\|/g, '')}|${Math.round(e.score)}|${e.taxiColor}|${Math.round(e.drops)}|${e.date}`
      )
      .join('\n') + '\n'
  );
}
