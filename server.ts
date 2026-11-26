import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  insertHighScore,
  parseHighScoresText,
  serializeHighScoresText,
} from './src/game/leaderboard';
import type { TaxiColor } from './src/game/types';

const PORT = Number(process.env.PORT) || 3000;
const HIGHSCORES_FILE = path.resolve(process.cwd(), 'highscores.txt');

function readHighScoresFromDisk() {
  try {
    if (!fs.existsSync(HIGHSCORES_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(HIGHSCORES_FILE, 'utf-8');
    return parseHighScoresText(raw);
  } catch {
    return [];
  }
}

function writeHighScoresToDisk(rawText: string) {
  fs.writeFileSync(HIGHSCORES_FILE, rawText, 'utf-8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/highscores', (_req, res) => {
    const entries = readHighScoresFromDisk();
    res.json({ entries });
  });

  app.post('/api/highscores', (req, res) => {
    const body = req.body as {
      name?: unknown;
      score?: unknown;
      taxiColor?: unknown;
      drops?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 24) : '';
    const score = typeof body.score === 'number' && Number.isFinite(body.score)
      ? Math.round(body.score)
      : NaN;
    const taxiColor: TaxiColor = body.taxiColor === 'red' ? 'red' : 'yellow';
    const drops = typeof body.drops === 'number' && Number.isFinite(body.drops)
      ? Math.max(0, Math.round(body.drops))
      : 0;

    if (!name || Number.isNaN(score)) {
      res.status(400).json({ error: 'Valid player name and numeric score are required.' });
      return;
    }

    const existing = readHighScoresFromDisk();
    const { updated, rank } = insertHighScore(existing, {
      name,
      score,
      taxiColor,
      drops,
      date: new Date().toISOString().slice(0, 10),
    });

    writeHighScoresToDisk(serializeHighScoresText(updated));
    res.json({ entries: updated, rank });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rush Hour server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
