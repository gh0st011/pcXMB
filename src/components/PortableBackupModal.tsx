import { useRef, useState } from 'react';
import {
  Check,
  Database,
  Download,
  FolderArchive,
  HardDrive,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { getOsLabels } from '../lib/platform';
import { OfflineCacheStats, ThemeConfig } from '../types/xmb';

interface PortableBackupModalProps {
  open: boolean;
  theme: ThemeConfig;
  portableMode: boolean;
  cacheStats: OfflineCacheStats;
  onTogglePortableMode: (enabled: boolean) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
  onRebuildOfflineCache: () => void;
  onClose: () => void;
}

export function PortableBackupModal({
  open,
  theme,
  portableMode,
  cacheStats,
  onTogglePortableMode,
  onExportBackup,
  onImportBackup,
  onRebuildOfflineCache,
  onClose,
}: PortableBackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [rebuilding, setRebuilding] = useState(false);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportBackup(content);
      setStatusMessage({ ok: result.ok, text: result.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRebuild = () => {
    setRebuilding(true);
    onRebuildOfflineCache();
    window.setTimeout(() => {
      setRebuilding(false);
      setStatusMessage({
        ok: true,
        text: 'Offline library database & artwork index refreshed locally.',
      });
    }, 450);
  };

  const syncedDate = cacheStats.lastSyncedAt || 'Just now';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Portable Mode, Backup & Offline Cache"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-lg border border-white/15 p-7 text-white shadow-2xl"
        style={{ backgroundColor: theme.panelBg }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FolderArchive className="h-5 w-5 text-sky-300" />
            <div>
              <h3 className="font-display text-xl font-semibold">
                Portable Mode, Backup & Offline Cache
              </h3>
              <p className="text-xs text-slate-300/75">
                Keep all configs, themes, plugins, and library cache portable across PCs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Portable Mode Toggle Card */}
        <div className="mt-5 rounded-md border border-white/12 bg-black/35 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <HardDrive className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">Portable Single-Folder Mode</div>
                <p className="mt-0.5 text-xs text-slate-300/75">
                  Store settings, theme packs, plugins, and artwork cache in{' '}
                  <span className="font-mono-tabular text-slate-100">./pcXMB-data/</span> beside the
                  executable for USB or new-PC migration.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onTogglePortableMode(!portableMode)}
              className={`shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                portableMode
                  ? 'bg-white text-slate-950 hover:bg-slate-200'
                  : 'border border-white/20 text-slate-200 hover:bg-white/10'
              }`}
            >
              {portableMode ? 'Portable On' : getOsLabels().storageLabel}
            </button>
          </div>
        </div>

        {/* One-Click Backup & Restore */}
        <div className="mt-4 rounded-md border border-white/12 bg-black/35 p-4">
          <div className="text-xs font-medium tracking-wider text-slate-400 uppercase">
            One-Click Migration Backup
          </div>
          <p className="mt-1 text-xs text-slate-300/80">
            Exports your complete library, favorites, launch arguments, custom icons, theme packs,
            plugins, and XMB layout into a single <span className="font-mono-tabular">.json</span>{' '}
            archive.
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                setStatusMessage({
                  ok: true,
                  text: 'Exported pcXMB backup snapshot (.pcxmb-backup.json).',
                });
              }}
              className="flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Full Backup</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-md border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white hover:bg-white/15 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Restore From Backup…</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        {/* Offline-First Local Cache Stats */}
        <div className="mt-4 rounded-md border border-white/12 bg-black/35 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-emerald-300" />
              <span className="text-xs font-medium tracking-wider text-slate-300 uppercase">
                Offline-First Local Cache
              </span>
            </div>
            <button
              type="button"
              disabled={rebuilding}
              onClick={handleRebuild}
              className="flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${rebuilding ? 'animate-spin' : ''}`} />
              <span>Sync Now</span>
            </button>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            <div className="rounded bg-black/40 px-2 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Titles</div>
              <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-white">
                {cacheStats.cachedGamesCount}
              </div>
            </div>
            <div className="rounded bg-black/40 px-2 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Artwork</div>
              <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-white">
                {cacheStats.cachedArtworkCount}
              </div>
            </div>
            <div className="rounded bg-black/40 px-2 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Index Size</div>
              <div className="font-mono-tabular mt-0.5 text-sm font-semibold text-emerald-300">
                {cacheStats.estimatedSizeKb} KB
              </div>
            </div>
            <div className="rounded bg-black/40 px-2 py-2">
              <div className="text-[10px] text-slate-400 uppercase">Synced</div>
              <div className="font-mono-tabular mt-0.5 text-xs font-medium text-slate-200">
                {syncedDate}
              </div>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-400">
            Stored in IndexedDB + local disk (<span className="font-mono-tabular">library.json</span>) so pcXMB boots instantly and stays locked at 60fps offline.
          </p>
        </div>

        {statusMessage && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs ${
              statusMessage.ok
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
            }`}
          >
            {statusMessage.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
