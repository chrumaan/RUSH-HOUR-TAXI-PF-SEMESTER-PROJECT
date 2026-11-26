import React, { useState } from 'react';
import { Trophy, Play, Shuffle } from 'lucide-react';
import type { TaxiChoice } from '../game/types';

interface TitleScreenProps {
  initialName: string;
  initialChoice: TaxiChoice;
  onStart: (name: string, choice: TaxiChoice) => void;
  onOpenLeaderboard: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  initialName,
  initialChoice,
  onStart,
  onOpenLeaderboard,
}) => {
  const [name, setName] = useState(initialName);
  const [choice, setChoice] = useState<TaxiChoice>(initialChoice);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter your driver name to start the shift.');
      return;
    }
    setError(null);
    onStart(trimmed, choice);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center p-4 sm:p-6 bg-[#0b0e14]/85">
      <main className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-[#12161f] p-6 sm:p-8 shadow-2xl">
        {/* Bespoke SVG Title Lockup */}
        <div className="mb-6 flex flex-col items-start gap-3">
          <svg
            viewBox="0 0 320 68"
            className="h-14 w-auto"
            role="img"
            aria-label="Rush Hour Taxi"
          >
            {/* Checkered taxi dispatch stripe */}
            <g transform="translate(0, 4)">
              <rect x="0" y="0" width="12" height="10" fill="#FACC15" />
              <rect x="12" y="0" width="12" height="10" fill="#0F172A" />
              <rect x="24" y="0" width="12" height="10" fill="#FACC15" />
              <rect x="36" y="0" width="12" height="10" fill="#0F172A" />
              <rect x="48" y="0" width="12" height="10" fill="#FACC15" />
              <rect x="60" y="0" width="12" height="10" fill="#EF4444" />
            </g>
            <text
              x="0"
              y="48"
              fill="#F8FAFC"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              fontWeight="800"
              fontSize="38"
              letterSpacing="-1"
            >
              RUSH HOUR
            </text>
            <text
              x="218"
              y="48"
              fill="#FACC15"
              fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              fontWeight="800"
              fontSize="20"
              letterSpacing="1"
            >
              CAB
            </text>
          </svg>
          <p className="text-sm text-slate-300 leading-relaxed">
            Pick up passengers, race to green drop-off zones, and score 100+ points in 3 minutes.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Driver Name Input */}
          <div>
            <label
              htmlFor="driver-name-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2"
            >
              Driver Name
            </label>
            <input
              id="driver-name-input"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Alex Mercer"
              className="w-full rounded-lg border border-slate-600 bg-[#0b0e14] px-4 py-3 text-base text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                {error}
              </p>
            )}
          </div>

          {/* Taxi Selection */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
              Select Taxi
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setChoice('yellow')}
                aria-pressed={choice === 'yellow'}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  choice === 'yellow'
                    ? 'border-amber-400 bg-amber-400/12 text-slate-100'
                    : 'border-slate-700 bg-[#0d1118] text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="inline-block h-3 w-7 rounded-sm bg-[#FACC15] mb-2" />
                <span className="text-sm font-bold whitespace-nowrap">Yellow Cab</span>
                <span className="text-xs text-slate-400 mt-0.5 whitespace-nowrap">Fast · -4 Box · -2 Car</span>
              </button>

              <button
                type="button"
                onClick={() => setChoice('red')}
                aria-pressed={choice === 'red'}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                  choice === 'red'
                    ? 'border-rose-400 bg-rose-500/12 text-slate-100'
                    : 'border-slate-700 bg-[#0d1118] text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="inline-block h-3 w-7 rounded-sm bg-[#EF4444] mb-2" />
                <span className="text-sm font-bold whitespace-nowrap">Red Cab</span>
                <span className="text-xs text-slate-400 mt-0.5 whitespace-nowrap">Tough · -2 Box · -3 Car</span>
              </button>

              <button
                type="button"
                onClick={() => setChoice('random')}
                aria-pressed={choice === 'random'}
                className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  choice === 'random'
                    ? 'border-sky-400 bg-sky-500/12 text-slate-100'
                    : 'border-slate-700 bg-[#0d1118] text-slate-300 hover:border-slate-500'
                }`}
              >
                <Shuffle className="h-4 w-4 text-sky-400 mb-1.5" aria-hidden="true" />
                <span className="text-sm font-bold whitespace-nowrap">Random</span>
                <span className="text-xs text-slate-400 mt-0.5 whitespace-nowrap">Auto-assign cab</span>
              </button>
            </div>
          </div>

          {/* Primary Actions (<= 3 total menu actions) */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="submit"
              data-start="true"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Start Shift
            </button>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Leaderboard
            </button>
          </div>
        </form>
      </main>

      <p className="mt-5 text-center text-xs text-slate-300 tracking-wide">
        Arrow Keys Drive · Space Pickup / Drop · A Auto Mode · P Pause
      </p>
    </div>
  );
};
