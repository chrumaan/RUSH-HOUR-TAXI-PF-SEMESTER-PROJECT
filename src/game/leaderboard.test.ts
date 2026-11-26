import test from 'node:test';
import assert from 'node:assert/strict';
import {
  insertHighScore,
  parseHighScoresText,
  serializeHighScoresText,
} from './leaderboard';
import type { HighScoreEntry } from './types';

test('parses empty highscores.txt as empty list', () => {
  assert.deepEqual(parseHighScoresText(''), []);
  assert.deepEqual(parseHighScoresText('   \n  '), []);
});

test('keeps top 5 scores sorted and drops lowest when 6th higher score enters', () => {
  let list: HighScoreEntry[] = [];
  const sample: HighScoreEntry[] = [
    { name: 'Ali', score: 80, taxiColor: 'yellow', drops: 7, date: '2026-11-26' },
    { name: 'Sara', score: 120, taxiColor: 'red', drops: 11, date: '2026-11-26' },
    { name: 'Zain', score: 95, taxiColor: 'yellow', drops: 8, date: '2026-11-26' },
    { name: 'Hina', score: 110, taxiColor: 'red', drops: 10, date: '2026-11-26' },
    { name: 'Omar', score: 70, taxiColor: 'yellow', drops: 6, date: '2026-11-26' },
  ];

  for (const entry of sample) {
    list = insertHighScore(list, entry).updated;
  }
  assert.equal(list.length, 5);
  assert.equal(list[0].name, 'Sara');
  assert.equal(list[4].name, 'Omar');

  // New score beats Omar (70) -> Omar is removed, new score enters
  const res = insertHighScore(list, {
    name: 'Bilal',
    score: 105,
    taxiColor: 'yellow',
    drops: 9,
    date: '2026-11-26',
  });
  assert.equal(res.rank, 3);
  assert.equal(res.updated.length, 5);
  assert.equal(res.updated.some((e) => e.name === 'Omar'), false);
  assert.equal(res.updated.some((e) => e.name === 'Bilal'), true);

  // Round-trip highscores.txt serialization
  const raw = serializeHighScoresText(res.updated);
  const parsed = parseHighScoresText(raw);
  assert.deepEqual(parsed, res.updated);
});
