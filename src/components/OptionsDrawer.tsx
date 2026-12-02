import {
  Download,
  Eye,
  EyeOff,
  FolderEdit,
  FolderOpen,
  ImagePlus,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
} from 'lucide-react';
import { GameEntry, ResolvedGlyphFamily, ThemeConfig } from '../types/xmb';
import { getOsLabels } from '../lib/platform';
import { ControllerButtonGlyph } from './Glyphs';

export type OptionsActionId =
  | 'launch'
  | 'favorite'
  | 'changeIcon'
  | 'rescrape'
  | 'editPath'
  | 'openFolder'
  | 'hide';

export type ItemOptionsActionId = 'open' | 'changeIcon' | 'resetIcon' | 'remove';

export interface OptionItem {
  id: OptionsActionId;
  label: string;
  detail: string;
}

export interface GenericOptionItem {
  id: ItemOptionsActionId;
  label: string;
  detail: string;
}

export function getOptionsList(game: GameEntry): OptionItem[] {
  const isUninstalled = game.installState === 'uninstalled';
  const items: OptionItem[] = [
    {
      id: 'launch',
      label: isUninstalled
        ? `Install Game${game.installSizeGb ? ` (${game.installSizeGb} GB)` : ''}`
        : 'Launch Game',
      detail: isUninstalled
        ? `Download & install via ${game.platformLabel}`
        : game.launchUri
          ? 'Via store protocol'
          : 'Direct executable',
    },
    {
      id: 'favorite',
      label: game.isFavorite ? 'Remove from Favorites' : 'Add to Favorites',
      detail: game.isFavorite ? 'Currently pinned in Favorites' : 'Pin to Favorites column',
    },
    {
      id: 'changeIcon',
      label: 'Change Custom Icon…',
      detail: 'Browse filesystem & crop/resize in Icon Editor',
    },
    {
      id: 'rescrape',
      label: 'Re-scrape Metadata',
      detail: 'Fetch hero, logo & cover via SteamGridDB',
    },
    {
      id: 'editPath',
      label: 'Edit Launch Path & Arguments',
      detail: game.launchArgs
        ? `Args: ${game.launchArgs}`
        : 'Modify executable, URI, or CLI launch flags',
    },
  ];

  if (!isUninstalled) {
    const osLabels = getOsLabels();
    items.push({
      id: 'openFolder',
      label: 'Open Install Folder',
      detail: `Reveal game directory in ${osLabels.fileManagerName}`,
    });
  }

  items.push({
    id: 'hide',
    label: game.isHidden ? 'Restore to Library' : 'Hide Game',
    detail: game.isHidden ? 'Make visible in Library again' : 'Hide from main Library view',
  });

  return items;
}

export function getGenericOptionsList(
  hasCustomIcon: boolean,
  removable: boolean
): GenericOptionItem[] {
  const list: GenericOptionItem[] = [
    {
      id: 'open',
      label: 'Launch / Open',
      detail: 'Start this app or open console menu',
    },
    {
      id: 'changeIcon',
      label: 'Change Custom Icon…',
      detail: 'Browse filesystem & adjust/resize in Icon Editor',
    },
  ];
  if (hasCustomIcon) {
    list.push({
      id: 'resetIcon',
      label: 'Restore Default Icon',
      detail: 'Revert back to built-in app artwork',
    });
  }
  if (removable) {
    list.push({
      id: 'remove',
      label: 'Remove from Section',
      detail: 'Unpin this custom app from your XMB list',
    });
  }
  return list;
}

interface OptionsDrawerProps {
  open: boolean;
  game: GameEntry | null;
  genericItem?: {
    id: string;
    title: string;
    subtitle: string;
    hasCustomIcon: boolean;
    removable: boolean;
  } | null;
  selectedIndex: number;
  scraping: boolean;
  glyphFamily: ResolvedGlyphFamily;
  theme: ThemeConfig;
  onSelectIndex: (index: number) => void;
  onExecute: (action: OptionsActionId) => void;
  onExecuteGeneric?: (action: ItemOptionsActionId) => void;
  onClose: () => void;
}

export function OptionsDrawer({
  open,
  game,
  genericItem,
  selectedIndex,
  scraping,
  glyphFamily,
  theme,
  onSelectIndex,
  onExecute,
  onExecuteGeneric,
  onClose,
}: OptionsDrawerProps) {
  const gameItems = game ? getOptionsList(game) : [];
  const genericItems = genericItem
    ? getGenericOptionsList(genericItem.hasCustomIcon, genericItem.removable)
    : [];

  const renderGameIcon = (
    id: OptionsActionId,
    isFav: boolean,
    isHidden: boolean,
    isUninstalled: boolean
  ) => {
    switch (id) {
      case 'launch':
        return isUninstalled ? (
          <Download className="h-4 w-4 shrink-0 text-sky-300" />
        ) : (
          <Play className="h-4 w-4 shrink-0" />
        );
      case 'favorite':
        return (
          <Star
            className={`h-4 w-4 shrink-0 ${isFav ? 'fill-amber-300 text-amber-300' : ''}`}
          />
        );
      case 'changeIcon':
        return <ImagePlus className="h-4 w-4 shrink-0" />;
      case 'rescrape':
        return scraping ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        ) : (
          <RefreshCw className="h-4 w-4 shrink-0" />
        );
      case 'editPath':
        return <FolderEdit className="h-4 w-4 shrink-0" />;
      case 'openFolder':
        return <FolderOpen className="h-4 w-4 shrink-0" />;
      case 'hide':
        return isHidden ? (
          <Eye className="h-4 w-4 shrink-0" />
        ) : (
          <EyeOff className="h-4 w-4 shrink-0" />
        );
    }
  };

  const renderGenericIcon = (id: ItemOptionsActionId) => {
    switch (id) {
      case 'open':
        return <Play className="h-4 w-4 shrink-0" />;
      case 'changeIcon':
        return <ImagePlus className="h-4 w-4 shrink-0" />;
      case 'resetIcon':
        return <RotateCcw className="h-4 w-4 shrink-0" />;
      case 'remove':
        return <Trash2 className="h-4 w-4 shrink-0 text-rose-300" />;
    }
  };

  return (
    <>
      {/* Subtle click-away backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/35 transition-opacity duration-200 ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Classic PS3 XMB right-hand translucent slide-out panel */}
      <aside
        role="dialog"
        aria-label="Item Options"
        aria-hidden={!open}
        className={`fixed top-0 right-0 bottom-0 z-40 flex w-full max-w-sm flex-col border-l border-white/15 backdrop-blur-xl transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ backgroundColor: theme.panelBg }}
      >
        {game && (
          <div className="flex h-full flex-col justify-between px-8 py-12">
            <div>
              <p className="text-xs font-medium text-slate-300/75">Options</p>
              <h3 className="font-display mt-1 text-2xl font-semibold text-white">
                {game.title}
              </h3>
              <p className="mt-1 text-xs text-slate-300/80">
                {game.platformLabel} · {game.genre}
              </p>

              <div className="my-6 h-px w-full bg-white/12" />

              <nav className="flex flex-col gap-1.5" aria-label="Game actions">
                {gameItems.map((item, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={scraping && item.id === 'rescrape'}
                      onMouseEnter={() => onSelectIndex(idx)}
                      onClick={() => onExecute(item.id)}
                      className={`group flex w-full items-center gap-3.5 rounded-md px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none ${
                        active
                          ? 'bg-white/14 text-white'
                          : 'text-slate-300/80 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span
                        className={`transition-opacity ${
                          active ? 'text-white opacity-100' : 'text-slate-300 opacity-70'
                        }`}
                      >
                        {renderGameIcon(
                          item.id,
                          game.isFavorite,
                          game.isHidden,
                          game.installState === 'uninstalled'
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{item.label}</div>
                        <div className="truncate text-xs text-slate-300/65">{item.detail}</div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-white/12 pt-5">
              <div className="mb-3 text-[11px] text-slate-400">
                <div className="mb-1 text-slate-300/80">Executable Path</div>
                <div className="font-mono-tabular truncate text-[11px] text-slate-300/70">
                  {game.executablePath}
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-300/80">
                <div className="flex items-center gap-2">
                  <ControllerButtonGlyph button="confirm" family={glyphFamily} size={18} />
                  <span>Select</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center gap-2 hover:text-white"
                >
                  <ControllerButtonGlyph button="back" family={glyphFamily} size={18} />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {!game && genericItem && (
          <div className="flex h-full flex-col justify-between px-8 py-12">
            <div>
              <p className="text-xs font-medium text-slate-300/75">Item Options</p>
              <h3 className="font-display mt-1 text-2xl font-semibold text-white">
                {genericItem.title}
              </h3>
              <p className="mt-1 text-xs text-slate-300/80">{genericItem.subtitle}</p>

              <div className="my-6 h-px w-full bg-white/12" />

              <nav className="flex flex-col gap-1.5" aria-label="App or console actions">
                {genericItems.map((item, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => onSelectIndex(idx)}
                      onClick={() => onExecuteGeneric?.(item.id)}
                      className={`group flex w-full items-center gap-3.5 rounded-md px-3.5 py-3 text-left transition-all duration-150 focus-visible:outline-none ${
                        active
                          ? 'bg-white/14 text-white'
                          : 'text-slate-300/80 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span
                        className={`transition-opacity ${
                          active ? 'text-white opacity-100' : 'text-slate-300 opacity-70'
                        }`}
                      >
                        {renderGenericIcon(item.id)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{item.label}</div>
                        <div className="truncate text-xs text-slate-300/65">{item.detail}</div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-white/12 pt-5">
              <p className="mb-3 text-[11px] text-slate-300/70">
                Tip: Hold Triangle / Y (or press I) on any item to jump straight into the Icon
                Editor.
              </p>
              <div className="flex items-center justify-between text-xs text-slate-300/80">
                <div className="flex items-center gap-2">
                  <ControllerButtonGlyph button="confirm" family={glyphFamily} size={18} />
                  <span>Select</span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center gap-2 hover:text-white"
                >
                  <ControllerButtonGlyph button="back" family={glyphFamily} size={18} />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
