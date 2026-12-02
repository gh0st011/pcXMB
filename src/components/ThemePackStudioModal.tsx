import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ImagePlus,
  Palette,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BUILTIN_THEMES, validateThemeJson } from '../data/themes';
import { SoundProfile, ThemeConfig } from '../types/xmb';

interface ThemePackStudioModalProps {
  allThemes: ThemeConfig[];
  activeTheme: ThemeConfig;
  onApplyTheme: (themeId: string) => void;
  onSaveThemePack: (theme: ThemeConfig) => void;
  onDeleteThemePack: (themeId: string) => void;
  onClose: () => void;
}

const FONT_CHOICES = [
  'Plus Jakarta Sans',
  'Outfit',
  'Inter',
  'Space Grotesk',
  'JetBrains Mono',
];

const SOUND_PROFILES: { id: SoundProfile; label: string }[] = [
  { id: 'classic', label: 'PS3 Crystal Glass' },
  { id: 'stealth', label: 'Midnight Stealth' },
  { id: 'crimson', label: 'Crimson Analog' },
];

export function ThemePackStudioModal({
  allThemes,
  activeTheme,
  onApplyTheme,
  onSaveThemePack,
  onDeleteThemePack,
  onClose,
}: ThemePackStudioModalProps) {
  const [tab, setTab] = useState<'installed' | 'creator'>('installed');
  const [importError, setImportError] = useState('');
  const packFileInputRef = useRef<HTMLInputElement | null>(null);
  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);

  // Draft state for Theme Pack Creator / Editor
  const [draft, setDraft] = useState<ThemeConfig>(() => ({
    ...activeTheme,
    id: `custom-${Date.now().toString(36)}`,
    name: `${activeTheme.name} Remix`,
    author: 'You',
    version: '1.0.0',
    description: 'Custom pcXMB theme pack with personalized wave shader & palette.',
  }));

  const builtinIds = new Set(BUILTIN_THEMES.map((t) => t.id));

  const startEditingTheme = (source: ThemeConfig, asClone: boolean) => {
    setDraft({
      ...source,
      id: asClone ? `pack-${Date.now().toString(36)}` : source.id,
      name: asClone ? `${source.name} Pack` : source.name,
      author: source.author || 'You',
      version: source.version || '1.0.0',
      waveColors: { ...source.waveColors },
    });
    setTab('creator');
  };

  const handleExportThemePack = (theme: ThemeConfig) => {
    const blob = new Blob([JSON.stringify(theme, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${theme.id}.pcxmb-theme.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportPackFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const res = validateThemeJson(reader.result);
      if (res.error || !res.theme) {
        setImportError(res.error || 'Could not import theme pack file.');
        return;
      }
      setImportError('');
      onSaveThemePack(res.theme);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleWallpaperUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, backgroundMediaUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/72 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Custom Theme Pack Studio"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/15 text-white shadow-2xl"
        style={{ backgroundColor: activeTheme.panelBg }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <Palette className="h-5 w-5 text-sky-300" />
            <div>
              <h3 className="font-display text-xl font-semibold">Theme Packs & Studio</h3>
              <p className="text-xs text-slate-300/75">
                Build, import, export, and apply custom pcXMB theme packs (.pcxmb-theme.json)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-md border border-white/12 bg-black/35 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab('installed')}
                className={`rounded px-3 py-1.5 font-medium transition-colors ${
                  tab === 'installed' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Installed Packs
              </button>
              <button
                type="button"
                onClick={() => setTab('creator')}
                className={`rounded px-3 py-1.5 font-medium transition-colors ${
                  tab === 'creator' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Create / Edit Pack
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Theme Pack Studio"
              className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <input
          ref={packFileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportPackFile}
          className="hidden"
        />
        <input
          ref={wallpaperInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleWallpaperUpload}
          className="hidden"
        />

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'installed' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-300/80">
                  Theme packs stored in <span className="font-mono-tabular text-slate-100">/themes/</span>{' '}
                  or imported below load automatically on startup.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => packFileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-md border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/12"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Import Pack File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditingTheme(activeTheme, true)}
                    className="flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Theme Pack</span>
                  </button>
                </div>
              </div>

              {importError && <p className="text-xs text-rose-300">{importError}</p>}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {allThemes.map((t) => {
                  const isActive = t.id === activeTheme.id;
                  const isCustom = !builtinIds.has(t.id);
                  return (
                    <div
                      key={t.id}
                      className={`overflow-hidden rounded-lg border transition-colors ${
                        isActive ? 'border-white/60 bg-white/10' : 'border-white/12 bg-black/30'
                      }`}
                    >
                      <div
                        className="relative h-20 w-full p-3"
                        style={{
                          background: `linear-gradient(135deg, ${t.waveColors.bgDeep} 0%, ${t.waveColors.bgMid} 52%, ${t.waveColors.bgHorizon} 100%)`,
                        }}
                      >
                        <div
                          className="absolute right-4 bottom-3 h-2 w-24 rounded-full opacity-75 blur-[1px]"
                          style={{
                            background: `linear-gradient(90deg, ${t.waveColors.ribbonPrimary}, ${t.waveColors.ribbonSecondary})`,
                          }}
                        />
                        <div className="flex items-center justify-between">
                          <span className="font-display text-sm font-semibold text-white xmb-text-shadow">
                            {t.name}
                          </span>
                          {isActive && <Check className="h-4 w-4 text-emerald-300" />}
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/75 xmb-text-shadow">
                          {t.author || 'Built-in'} · {t.soundProfile} audio · {t.fontFamily}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => onApplyTheme(t.id)}
                          className={`rounded px-3 py-1 text-xs font-semibold ${
                            isActive
                              ? 'bg-white/15 text-white'
                              : 'bg-white text-slate-950 hover:bg-slate-200'
                          }`}
                        >
                          {isActive ? 'Active' : 'Apply'}
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditingTheme(t, !isCustom)}
                            title={isCustom ? 'Edit pack' : 'Clone & customize'}
                            className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExportThemePack(t)}
                            title="Export .pcxmb-theme.json"
                            className="rounded p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteThemePack(t.id)}
                              title="Delete custom theme pack"
                              className="rounded p-1.5 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'creator' && (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                const cleanId =
                  draft.id.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-') ||
                  `pack-${Date.now().toString(36)}`;
                onSaveThemePack({ ...draft, id: cleanId });
                setTab('installed');
              }}
            >
              {/* Live Theme Preview Banner */}
              <div
                className="relative overflow-hidden rounded-lg border border-white/15 p-5"
                style={{
                  background: `linear-gradient(135deg, ${draft.waveColors.bgDeep} 0%, ${draft.waveColors.bgMid} 52%, ${draft.waveColors.bgHorizon} 100%)`,
                }}
              >
                {draft.backgroundMediaUrl && (
                  <img
                    src={draft.backgroundMediaUrl}
                    alt="Wallpaper preview"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                )}
                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <div className="font-display text-lg font-semibold text-white xmb-text-shadow">
                      {draft.name || 'Untitled Theme Pack'}
                    </div>
                    <div className="text-xs text-white/80 xmb-text-shadow">
                      by {draft.author || 'You'} · v{draft.version || '1.0.0'} · {draft.fontFamily}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-5 w-5 rounded-full border border-white/40"
                      style={{ backgroundColor: draft.waveColors.ribbonPrimary }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border border-white/40"
                      style={{ backgroundColor: draft.waveColors.ribbonSecondary }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border border-white/40"
                      style={{ backgroundColor: draft.accentColor }}
                    />
                  </div>
                </div>
              </div>

              {/* Metadata Inputs */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Pack Name</label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    className="w-full rounded-md border border-white/15 bg-black/45 px-3 py-2 text-xs text-white focus:border-white/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Author</label>
                  <input
                    type="text"
                    value={draft.author || ''}
                    onChange={(e) => setDraft({ ...draft, author: e.target.value })}
                    className="w-full rounded-md border border-white/15 bg-black/45 px-3 py-2 text-xs text-white focus:border-white/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Sound Pack</label>
                  <select
                    value={draft.soundProfile}
                    onChange={(e) =>
                      setDraft({ ...draft, soundProfile: e.target.value as SoundProfile })
                    }
                    className="w-full rounded-md border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white focus:border-white/50 focus:outline-none"
                  >
                    {SOUND_PROFILES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Wave Shader Color Pickers */}
              <div>
                <div className="mb-2 text-xs font-medium text-slate-300">
                  WebGL Wave Shader & UI Colors
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(
                    [
                      { key: 'bgDeep', label: 'Deep Sky' },
                      { key: 'bgMid', label: 'Mid Gradient' },
                      { key: 'bgHorizon', label: 'Horizon Glow' },
                      { key: 'ribbonPrimary', label: 'Silk Ribbon 1' },
                      { key: 'ribbonSecondary', label: 'Silk Ribbon 2' },
                      { key: 'sparkleTint', label: 'Sparkles' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-2 rounded-md border border-white/12 bg-black/35 px-3 py-2 text-xs"
                    >
                      <span className="truncate text-slate-200">{item.label}</span>
                      <input
                        type="color"
                        value={draft.waveColors[item.key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            waveColors: { ...draft.waveColors, [item.key]: e.target.value },
                          })
                        }
                        className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                      />
                    </label>
                  ))}

                  <label className="flex items-center justify-between gap-2 rounded-md border border-white/12 bg-black/35 px-3 py-2 text-xs">
                    <span className="truncate text-slate-200">Icon Tint</span>
                    <input
                      type="color"
                      value={draft.iconTint}
                      onChange={(e) => setDraft({ ...draft, iconTint: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 rounded-md border border-white/12 bg-black/35 px-3 py-2 text-xs">
                    <span className="truncate text-slate-200">Accent</span>
                    <input
                      type="color"
                      value={draft.accentColor}
                      onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Speed, Sparkles & Font */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-300">
                    <span>Wave Speed</span>
                    <span className="font-mono-tabular">{draft.ribbonSpeed.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={2.0}
                    step={0.05}
                    value={draft.ribbonSpeed}
                    onChange={(e) =>
                      setDraft({ ...draft, ribbonSpeed: parseFloat(e.target.value) })
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-300">
                    <span>Sparkle Density</span>
                    <span className="font-mono-tabular">{Math.round(draft.sparkleDensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={draft.sparkleDensity}
                    onChange={(e) =>
                      setDraft({ ...draft, sparkleDensity: parseFloat(e.target.value) })
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Typography</label>
                  <select
                    value={draft.fontFamily}
                    onChange={(e) => setDraft({ ...draft, fontFamily: e.target.value })}
                    className="w-full rounded-md border border-white/15 bg-slate-950 px-3 py-1.5 text-xs text-white"
                  >
                    {FONT_CHOICES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Wallpaper / Video Background */}
              <div>
                <label className="mb-1.5 block text-xs text-slate-300">
                  Optional Custom Wallpaper Image or Video URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draft.backgroundMediaUrl || ''}
                    onChange={(e) => setDraft({ ...draft, backgroundMediaUrl: e.target.value })}
                    placeholder="Paste image/mp4 URL or upload a local wallpaper…"
                    className="font-mono-tabular flex-1 rounded-md border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => wallpaperInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-md border border-white/15 bg-black/35 px-3 py-2 text-xs font-medium text-white hover:bg-white/12 whitespace-nowrap shrink-0"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Browse…</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => handleExportThemePack(draft)}
                  className="flex items-center gap-1.5 rounded-md border border-white/15 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export .pcxmb-theme.json</span>
                </button>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTab('installed')}
                    className="rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1.5 rounded-md bg-white px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save & Apply Theme Pack</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
