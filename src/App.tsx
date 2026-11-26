import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud, MobileControls } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { LeaderboardModal } from './components/LeaderboardModal';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import { renderSimulation } from './game/renderer';
import {
  createInitialSimulation,
  didPlayerWin,
  extractHudState,
  handleSpaceAction,
  stepSimulation,
  type SimEvent,
} from './game/rules';
import type {
  Direction,
  GameSimulation,
  GameSnapshot,
  GameState,
  HighScoreEntry,
  HudState,
  TaxiChoice,
  TaxiColor,
} from './game/types';

function resolveTaxiColor(choice: TaxiChoice): TaxiColor {
  if (choice === 'yellow' || choice === 'red') return choice;
  return Math.random() < 0.5 ? 'yellow' : 'red';
}

function keyToDirection(key: string): Direction | null {
  switch (key) {
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    default:
      return null;
  }
}

function mapBodyState(state: GameState): string {
  switch (state) {
    case 'TITLE_MENU':
      return 'title';
    case 'PLAYING':
      return 'playing';
    case 'PAUSED':
      return 'paused';
    case 'GAME_OVER':
      return 'gameover';
  }
}

function playSimEvents(events: SimEvent[]) {
  for (const ev of events) {
    switch (ev.type) {
      case 'pickup':
        soundEngine.pickup();
        break;
      case 'dropoff':
        soundEngine.dropoff();
        break;
      case 'overtake':
        soundEngine.overtake();
        break;
      case 'hit_person':
      case 'hit_obstacle':
      case 'hit_car':
        soundEngine.hit();
        break;
      case 'level_up':
        soundEngine.levelUp();
        break;
    }
  }
}

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [gameState, setGameState] = useState<GameState>(() =>
    isAutostart ? 'PLAYING' : 'TITLE_MENU'
  );
  const [playerName, setPlayerName] = useState<string>(isAutostart ? 'Driver 1' : '');
  const [taxiChoice, setTaxiChoice] = useState<TaxiChoice>('yellow');
  const [activeTaxiColor, setActiveTaxiColor] = useState<TaxiColor>('yellow');
  const [muted, setMuted] = useState(false);

  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState<HighScoreEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);

  const simRef = useRef<GameSimulation>(createInitialSimulation('yellow'));
  const [hud, setHud] = useState<HudState>(() => extractHudState(simRef.current));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasPxRef = useRef<number>(640);

  const heldDirStackRef = useRef<Direction[]>([]);
  const touchDirRef = useRef<Direction | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const playerNameRef = useRef<string>(playerName);

  useEffect(() => {
    gameStateRef.current = gameState;
    document.body.dataset.state = mapBodyState(gameState);
  }, [gameState]);

  useEffect(() => {
    playerNameRef.current = playerName;
  }, [playerName]);

  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch('/api/highscores');
      if (res.ok) {
        const data = (await res.json()) as { entries: HighScoreEntry[] };
        setLeaderboardEntries(data.entries ?? []);
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const syncHudIfChanged = useCallback((sim: GameSimulation) => {
    const next = extractHudState(sim);
    setHud((prev) => {
      if (
        prev.score === next.score &&
        prev.timeRemainingSec === next.timeRemainingSec &&
        prev.passengersDropped === next.passengersDropped &&
        prev.overtakes === next.overtakes &&
        prev.taxiColor === next.taxiColor &&
        prev.hasPassenger === next.hasPassenger &&
        prev.adjacentPassenger === next.adjacentPassenger &&
        prev.atDestination === next.atDestination &&
        prev.autoMode === next.autoMode &&
        prev.npcCarCount === next.npcCarCount &&
        prev.npcSpeedLevel === next.npcSpeedLevel &&
        prev.targetReached === next.targetReached &&
        prev.statusBanner === next.statusBanner
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const submitScoreAndEnd = useCallback(async (sim: GameSimulation) => {
    const won = didPlayerWin(sim.score);
    if (won) {
      soundEngine.victory();
    } else {
      soundEngine.gameOver();
    }

    const nameToSave = playerNameRef.current.trim() || 'Driver';
    const frozen: GameSnapshot = {
      playerName: nameToSave,
      taxiColor: sim.taxi.color,
      score: sim.score,
      passengersDropped: sim.passengersDropped,
      overtakes: sim.overtakes,
      collisions: sim.collisions,
      won,
      timeRemainingSec: sim.timeRemainingSec,
      rank: null,
    };

    setSnapshot(frozen);
    setGameState('GAME_OVER');

    try {
      const res = await fetch('/api/highscores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameToSave,
          score: sim.score,
          taxiColor: sim.taxi.color,
          drops: sim.passengersDropped,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          entries: HighScoreEntry[];
          rank: number | null;
        };
        setLeaderboardEntries(data.entries ?? []);
        if (data.rank !== null) {
          setSnapshot((prev) => (prev ? { ...prev, rank: data.rank } : prev));
        }
      }
    } catch {
      // Ignore transient network failures
    }
  }, []);

  const startNewShift = useCallback(
    (name: string, choice: TaxiChoice) => {
      const color = resolveTaxiColor(choice);
      setPlayerName(name);
      playerNameRef.current = name;
      setTaxiChoice(choice);
      setActiveTaxiColor(color);
      setSnapshot(null);
      setLeaderboardOpen(false);
      heldDirStackRef.current = [];
      touchDirRef.current = null;

      const fresh = createInitialSimulation(color);
      simRef.current = fresh;
      setHud(extractHudState(fresh));
      setGameState('PLAYING');

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    []
  );

  const handleRestart = useCallback(() => {
    const name = playerNameRef.current.trim() || 'Driver';
    startNewShift(name, activeTaxiColor);
  }, [activeTaxiColor, startNewShift]);

  const handleToggleAuto = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    simRef.current.autoMode = !simRef.current.autoMode;
    syncHudIfChanged(simRef.current);
  }, [syncHudIfChanged]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSpacePress = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    const events: SimEvent[] = [];
    handleSpaceAction(simRef.current, events);
    playSimEvents(events);
    syncHudIfChanged(simRef.current);
  }, [syncHudIfChanged]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const state = gameStateRef.current;

      if (state === 'PLAYING') {
        const dir = keyToDirection(e.key);
        if (dir) {
          e.preventDefault();
          if (!heldDirStackRef.current.includes(dir)) {
            heldDirStackRef.current.push(dir);
          }
          return;
        }

        if (e.code === 'Space') {
          e.preventDefault();
          if (!e.repeat) {
            handleSpacePress();
          }
          return;
        }

        if ((e.key === 'a' || e.key === 'A') && !e.repeat) {
          e.preventDefault();
          handleToggleAuto();
          return;
        }

        if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) {
          e.preventDefault();
          heldDirStackRef.current = [];
          setGameState('PAUSED');
          return;
        }

        if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
          e.preventDefault();
          handleToggleMute();
          return;
        }

        if ((e.key === 'r' || e.key === 'R') && !e.repeat) {
          e.preventDefault();
          handleRestart();
          return;
        }
      } else if (state === 'PAUSED') {
        if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && !e.repeat) {
          e.preventDefault();
          setGameState('PLAYING');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const dir = keyToDirection(e.key);
      if (dir) {
        heldDirStackRef.current = heldDirStackRef.current.filter((d) => d !== dir);
      }
    };

    const clearInputs = () => {
      heldDirStackRef.current = [];
      touchDirRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [handleRestart, handleSpacePress, handleToggleAuto, handleToggleMute]);

  // Responsive canvas sizing via ResizeObserver
  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const verticalReserve = vw < 768 ? 225 : 130;
      const maxSquare = Math.max(
        280,
        Math.min(vw - 24, vh - verticalReserve, 740)
      );
      const snapped = Math.floor(maxSquare / 20) * 20;
      canvasPxRef.current = snapped;

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = snapped * dpr;
        canvas.height = snapped * dpr;
        canvas.style.width = `${snapped}px`;
        canvas.style.height = `${snapped}px`;
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Main 60 FPS Simulation & Render Loop (mounted once)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDtSec = (now - lastTime) / 1000;
      lastTime = now;

      const state = gameStateRef.current;
      const sim = simRef.current;

      if (state === 'PLAYING') {
        const heldStack = heldDirStackRef.current;
        const activeDir =
          touchDirRef.current ??
          (heldStack.length > 0 ? heldStack[heldStack.length - 1] : null);

        const { shiftEnded, events } = stepSimulation(sim, rawDtSec, activeDir, {
          countDownTimer: true,
        });
        if (events.length > 0) {
          playSimEvents(events);
        }
        syncHudIfChanged(sim);

        if (shiftEnded) {
          submitScoreAndEnd(sim);
        }
      } else if (state === 'TITLE_MENU') {
        // Live traffic backdrop on title screen without ticking the shift clock
        stepSimulation(sim, rawDtSec, null, { countDownTimer: false });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.save();
          ctx.scale(dpr, dpr);
          renderSimulation(ctx, sim, canvasPxRef.current, now);
          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [submitScoreAndEnd, syncHudIfChanged]);

  return (
    <div
      ref={containerRef}
      className="min-h-screen w-full bg-[#0e1116] flex flex-col items-center justify-center px-3 py-3 gap-2.5 select-none"
    >
      {/* Perimeter HUD */}
      {gameState !== 'TITLE_MENU' && (
        <GameHud
          playerName={playerName || 'Driver'}
          hud={hud}
          muted={muted}
          onToggleAuto={handleToggleAuto}
          onToggleMute={handleToggleMute}
          onPause={() => setGameState('PAUSED')}
          onRestart={handleRestart}
        />
      )}

      {/* 20x20 Game Board Canvas */}
      <div className="relative flex items-center justify-center rounded-xl border-2 border-slate-700 bg-white shadow-2xl overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="game-board"
          aria-label="Rush Hour 20 by 20 city driving board"
          className="block"
        />
      </div>

      {/* Mobile Touch Controls below board */}
      {gameState !== 'TITLE_MENU' && (
        <MobileControls
          hasPassenger={hud.hasPassenger}
          onTouchDir={(dir) => {
            touchDirRef.current = dir;
          }}
          onSpaceAction={handleSpacePress}
        />
      )}

      {/* Compact Desktop Control Legend below board */}
      {gameState !== 'TITLE_MENU' && (
        <p className="hidden md:block text-xs text-slate-400 tracking-wide">
          Arrow Keys Drive · Space Pick Up / Drop at Green · A Auto Mode · P Pause · R Restart
        </p>
      )}

      {/* Title Screen */}
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          initialName={playerName}
          initialChoice={taxiChoice}
          onStart={startNewShift}
          onOpenLeaderboard={() => {
            fetchLeaderboard();
            setLeaderboardOpen(true);
          }}
        />
      )}

      {/* Pause & Game Over Modals */}
      <GameModals
        gameState={gameState}
        snapshot={snapshot}
        onResume={() => setGameState('PLAYING')}
        onRestart={handleRestart}
        onQuitToTitle={() => {
          setSnapshot(null);
          const bgSim = createInitialSimulation('yellow');
          simRef.current = bgSim;
          setGameState('TITLE_MENU');
        }}
        onOpenLeaderboard={() => {
          fetchLeaderboard();
          setLeaderboardOpen(true);
        }}
      />

      {/* Top-5 Leaderboard Modal */}
      <LeaderboardModal
        isOpen={leaderboardOpen}
        entries={leaderboardEntries}
        loading={leaderboardLoading}
        onClose={() => setLeaderboardOpen(false)}
      />
    </div>
  );
}
