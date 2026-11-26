import React from 'react';
import { Play, RotateCcw, Home, Trophy } from 'lucide-react';
import type { GameSnapshot, GameState } from '../game/types';

interface GameModalsProps {
  gameState: GameState;
  snapshot: GameSnapshot | null;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
  onOpenLeaderboard: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  gameState,
  snapshot,
  onResume,
  onRestart,
  onQuitToTitle,
  onOpenLeaderboard,
}) => {
  if (gameState === 'PAUSED') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0e14]/80"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-modal-title"
      >
        <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#12161f] p-6 shadow-2xl">
          <h2 id="pause-modal-title" className="text-xl font-bold text-slate-100">
            Shift Paused
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Traffic and shift clock are frozen.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Resume Shift
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Restart Shift
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-transparent px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Title Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'GAME_OVER' && snapshot) {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b0e14]/82"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-modal-title"
      >
        <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#12161f] p-6 sm:p-7 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className={`text-xs font-bold uppercase tracking-wider ${
                  snapshot.won ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {snapshot.won ? 'Shift Target Cleared' : 'Shift Complete'}
              </p>
              <h2
                id="gameover-modal-title"
                className="mt-1 text-2xl font-extrabold text-slate-100"
              >
                {snapshot.won ? 'You Won Rush Hour!' : 'Target Missed (100 pts)'}
              </h2>
            </div>
            {snapshot.rank !== null && (
              <span className="font-mono-tabular text-sm font-bold text-amber-400 whitespace-nowrap">
                Top #{snapshot.rank}
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-slate-300">
            Driver <span className="font-semibold text-slate-100">{snapshot.playerName}</span>{' '}
            ({snapshot.taxiColor === 'yellow' ? 'Yellow Cab' : 'Red Cab'})
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3 border-y border-slate-800 py-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Final Score
              </div>
              <div
                className={`font-mono-tabular mt-1 text-2xl font-bold ${
                  snapshot.won ? 'text-emerald-400' : 'text-slate-100'
                }`}
              >
                {snapshot.score}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Drops
              </div>
              <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-100">
                {snapshot.passengersDropped}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Overtakes
              </div>
              <div className="font-mono-tabular mt-1 text-2xl font-bold text-sky-400">
                {snapshot.overtakes}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Leaderboard
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
            >
              Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
