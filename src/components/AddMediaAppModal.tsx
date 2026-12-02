import { useMemo, useState } from 'react';
import { Check, FolderPlus, Plus, Search, Trash2, X } from 'lucide-react';
import { MediaAppEntry, SystemInstalledApp, ThemeConfig } from '../types/xmb';
import { getOsLabels } from '../lib/platform';
import { MediaServiceTile } from './Glyphs';

interface AddMediaAppModalProps {
  targetCategory: 'video' | 'music';
  systemApps: SystemInstalledApp[];
  existingApps: MediaAppEntry[];
  theme: ThemeConfig;
  onAddApp: (app: MediaAppEntry) => void;
  onRemoveApp: (appId: string) => void;
  onClose: () => void;
}

export function AddMediaAppModal({
  targetCategory,
  systemApps,
  existingApps,
  theme,
  onAddApp,
  onRemoveApp,
  onClose,
}: AddMediaAppModalProps) {
  const [tab, setTab] = useState<'system' | 'custom'>('system');
  const [query, setQuery] = useState('');

  // Custom .exe or Web App form
  const [customName, setCustomName] = useState('');
  const [customPathOrUrl, setCustomPathOrUrl] = useState('');
  const [customMode, setCustomMode] = useState<'executable' | 'web-app'>('executable');

  const existingIds = useMemo(() => new Set(existingApps.map((a) => a.id)), [existingApps]);

  const filteredSystemApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return systemApps
      .filter((app) => {
        if (!q) return true;
        return (
          app.name.toLowerCase().includes(q) ||
          app.subtitle.toLowerCase().includes(q) ||
          app.categoryHint.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Prioritize apps matching the target category first
        const aMatch = a.categoryHint === targetCategory ? 0 : 1;
        const bMatch = b.categoryHint === targetCategory ? 0 : 1;
        if (aMatch !== bMatch) return aMatch - bMatch;
        return a.name.localeCompare(b.name);
      });
  }, [query, systemApps, targetCategory]);

  const sectionLabel = targetCategory === 'video' ? 'Video' : 'Music';

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/70 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Add App to ${sectionLabel}`}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-white/15 text-white shadow-2xl"
        style={{ backgroundColor: theme.panelBg }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h3 className="font-display text-xl font-semibold">Add App to {sectionLabel}</h3>
            <p className="mt-0.5 text-xs text-slate-300/75">
              Pick any app from your {getOsLabels().osName} app list or register a custom executable / web service.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-white/12 bg-black/35 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab('system')}
                className={`rounded px-3 py-1.5 font-medium transition-colors ${
                  tab === 'system' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                System Apps
              </button>
              <button
                type="button"
                onClick={() => setTab('custom')}
                className={`rounded px-3 py-1.5 font-medium transition-colors ${
                  tab === 'custom' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {getOsLabels().os === 'macos' ? 'Custom .app / URL' : 'Custom .exe / URL'}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'system' ? (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search installed ${getOsLabels().osName} apps (e.g. Hulu, VLC, Jellyfin, TIDAL, foobar2000)…`}
                  className="w-full rounded-md border border-white/15 bg-black/45 py-2.5 pr-4 pl-10 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                {filteredSystemApps.map((app) => {
                  const isAdded = existingIds.has(app.id);
                  return (
                    <div
                      key={app.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors ${
                        isAdded
                          ? 'border-white/35 bg-white/12'
                          : 'border-white/10 bg-black/30 hover:bg-white/8'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <MediaServiceTile
                          iconKey={app.iconKey}
                          badge={app.shortBadge}
                          accentColor={app.accentColor}
                          active={isAdded}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium text-white">
                              {app.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              ·{' '}
                              {app.installed
                                ? 'Installed'
                                : app.brewCask
                                  ? 'Homebrew Cask'
                                  : app.launchMethod === 'web-app'
                                    ? 'Web App'
                                    : 'Store Package'}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-xs text-slate-300/75">
                            {app.subtitle}
                          </div>
                        </div>
                      </div>

                      {isAdded ? (
                        <button
                          type="button"
                          onClick={() => onRemoveApp(app.id)}
                          className="flex items-center gap-1.5 rounded-md border border-rose-400/35 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onAddApp({
                              id: app.id,
                              category: targetCategory,
                              name: app.name,
                              subtitle: app.subtitle,
                              launchMethod: app.launchMethod,
                              aumid: app.aumid,
                              uri: app.uri,
                              executablePath: app.executablePath,
                              wingetId: app.wingetId,
                              brewCask: app.brewCask,
                              storeProductId: app.storeProductId,
                              accentColor: app.accentColor,
                              shortBadge: app.shortBadge,
                              iconKey: app.iconKey,
                              isCustomAdded: true,
                            })
                          }
                          className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to {sectionLabel}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const name = customName.trim();
                const target = customPathOrUrl.trim();
                if (!name || !target) return;
                const badge = name
                  .split(/\s+/)
                  .map((w) => w[0]?.toUpperCase())
                  .join('')
                  .slice(0, 3);
                onAddApp({
                  id: `custom-${targetCategory}-${Date.now().toString(36)}`,
                  category: targetCategory,
                  name,
                  subtitle:
                    customMode === 'web-app'
                      ? `Custom Web App · ${target}`
                      : `Custom Desktop App · ${target}`,
                  launchMethod: customMode,
                  uri: customMode === 'web-app' ? target : undefined,
                  executablePath: customMode === 'executable' ? target : undefined,
                  accentColor: targetCategory === 'video' ? '#38BDF8' : '#34D399',
                  shortBadge: badge || 'APP',
                  iconKey: 'custom',
                  isCustomAdded: true,
                });
                setCustomName('');
                setCustomPathOrUrl('');
                onClose();
              }}
            >
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Launch Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomMode('executable')}
                    className={`rounded-md border py-2 text-xs font-medium ${
                      customMode === 'executable'
                        ? 'border-white/55 bg-white/18 text-white'
                        : 'border-white/12 bg-black/30 text-slate-300'
                    }`}
                  >
                    {getOsLabels().executableHint}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomMode('web-app')}
                    className={`rounded-md border py-2 text-xs font-medium ${
                      customMode === 'web-app'
                        ? 'border-white/55 bg-white/18 text-white'
                        : 'border-white/12 bg-black/30 text-slate-300'
                    }`}
                  >
                    Fullscreen Web App URL
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={
                    targetCategory === 'video' ? 'e.g. MPV Player or Nebula' : 'e.g. Winamp or Bandcamp'
                  }
                  className="w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  {customMode === 'executable'
                    ? getOsLabels().os === 'macos'
                      ? 'Application Path (.app)'
                      : 'Executable Path (.exe)'
                    : 'Website URL'}
                </label>
                <input
                  type="text"
                  required
                  value={customPathOrUrl}
                  onChange={(e) => setCustomPathOrUrl(e.target.value)}
                  placeholder={
                    customMode === 'executable'
                      ? getOsLabels().os === 'macos'
                        ? '/Applications/IINA.app'
                        : 'C:\\Program Files\\MyMediaApp\\app.exe'
                      : 'https://nebula.tv'
                  }
                  className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>Add Custom App</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 px-6 py-3.5 text-xs text-slate-300/80">
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-emerald-300" />
            <span>Tip: Hold Triangle / Y or right-click any app to customize its icon</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/15 px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
