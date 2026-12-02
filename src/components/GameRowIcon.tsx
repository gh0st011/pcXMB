import { useState } from 'react';
import { CloudDownload, Loader2 } from 'lucide-react';
import { GameEntry } from '../types/xmb';

interface GameRowIconProps {
  game: GameEntry;
  active: boolean;
  customIconUrl?: string;
}

export function GameRowIcon({ game, active, customIconUrl }: GameRowIconProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isUninstalled = game.installState === 'uninstalled';
  const isInstalling = game.installState === 'installing';

  const initials = game.title
    .split(/[\s:]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  const statusBadge = isInstalling ? (
    <span className="absolute right-1 bottom-1 flex h-5 w-5 items-center justify-center rounded bg-black/75 text-sky-300">
      <Loader2 className="h-3.5 w-3.5 animate-spin" />
    </span>
  ) : isUninstalled ? (
    <span className="absolute right-1 bottom-1 flex h-5 w-5 items-center justify-center rounded bg-black/75 text-slate-200">
      <CloudDownload className="h-3.5 w-3.5" />
    </span>
  ) : null;

  if (customIconUrl) {
    return (
      <div
        className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-lg transition-all duration-150 ${
          active
            ? 'ring-1 ring-white/85 shadow-[0_0_20px_rgba(255,255,255,0.28)]'
            : 'ring-1 ring-white/20 opacity-80'
        }`}
      >
        <img
          src={customIconUrl}
          alt={game.title}
          className={`h-full w-full object-cover ${isUninstalled ? 'opacity-65 saturate-50' : ''}`}
        />
        {statusBadge}
      </div>
    );
  }

  return (
    <div
      className={`relative h-12 w-20 shrink-0 overflow-hidden rounded transition-all duration-150 ${
        active
          ? 'ring-1 ring-white/80 shadow-[0_0_20px_rgba(255,255,255,0.22)]'
          : 'ring-1 ring-white/15 opacity-75'
      }`}
      style={{
        background: `linear-gradient(135deg, ${game.coverGradient[0]} 0%, ${game.coverGradient[1]} 100%)`,
      }}
    >
      {game.heroArt && !imgFailed ? (
        <img
          src={game.heroArt}
          alt={game.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover ${isUninstalled ? 'opacity-65 saturate-50' : ''}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <span className="font-display text-sm font-semibold tracking-wider text-white/90">
            {initials}
          </span>
        </div>
      )}
      {statusBadge}
    </div>
  );
}
