import React from 'react';
import {
  Bot,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import type { Direction, HudState } from '../game/types';

interface GameHudProps {
  playerName: string;
  hud: HudState;
  muted: boolean;
  onToggleAuto: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
}

interface MobileControlsProps {
  hasPassenger: boolean;
  onTouchDir: (dir: Direction | null) => void;
  onSpaceAction: () => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  playerName,
  hud,
  muted,
  onToggleAuto,
  onToggleMute,
  onPause,
  onRestart,
}) => {
  const urgentTime = hud.timeRemainingSec <= 30;

  let promptText = 'Drive next to a passenger';
  let promptAccent = 'text-slate-300';
  if (hud.atDestination) {
    promptText = 'Press SPACE to drop off (+10)';
    promptAccent = 'text-emerald-400 font-bold';
  } else if (hud.hasPassenger) {
    promptText = 'Drive to the GREEN destination';
    promptAccent = 'text-emerald-400';
  } else if (hud.adjacentPassenger) {
    promptText = 'Press SPACE to pick up';
    promptAccent = 'text-amber-300 font-bold';
  }

  return (
    <div className="w-full max-w-[740px] flex flex-col gap-2">
      {/* Top Perimeter Dispatch Strip */}
      <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 rounded-xl border border-slate-800 bg-[#12161f] px-3.5 py-2 shadow-lg">
        {/* Readouts: Score, Time, Drops, Traffic */}
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="shrink-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Score
            </div>
            <div className="font-mono-tabular text-xl font-bold leading-none text-slate-100 mt-0.5">
              <span data-testid="hud-score">{hud.score}</span>
              <span className="text-xs font-medium text-slate-400"> / 100</span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800 shrink-0" aria-hidden="true" />

          <div className="shrink-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Time
            </div>
            <div
              data-testid="hud-timer"
              className={`font-mono-tabular text-xl font-bold leading-none mt-0.5 ${
                urgentTime ? 'text-rose-400' : 'text-amber-400'
              }`}
            >
              {formatClock(hud.timeRemainingSec)}
            </div>
          </div>

          <div className="hidden sm:block h-6 w-px bg-slate-800 shrink-0" aria-hidden="true" />

          <div className="hidden sm:block shrink-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Drops · Overtakes
            </div>
            <div className="font-mono-tabular text-sm font-bold text-slate-200 mt-1 leading-none">
              <span data-testid="hud-drops">{hud.passengersDropped}</span>
              <span className="text-slate-500 mx-1">·</span>
              <span data-testid="hud-overtakes">{hud.overtakes}</span>
            </div>
          </div>

          <div className="hidden lg:block h-6 w-px bg-slate-800 shrink-0" aria-hidden="true" />

          <div className="hidden lg:block min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate max-w-[175px]">
              {playerName} · {hud.taxiColor === 'yellow' ? 'Yellow Cab' : 'Red Cab'}
            </div>
            <div className={`text-xs mt-1 leading-none truncate max-w-[190px] ${promptAccent}`}>
              {hud.statusBanner ?? promptText}
            </div>
          </div>
        </div>

        {/* Utility Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAuto();
            }}
            aria-pressed={hud.autoMode}
            title="Toggle Auto Mode (A)"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              hud.autoMode
                ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Auto [A]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            title="Mute / Unmute (M)"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-200 hover:bg-slate-700 transition-colors"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game (P)"
            title="Pause (P)"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-200 hover:bg-slate-700 transition-colors"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart shift (R)"
            title="Restart (R)"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-slate-200 hover:bg-slate-700 transition-colors"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Compact sub-strip for small screens or active status cue */}
      <div className="flex lg:hidden items-center justify-between gap-2 px-1 text-xs">
        <span className={promptAccent}>{hud.statusBanner ?? promptText}</span>
        <span className="font-mono-tabular text-slate-400 whitespace-nowrap">
          Cars: {hud.npcCarCount} · Lvl {hud.npcSpeedLevel}
        </span>
      </div>
    </div>
  );
};

export const MobileControls: React.FC<MobileControlsProps> = ({
  hasPassenger,
  onTouchDir,
  onSpaceAction,
}) => {
  return (
    <div className="w-full max-w-[740px] flex md:hidden items-center justify-between gap-4 pt-1 px-1">
      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          aria-label="Move Up"
          onPointerDown={() => onTouchDir('up')}
          onPointerUp={() => onTouchDir(null)}
          onPointerLeave={() => onTouchDir(null)}
          className="h-11 w-11 flex items-center justify-center rounded-lg bg-slate-800 border border-slate-700 text-slate-100 active:bg-amber-400 active:text-slate-950"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Move Left"
          onPointerDown={() => onTouchDir('left')}
          onPointerUp={() => onTouchDir(null)}
          onPointerLeave={() => onTouchDir(null)}
          className="h-11 w-11 flex items-center justify-center rounded-lg bg-slate-800 border border-slate-700 text-slate-100 active:bg-amber-400 active:text-slate-950"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Move Down"
          onPointerDown={() => onTouchDir('down')}
          onPointerUp={() => onTouchDir(null)}
          onPointerLeave={() => onTouchDir(null)}
          className="h-11 w-11 flex items-center justify-center rounded-lg bg-slate-800 border border-slate-700 text-slate-100 active:bg-amber-400 active:text-slate-950"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Move Right"
          onPointerDown={() => onTouchDir('right')}
          onPointerUp={() => onTouchDir(null)}
          onPointerLeave={() => onTouchDir(null)}
          className="h-11 w-11 flex items-center justify-center rounded-lg bg-slate-800 border border-slate-700 text-slate-100 active:bg-amber-400 active:text-slate-950"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={onSpaceAction}
        className="h-12 px-5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm active:bg-emerald-400 whitespace-nowrap"
      >
        {hasPassenger ? 'Drop Off' : 'Pick Up'}
      </button>
    </div>
  );
};
