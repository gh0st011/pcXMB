import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Loader2,
  Monitor,
  Palette,
  Sparkles,
  Tv,
  Music2,
} from 'lucide-react';
import {
  getMusicAppsForOs,
  getStoreAppsForOs,
  getSystemAppCatalogForOs,
  getVideoAppsForOs,
} from '../data/osCatalog';
import { getOsLabels } from '../lib/platform';
import {
  BrowserId,
  BrowserOption,
  ControllerGlyphMode,
  ControllerIconStyle,
  MediaAppEntry,
  ThemeConfig,
} from '../types/xmb';
import { ControllerAssetIcon, MediaServiceTile } from './Glyphs';

export interface SetupGuideResult {
  defaultBrowser: BrowserId;
  glyphMode: ControllerGlyphMode;
  fullscreenBorderless: boolean;
  startWithWindows: boolean;
  activeThemeId: string;
  selectedVideoAppIds: string[];
  selectedMusicAppIds: string[];
  selectedStoreAppIds: string[];
  extraCatalogApps: MediaAppEntry[];
  storeInstallCommands: string[];
}

interface SetupGuideModalProps {
  themes: ThemeConfig[];
  activeTheme: ThemeConfig;
  browserOptions: BrowserOption[];
  currentBrowser: BrowserId | null;
  currentGlyphMode: ControllerGlyphMode;
  controllerIconStyle?: ControllerIconStyle;
  currentFullscreen: boolean;
  currentStartWithWindows: boolean;
  onComplete: (result: SetupGuideResult) => void;
  onSkip: () => void;
}

const STEPS = [
  { id: 'welcome', label: 'Console & Browser' },
  { id: 'video', label: 'Video Services' },
  { id: 'music', label: 'Music & Social' },
  { id: 'finish', label: 'Theme & Install' },
] as const;

export function SetupGuideModal({
  themes,
  activeTheme,
  browserOptions,
  currentBrowser,
  currentGlyphMode,
  controllerIconStyle = 'solid',
  currentFullscreen,
  currentStartWithWindows,
  onComplete,
  onSkip,
}: SetupGuideModalProps) {
  const osLabels = getOsLabels();
  const isMac = osLabels.os === 'macos';
  const [step, setStep] = useState<number>(0);

  const osVideoDefaults = useMemo(() => getVideoAppsForOs(osLabels.os), [osLabels.os]);
  const osMusicDefaults = useMemo(() => getMusicAppsForOs(osLabels.os), [osLabels.os]);
  const osStoreDefaults = useMemo(() => getStoreAppsForOs(osLabels.os), [osLabels.os]);
  const osSystemCatalog = useMemo(() => getSystemAppCatalogForOs(osLabels.os), [osLabels.os]);

  // Step 1: Console & Browser prefs
  const fallbackBrowserId: BrowserId =
    browserOptions.find((b) => b.installed)?.id ?? (isMac ? 'safari' : 'edge');
  const [selectedBrowser, setSelectedBrowser] = useState<BrowserId>(
    currentBrowser ?? fallbackBrowserId
  );
  const [glyphMode, setGlyphMode] = useState<ControllerGlyphMode>(currentGlyphMode);
  const [fullscreen, setFullscreen] = useState<boolean>(currentFullscreen);
  const [startWithWindows, setStartWithWindows] = useState<boolean>(currentStartWithWindows);

  // Step 2: Video services (OS-tailored built-in + extra catalog)
  const videoCandidates = useMemo(() => {
    const extras: MediaAppEntry[] = osSystemCatalog
      .filter((a) => a.categoryHint === 'video')
      .map((a) => ({
        id: a.id,
        category: 'video',
        name: a.name,
        subtitle: a.subtitle,
        launchMethod: a.launchMethod,
        aumid: a.aumid,
        uri: a.uri,
        executablePath: a.executablePath,
        wingetId: a.wingetId,
        storeProductId: a.storeProductId,
        brewCask: a.brewCask,
        accentColor: a.accentColor,
        shortBadge: a.shortBadge,
        iconKey: a.iconKey,
        isCustomAdded: true,
      }));
    return [...osVideoDefaults, ...extras];
  }, [osSystemCatalog, osVideoDefaults]);

  const musicCandidates = useMemo(() => {
    const extras: MediaAppEntry[] = osSystemCatalog
      .filter((a) => a.categoryHint === 'music')
      .map((a) => ({
        id: a.id,
        category: 'music',
        name: a.name,
        subtitle: a.subtitle,
        launchMethod: a.launchMethod,
        aumid: a.aumid,
        uri: a.uri,
        executablePath: a.executablePath,
        wingetId: a.wingetId,
        storeProductId: a.storeProductId,
        brewCask: a.brewCask,
        accentColor: a.accentColor,
        shortBadge: a.shortBadge,
        iconKey: a.iconKey,
        isCustomAdded: true,
      }));
    return [...osMusicDefaults, ...extras];
  }, [osMusicDefaults, osSystemCatalog]);

  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>(() =>
    osVideoDefaults.map((a) => a.id)
  );
  const [selectedMusicIds, setSelectedMusicIds] = useState<string[]>(() =>
    osMusicDefaults.map((a) => a.id)
  );
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>(() =>
    osStoreDefaults.map((a) => a.id)
  );
  const [selectedThemeId, setSelectedThemeId] = useState<string>(activeTheme.id);

  // Native package install progress
  const [installing, setInstalling] = useState(false);
  const [installProgress, setInstallProgress] = useState<{
    current: string;
    done: number;
    total: number;
  }>({
    current: '',
    done: 0,
    total: 0,
  });

  const toggleId = (list: string[], id: string, setter: (next: string[]) => void) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const getAppInstallBadge = (app: MediaAppEntry): string => {
    if (isMac) {
      if (app.brewCask) return `macOS App · brew cask (${app.brewCask})`;
      if (app.launchMethod === 'executable') return 'Built-in macOS App';
      if (app.launchMethod === 'uri') return 'macOS App Protocol';
      return 'Web App';
    }
    if (app.wingetId || app.storeProductId) return 'Microsoft Store / WinGet';
    if (app.launchMethod === 'executable') return 'Windows Desktop App';
    return 'Fullscreen TV Web App';
  };

  const selectedStoreDownloads = useMemo(() => {
    const allSelected = [
      ...videoCandidates.filter((a) => selectedVideoIds.includes(a.id)),
      ...musicCandidates.filter((a) => selectedMusicIds.includes(a.id)),
      ...osStoreDefaults.filter((a) => selectedStoreIds.includes(a.id)),
    ];
    return allSelected.filter((a) =>
      isMac ? Boolean(a.brewCask) : Boolean(a.wingetId || a.storeProductId)
    );
  }, [
    isMac,
    musicCandidates,
    osStoreDefaults,
    selectedMusicIds,
    selectedStoreIds,
    selectedVideoIds,
    videoCandidates,
  ]);

  const handleFinishAndInstall = async () => {
    if (installing) return;
    setInstalling(true);
    const downloads = selectedStoreDownloads;
    const total = Math.max(1, downloads.length);
    const packageIds: string[] = [];

    for (let i = 0; i < downloads.length; i++) {
      const app = downloads[i];
      const pkgId = isMac ? app.brewCask : app.wingetId || app.storeProductId;
      if (pkgId) packageIds.push(pkgId);
      setInstallProgress({ current: `Configuring ${app.name}…`, done: i + 1, total });
      await new Promise((r) => setTimeout(r, 170));
    }

    const extraCatalogApps: MediaAppEntry[] = [
      ...videoCandidates.filter((a) => a.isCustomAdded && selectedVideoIds.includes(a.id)),
      ...musicCandidates.filter((a) => a.isCustomAdded && selectedMusicIds.includes(a.id)),
    ];

    onComplete({
      defaultBrowser: selectedBrowser,
      glyphMode,
      fullscreenBorderless: fullscreen,
      startWithWindows,
      activeThemeId: selectedThemeId,
      selectedVideoAppIds: selectedVideoIds,
      selectedMusicAppIds: selectedMusicIds,
      selectedStoreAppIds: selectedStoreIds,
      extraCatalogApps,
      storeInstallCommands: packageIds,
    });
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/78 px-6 backdrop-blur-lg">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="pcXMB Initial Setup Guide"
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/15 text-white shadow-2xl"
        style={{ backgroundColor: activeTheme.panelBg }}
      >
        {/* Top Step Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-7 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>pcXMB Console Setup Guide</span>
            </div>
            <h2 className="font-display mt-1 text-2xl font-semibold text-white">
              {STEPS[step].label}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              {STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={installing}
                  onClick={() => setStep(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === step
                      ? 'w-7 bg-white'
                      : idx < step
                        ? 'w-2 bg-sky-300/80'
                        : 'w-2 bg-white/20'
                  }`}
                  aria-label={`Step ${idx + 1}: ${s.label}`}
                />
              ))}
            </div>
            {!installing && (
              <button
                type="button"
                onClick={onSkip}
                className="text-xs text-slate-300/75 hover:text-white"
              >
                Skip Setup
              </button>
            )}
          </div>
        </div>

        {/* Step Body */}
        <div className="flex-1 overflow-y-auto px-7 py-6">
          {/* STEP 1: Welcome, Display, Controller & Browser */}
          {step === 0 && (
            <div className="space-y-6">
              <p className="text-sm leading-relaxed text-slate-200/85">
                Welcome to <span className="font-semibold text-white">pcXMB</span>. Let’s set up
                your display, controller button style, default web browser, and streaming apps so
                your PC boots like a dedicated console.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setFullscreen((v) => !v)}
                  className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors ${
                    fullscreen
                      ? 'border-white/40 bg-white/12'
                      : 'border-white/10 bg-black/30 hover:bg-white/8'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Monitor className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" />
                    <div>
                      <div className="text-sm font-semibold text-white">Fullscreen Borderless</div>
                      <div className="mt-0.5 text-xs text-slate-300/75">
                        Dedicated living-room viewport
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs text-sky-200">
                    {fullscreen ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStartWithWindows((v) => !v)}
                  className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors ${
                    startWithWindows
                      ? 'border-white/40 bg-white/12'
                      : 'border-white/10 bg-black/30 hover:bg-white/8'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <ControllerAssetIcon
                      icon={
                        glyphMode === 'xbox'
                          ? 'xbox-series-x'
                          : glyphMode === '8bit'
                            ? '8bit'
                            : 'ps5'
                      }
                      style={controllerIconStyle}
                      className="mt-0.5 h-5 w-6 text-sky-300"
                    />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {getOsLabels().startOnLoginLabel}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-300/75">
                        Boot straight into pcXMB on login
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs text-sky-200">
                    {startWithWindows ? 'On' : 'Off'}
                  </span>
                </button>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-300">
                  Controller Button Prompts (PlayStation, Xbox & 8BitDo work automatically)
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { id: 'auto', label: 'Auto-Detect' },
                      { id: 'playstation', label: 'PlayStation' },
                      { id: 'xbox', label: 'Xbox' },
                      { id: '8bit', label: '8Bit / Retro' },
                    ] as { id: ControllerGlyphMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setGlyphMode(opt.id)}
                      className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                        glyphMode === opt.id
                          ? 'border-white/55 bg-white/18 text-white'
                          : 'border-white/12 bg-black/30 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <Globe className="h-3.5 w-3.5" />
                  <span>Default Web Browser</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {browserOptions.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBrowser(b.id)}
                      className={`flex items-center justify-between rounded-md border px-3 py-2.5 text-left text-xs transition-colors ${
                        selectedBrowser === b.id
                          ? 'border-white/55 bg-white/16 text-white'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate font-medium">{b.name}</span>
                      {selectedBrowser === b.id && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Video Services Selection */}
          {step === 1 && (
            <div>
              <div className="mb-4 flex items-center gap-2 text-xs text-slate-300/85">
                <Tv className="h-4 w-4 text-sky-300" />
                <span>
                  Choose which video streaming & media apps you want in your Video column. Selected
                  desktop packages will be queued for install via {getOsLabels().storeInstallHint}.
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {videoCandidates.map((app) => {
                  const checked = selectedVideoIds.includes(app.id);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => toggleId(selectedVideoIds, app.id, setSelectedVideoIds)}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        checked
                          ? 'border-white/45 bg-white/14'
                          : 'border-white/10 bg-black/30 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <MediaServiceTile
                          iconKey={app.iconKey}
                          badge={app.shortBadge}
                          accentColor={app.accentColor}
                          active={checked}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">{app.name}</div>
                          <div className="truncate text-[11px] text-slate-300/75">
                            {getAppInstallBadge(app)}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-sky-300 bg-sky-400 text-slate-950'
                            : 'border-white/25 bg-black/40'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: Music, Social & Store Apps */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-slate-300">
                  <Music2 className="h-4 w-4 text-sky-300" />
                  <span>Music Services</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {musicCandidates.map((app) => {
                    const checked = selectedMusicIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleId(selectedMusicIds, app.id, setSelectedMusicIds)}
                        className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                          checked
                            ? 'border-white/45 bg-white/14'
                            : 'border-white/10 bg-black/30 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <MediaServiceTile
                            iconKey={app.iconKey}
                            badge={app.shortBadge}
                            accentColor={app.accentColor}
                            active={checked}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-white">{app.name}</div>
                            <div className="truncate text-[11px] text-slate-300/75">
                              {getAppInstallBadge(app)}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-sky-300 bg-sky-400 text-slate-950'
                              : 'border-white/25 bg-black/40'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-2.5 text-xs font-medium text-slate-300">
                  {isMac
                    ? 'Social & Gaming Platforms (Steam, Discord, Xbox Cloud)'
                    : 'Social & Gaming Platforms (Discord, Xbox Game Pass, Steam)'}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {osStoreDefaults.map((app) => {
                    const checked = selectedStoreIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleId(selectedStoreIds, app.id, setSelectedStoreIds)}
                        className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                          checked
                            ? 'border-white/45 bg-white/14'
                            : 'border-white/10 bg-black/30 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <MediaServiceTile
                            iconKey={app.iconKey}
                            badge={app.shortBadge}
                            accentColor={app.accentColor}
                            active={checked}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-white">{app.name}</div>
                            <div className="truncate text-[11px] text-slate-300/75">
                              {app.subtitle}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-sky-300 bg-sky-400 text-slate-950'
                              : 'border-white/25 bg-black/40'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Theme Pack Picker & App Store Install Summary */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <div className="mb-2.5 flex items-center gap-2 text-xs font-medium text-slate-300">
                  <Palette className="h-4 w-4 text-sky-300" />
                  <span>Choose Starting Theme Pack</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {themes.map((t) => {
                    const chosen = selectedThemeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={installing}
                        onClick={() => setSelectedThemeId(t.id)}
                        className={`overflow-hidden rounded-lg border text-left transition-all ${
                          chosen
                            ? 'border-white/75 ring-1 ring-white/40'
                            : 'border-white/12 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <div
                          className="h-14 w-full"
                          style={{
                            background: `linear-gradient(135deg, ${t.waveColors.bgDeep} 0%, ${t.waveColors.bgMid} 55%, ${t.waveColors.bgHorizon} 100%)`,
                          }}
                        />
                        <div className="bg-black/45 p-3">
                          <div className="truncate text-xs font-semibold text-white">{t.name}</div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-300/70">
                            {t.soundProfile} sound pack
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-white/12 bg-black/35 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-white">
                  <span className="flex items-center gap-2">
                    <Download className="h-4 w-4 text-sky-300" />
                    {getOsLabels().storeInstallHint} Install Queue
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    {selectedStoreDownloads.length} store packages
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300/75">
                  In native desktop builds, pcXMB installs selected apps via{' '}
                  <span className="font-mono-tabular text-slate-200">
                    {getOsLabels().os === 'macos' ? 'brew install --cask' : 'winget --source msstore'}
                  </span>{' '}
                  and pins all selected services directly to your Video, Music, and Apps columns.
                </p>

                {installing && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-sky-200">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {installProgress.current}
                      </span>
                      <span className="font-mono-tabular text-slate-300">
                        {installProgress.done}/{installProgress.total}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full bg-sky-400 transition-all duration-150"
                        style={{
                          width: `${Math.round((installProgress.done / Math.max(1, installProgress.total)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Nav */}
        <div className="flex items-center justify-between border-t border-white/10 px-7 py-4">
          <button
            type="button"
            disabled={step === 0 || installing}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="flex items-center gap-1.5 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
              className="flex items-center gap-1.5 rounded-md bg-white px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
            >
              <span>Continue</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={installing}
              onClick={() => void handleFinishAndInstall()}
              className="flex items-center gap-2 rounded-md bg-white px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 disabled:opacity-50"
            >
              {installing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Installing Services…</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Install Selected & Launch pcXMB</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
