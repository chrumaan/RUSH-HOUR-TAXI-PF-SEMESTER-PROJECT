import React from 'react';
import { X, Trophy } from 'lucide-react';
import type { HighScoreEntry } from '../game/types';

interface LeaderboardModalProps {
  isOpen: boolean;
  entries: HighScoreEntry[];
  loading: boolean;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  entries,
  loading,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#0b0e14]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#12161f] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" aria-hidden="true" />
            <h2 id="leaderboard-title" className="text-lg font-bold text-slate-100">
              Top 5 Drivers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4">
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-400">
              Loading highscores.txt...
            </p>
          ) : entries.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-slate-300">
                Leaderboard is empty.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Complete a 3-minute shift to record the first high score in highscores.txt.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-slate-800/80">
              {entries.map((entry, idx) => (
                <li
                  key={`${entry.name}-${entry.score}-${idx}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular w-6 text-sm font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-sm ${
                        entry.taxiColor === 'yellow' ? 'bg-[#FACC15]' : 'bg-[#EF4444]'
                      }`}
                      title={entry.taxiColor === 'yellow' ? 'Yellow Cab' : 'Red Cab'}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-100">
                        {entry.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {entry.drops} drops · {entry.date}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-base font-bold text-amber-400 shrink-0">
                    {entry.score} pts
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
