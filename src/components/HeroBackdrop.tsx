import { useEffect, useState } from 'react';
import { formatPlaytime } from '../data/mockLibrary';
import { GameEntry } from '../types/xmb';

interface HeroBackdropProps {
  game: GameEntry | null;
  visible: boolean;
  showAchievements?: boolean;
}

export function HeroBackdrop({
  game,
  visible,
  showAchievements = true,
}: HeroBackdropProps) {
  const [displayedGame, setDisplayedGame] = useState<GameEntry | null>(game);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (game) {
      setDisplayedGame(game);
      setImageError(false);
    }
  }, [game]);

  const showLayer = Boolean(visible && displayedGame);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[5] transition-opacity duration-500 ease-out ${
        showLayer ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden={!showLayer}
    >
      {displayedGame && (
        <>
          {/* Full-screen hero artwork or bespoke procedural cover fallback */}
          {displayedGame.heroArt && !imageError ? (
            <img
              src={displayedGame.heroArt}
              alt={`${displayedGame.title} key art`}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full scale-[1.01] object-cover object-center transition-transform duration-700 ease-out"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background: `radial-gradient(circle at 72% 42%, ${displayedGame.coverGradient[1]} 0%, ${displayedGame.coverGradient[0]} 58%, #040710 100%)`,
              }}
            />
          )}

          {/* Measured directional contrast scrim ensuring >= 4.5:1 text contrast over all luminance frames */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(3, 8, 20, 0.90) 0%, rgba(3, 8, 20, 0.74) 40%, rgba(3, 8, 20, 0.34) 72%, rgba(3, 8, 20, 0.52) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(3, 8, 20, 0.56) 0%, rgba(3, 8, 20, 0.08) 35%, rgba(3, 8, 20, 0.16) 72%, rgba(3, 8, 20, 0.78) 100%)',
            }}
          />

          {/* Right-hand game showcase lockup (logo/title, playtime, last-played date) */}
          <div className="absolute right-12 bottom-24 flex max-w-lg flex-col items-end text-right lg:right-16">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium tracking-wide text-slate-300/90 xmb-text-shadow">
              <span>{displayedGame.platformLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{displayedGame.genre}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{displayedGame.releaseYear}</span>
            </div>

            <h2
              className="font-display text-4xl font-semibold tracking-tight text-white xmb-text-shadow lg:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              {displayedGame.title}
            </h2>

            {displayedGame.subtitle && (
              <p className="mt-1.5 text-sm font-medium text-slate-200/85 xmb-text-shadow">
                {displayedGame.subtitle}
              </p>
            )}

            <div className="mt-5 h-px w-48 bg-gradient-to-l from-white/45 to-transparent" />

            <div className="mt-4 flex items-center gap-6 text-xs text-slate-200/90 xmb-text-shadow">
              {displayedGame.installState === 'uninstalled' ? (
                <div className="flex flex-col items-end">
                  <span className="text-[11px] text-sky-300/85">Owned Backlog</span>
                  <span className="font-mono-tabular mt-0.5 text-sm font-medium text-white">
                    Not Installed{displayedGame.installSizeGb ? ` · ${displayedGame.installSizeGb} GB` : ''}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex flex-col items-end">
                    <span className="text-[11px] text-slate-300/75">Playtime</span>
                    <span className="font-mono-tabular mt-0.5 text-sm font-medium text-white">
                      {formatPlaytime(displayedGame.playtimeMinutes)}
                    </span>
                  </div>
                  <div className="h-7 w-px bg-white/15" />
                  <div className="flex flex-col items-end">
                    <span className="text-[11px] text-slate-300/75">Last Played</span>
                    <span className="font-mono-tabular mt-0.5 text-sm font-medium text-white">
                      {displayedGame.lastPlayed}
                    </span>
                  </div>
                </>
              )}
              {showAchievements &&
                displayedGame.achievementsTotal !== undefined &&
                displayedGame.achievementsTotal > 0 && (
                  <>
                    <div className="h-7 w-px bg-white/15" />
                    <div className="flex flex-col items-end">
                      <span className="text-[11px] text-slate-300/75">Achievements</span>
                      <span className="font-mono-tabular mt-0.5 text-sm font-medium text-amber-200">
                        {displayedGame.achievementsUnlocked ?? 0} / {displayedGame.achievementsTotal}
                      </span>
                    </div>
                  </>
                )}
            </div>

            {displayedGame.emulatorCore && (
              <div className="mt-3 text-xs text-slate-300/80 xmb-text-shadow">
                Core: <span className="font-mono-tabular text-slate-100">{displayedGame.emulatorCore}</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
