import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bluetooth,
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  Disc3,
  ExternalLink,
  Film,
  FolderArchive,
  FolderCog,
  FolderOpen,
  Globe,
  Headphones,
  Info,
  KeyRound,
  LogOut,
  Monitor,
  Moon,
  MoreHorizontal,
  Music2,
  Palette,
  Pause,
  PauseCircle,
  Play,
  Plus,
  Power,
  Puzzle,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
} from 'lucide-react';
import { AddMediaAppModal } from './components/AddMediaAppModal';
import { AudioDisplayModal } from './components/AudioDisplayModal';
import { BottomPromptLegend, PromptHint } from './components/BottomPromptLegend';
import {
  ConsoleQuickMenu,
  getQuickMenuActionIds,
  QuickMenuActionId,
} from './components/ConsoleQuickMenu';
import { GameRowIcon } from './components/GameRowIcon';
import {
  ConsolePlatformIcon,
  ControllerAssetIcon,
  MediaServiceTile,
  XmbCategoryIcon,
} from './components/Glyphs';
import { HeroBackdrop } from './components/HeroBackdrop';
import { IconEditorModal } from './components/IconEditorModal';
import {
  getGenericOptionsList,
  getOptionsList,
  ItemOptionsActionId,
  OptionsActionId,
  OptionsDrawer,
} from './components/OptionsDrawer';
import { PerformanceHud } from './components/PerformanceHud';
import { PluginsModal } from './components/PluginsModal';
import { PortableBackupModal } from './components/PortableBackupModal';
import { SetupGuideModal, SetupGuideResult } from './components/SetupGuideModal';
import { ThemePackStudioModal } from './components/ThemePackStudioModal';
import { TopStatusBar } from './components/TopStatusBar';
import { XmbModals } from './components/XmbModals';
import { XmbWaveCanvas } from './components/XmbWaveCanvas';
import {
  DEFAULT_CATEGORY_ORDER,
  DISCORD_VOICE_CHANNELS,
  DISPLAY_OUTPUT_PROFILES,
  INITIAL_AUDIO_OUTPUTS,
  INITIAL_BLUETOOTH_DEVICES,
  INITIAL_GAMES,
  INITIAL_WIFI_NETWORKS,
  LOCAL_MUSIC_TRACKS,
  LOCAL_VIDEOS,
} from './data/mockLibrary';
import {
  getBrowserOptionsForOs,
  getDefaultSettingsForOs,
  getEmulatorGroupsForOs,
  getMusicAppsForOs,
  getStoreAppsForOs,
  getSystemAppCatalogForOs,
  getVideoAppsForOs,
} from './data/osCatalog';
import { BUILTIN_THEMES } from './data/themes';
import { useGamepadInput } from './hooks/useGamepadInput';
import { useSystemPerformance } from './hooks/useSystemPerformance';
import { xmbAudio } from './lib/audio';
import { readOfflineCacheStats, syncLibraryToOfflineCache } from './lib/localCache';
import { getOsLabels } from './lib/platform';
import { isStorefrontEnabledByPlugins, mergeWithBuiltinPlugins } from './lib/plugins';
import packageJson from '../package.json';
import { desktopBridge, isTauriRuntime } from './lib/tauriBridge';

const APP_VERSION = packageJson.version;
import {
  ActiveOverlay,
  AppSettings,
  AppUpdateInfo,
  AudioOutputDevice,
  BluetoothDevice,
  BrowserId,
  BrowserOption,
  DiscordState,
  DisplayOutputMode,
  EmulatorPlatformId,
  GameEntry,
  InputAction,
  LocalMediaFile,
  MediaAppEntry,
  OfflineCacheStats,
  PerformanceOverlayMode,
  PowerActionType,
  ResolvedGlyphFamily,
  StorefrontPlatformId,
  SuspendedTarget,
  ThemeConfig,
  ToastNotice,
  WifiNetwork,
  XmbCategoryId,
  XmbPluginManifest,
} from './types/xmb';

const STORAGE_KEYS = {
  games: 'pcxmb_games_v4',
  legacyGamesV2: 'pcxmb_games_v2',
  settings: 'pcxmb_settings_v5',
  customThemes: 'pcxmb_custom_themes_v1',
  discord: 'pcxmb_discord_v1',
  customIcons: 'pcxmb_custom_icons_v1',
  videoApps: 'pcxmb_video_apps_v2',
  musicApps: 'pcxmb_music_apps_v2',
  storeApps: 'pcxmb_store_apps_v2',
  plugins: 'pcxmb_plugins_v1',
};

const STOREFRONT_PLATFORMS = new Set<string>([
  'steam',
  'epic',
  'gog',
  'xbox',
  'ea',
  'ubisoft',
  'battlenet',
  'standalone',
] satisfies StorefrontPlatformId[]);

const CATEGORY_META: Record<XmbCategoryId, { label: string }> = {
  favorites: { label: 'Favorites' },
  library: { label: 'Library' },
  emulators: { label: 'Emulators' },
  video: { label: 'Video' },
  music: { label: 'Music' },
  settings: { label: 'Settings' },
  power: { label: 'System' },
  browser: { label: 'Browser' },
  apps: { label: 'Apps' },
};

type SettingsGroupId =
  | 'updatesAbout'
  | 'windowsNetwork'
  | 'layoutOrder'
  | 'themes'
  | 'audioDisplay'
  | 'controller'
  | 'libraryScraping'
  | 'developer';

interface XmbRow {
  id: string;
  title: string;
  subtitle?: string;
  valueLabel?: string;
  hasSubFolder?: boolean;
  game?: GameEntry;
  mediaApp?: MediaAppEntry;
  emulatorGroupId?: EmulatorPlatformId;
  icon: (active: boolean) => ReactNode;
  onActivate: () => void;
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeCategoryOrder(raw?: XmbCategoryId[]): XmbCategoryId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_CATEGORY_ORDER];
  const validSet = new Set<XmbCategoryId>(DEFAULT_CATEGORY_ORDER);
  const filtered = raw.filter((id): id is XmbCategoryId => validSet.has(id));
  const unique = Array.from(new Set(filtered));
  for (const id of DEFAULT_CATEGORY_ORDER) {
    if (!unique.includes(id)) unique.push(id);
  }
  return unique;
}

export default function App() {
  const isNativeDesktop = useMemo(() => isTauriRuntime(), []);
  const osDefaults = useMemo(
    () => getDefaultSettingsForOs(isNativeDesktop),
    [isNativeDesktop]
  );
  const osEmulatorGroups = useMemo(() => getEmulatorGroupsForOs(), []);
  const osSystemAppCatalog = useMemo(() => getSystemAppCatalogForOs(), []);

  const [settings, setSettings] = useState<AppSettings>(() => {
    const stored = loadStored<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
    return {
      ...osDefaults,
      ...stored,
      demoMode: typeof stored.demoMode === 'boolean' ? stored.demoMode : osDefaults.demoMode,
      controllerIconStyle:
        stored.controllerIconStyle === 'solid' ||
        stored.controllerIconStyle === 'outline' ||
        stored.controllerIconStyle === 'duotone' ||
        stored.controllerIconStyle === 'full-color'
          ? stored.controllerIconStyle
          : 'solid',
      emulatorIconType:
        stored.emulatorIconType === 'console' ? 'console' : 'controller',
      categoryOrder: normalizeCategoryOrder(stored.categoryOrder),
    };
  });

  // Persistent domain state — native executables start clean unless Developer Options > Demo Mode is enabled
  const [games, setGames] = useState<GameEntry[]>(() => {
    const storedGames = loadStored<GameEntry[] | null>(STORAGE_KEYS.games, null);
    if (storedGames && Array.isArray(storedGames)) return storedGames;
    const storedSettings = loadStored<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
    const initialDemoMode =
      typeof storedSettings.demoMode === 'boolean'
        ? storedSettings.demoMode
        : !isTauriRuntime();
    return initialDemoMode ? INITIAL_GAMES : [];
  });
  const [customThemes, setCustomThemes] = useState<ThemeConfig[]>(() =>
    loadStored(STORAGE_KEYS.customThemes, [])
  );
  const [customIcons, setCustomIcons] = useState<Record<string, string>>(() =>
    loadStored<Record<string, string>>(STORAGE_KEYS.customIcons, {})
  );
  const [videoApps, setVideoApps] = useState<MediaAppEntry[]>(() =>
    loadStored<MediaAppEntry[]>(STORAGE_KEYS.videoApps, getVideoAppsForOs())
  );
  const [musicApps, setMusicApps] = useState<MediaAppEntry[]>(() =>
    loadStored<MediaAppEntry[]>(STORAGE_KEYS.musicApps, getMusicAppsForOs())
  );
  const [storeApps, setStoreApps] = useState<MediaAppEntry[]>(() =>
    loadStored<MediaAppEntry[]>(STORAGE_KEYS.storeApps, getStoreAppsForOs())
  );
  const [plugins, setPlugins] = useState<XmbPluginManifest[]>(() =>
    mergeWithBuiltinPlugins(loadStored<XmbPluginManifest[]>(STORAGE_KEYS.plugins, []))
  );

  // Media, Browser, Wi-Fi, Audio/Display & Offline Cache state (no mock hardware in native builds unless Demo Mode is on)
  const [wifiNetworks, setWifiNetworks] = useState<WifiNetwork[]>(() =>
    settings.demoMode ? INITIAL_WIFI_NETWORKS : []
  );
  const [wifiScanning, setWifiScanning] = useState(false);
  const [wifiConnectingSsid, setWifiConnectingSsid] = useState<string | null>(null);
  const [bluetoothDevices, setBluetoothDevices] = useState<BluetoothDevice[]>(() =>
    settings.demoMode ? INITIAL_BLUETOOTH_DEVICES : []
  );
  const [audioOutputs, setAudioOutputs] = useState<AudioOutputDevice[]>(() =>
    settings.demoMode ? INITIAL_AUDIO_OUTPUTS : []
  );
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats>(() => ({
    cachedGamesCount: games.length,
    cachedArtworkCount: games.filter((g) => Boolean(g.heroArt)).length,
    estimatedSizeKb: Math.max(4, Math.round(JSON.stringify(games).length / 1024)),
    lastSyncedAt: games.length > 0 ? 'Just now' : null,
    offlineReady: true,
  }));
  const [browserOptions, setBrowserOptions] = useState<BrowserOption[]>(() =>
    getBrowserOptionsForOs()
  );
  const [localVideos, setLocalVideos] = useState<LocalMediaFile[]>(() =>
    settings.demoMode ? LOCAL_VIDEOS : []
  );
  const [localMusic, setLocalMusic] = useState<LocalMediaFile[]>(() =>
    settings.demoMode ? LOCAL_MUSIC_TRACKS : []
  );
  const [musicTrackIndex, setMusicTrackIndex] = useState<number>(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);

  // Discord integration state
  const [discordState, setDiscordState] = useState<DiscordState>(() =>
    loadStored<DiscordState>(STORAGE_KEYS.discord, {
      connectedChannelId: null,
      micMuted: false,
      deafened: false,
      richPresenceEnabled: true,
    })
  );

  // Console Quick Menu (Hold Middle/Guide Button or M / Home)
  const [quickMenuOpen, setQuickMenuOpen] = useState<boolean>(false);
  const [quickMenuIndex, setQuickMenuIndex] = useState<number>(0);

  const currentMusicTrack = localMusic[musicTrackIndex] ?? localMusic[0] ?? null;
  const nowPlayingTrack = isMusicPlaying ? currentMusicTrack : null;

  // Ordered horizontal categories
  const orderedCategories = useMemo(
    () =>
      settings.categoryOrder.map((id) => ({
        id,
        label: CATEGORY_META[id].label,
      })),
    [settings.categoryOrder]
  );

  // XMB navigation state machine (starts at far-left Favorites)
  const [categoryIndex, setCategoryIndex] = useState<number>(0);
  const [reorderMode, setReorderMode] = useState<boolean>(false);
  const [itemIndices, setItemIndices] = useState<Record<XmbCategoryId, number>>({
    favorites: 0,
    library: 0,
    emulators: 0,
    video: 0,
    music: 0,
    settings: 0,
    power: 0,
    browser: 0,
    apps: 0,
  });
  const [subFolder, setSubFolder] = useState<{
    category: 'settings' | 'emulators' | 'video' | 'music';
    id: string;
    label: string;
  } | null>(null);
  const [subItemIndex, setSubItemIndex] = useState<number>(0);

  // Overlays & transient UI states (launches Setup Guide on initial startup)
  const [overlay, setOverlay] = useState<ActiveOverlay>(() =>
    settings.setupCompleted ? { type: 'none' } : { type: 'setupGuide' }
  );
  const [scraping, setScraping] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<
    'idle' | 'checking' | 'available' | 'installing' | 'upToDate'
  >('idle');
  const [availableUpdate, setAvailableUpdate] = useState<AppUpdateInfo | null>(null);
  const [fullscreenAutomationGranted, setFullscreenAutomationGranted] = useState<boolean>(true);
  const [scanning, setScanning] = useState(false);
  const [previewGame, setPreviewGame] = useState<GameEntry | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, detail?: string, tone: ToastNotice['tone'] = 'info') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, detail, tone });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
    },
    []
  );

  const connectedWifiSsid = useMemo(
    () => wifiNetworks.find((n) => n.connected)?.ssid ?? null,
    [wifiNetworks]
  );

  const defaultBrowserObj = useMemo(
    () => browserOptions.find((b) => b.id === settings.defaultBrowser) ?? null,
    [browserOptions, settings.defaultBrowser]
  );

  const allThemes = useMemo(() => {
    const map = new Map<string, ThemeConfig>();
    for (const t of BUILTIN_THEMES) map.set(t.id, t);
    for (const t of customThemes) map.set(t.id, t);
    return Array.from(map.values());
  }, [customThemes]);

  const activeTheme = useMemo(
    () => allThemes.find((t) => t.id === settings.activeThemeId) ?? BUILTIN_THEMES[0],
    [allThemes, settings.activeThemeId]
  );

  const activeAudioOutput = useMemo(
    () =>
      audioOutputs.find((d) => d.id === settings.activeAudioOutputId) ?? audioOutputs[0] ?? null,
    [audioOutputs, settings.activeAudioOutputId]
  );

  const achievementsPluginEnabled = useMemo(
    () => plugins.some((p) => p.category === 'achievements' && p.enabled),
    [plugins]
  );

  // Check macOS Accessibility permission (required for putting arbitrary .app / Safari windows into native fullscreen)
  useEffect(() => {
    if (!isNativeDesktop || getOsLabels().os !== 'macos') return;
    let active = true;
    const refreshPermission = () => {
      void desktopBridge.checkFullscreenAutomationPermission().then((granted) => {
        if (active) setFullscreenAutomationGranted(granted);
      });
    };
    refreshPermission();
    window.addEventListener('focus', refreshPermission);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshPermission);
    };
  }, [isNativeDesktop]);

  // Persist to localStorage, Offline-First IndexedDB Cache & Tauri backend
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.games, JSON.stringify(games));
    } catch {
      // Ignore storage quota errors
    }
    void syncLibraryToOfflineCache(games)
      .then((stats) => setCacheStats(stats))
      .catch(() => {});
    void desktopBridge.saveLibraryCache(games).catch(() => {});
  }, [games]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.plugins, JSON.stringify(plugins));
    } catch {
      // Ignore storage quota errors
    }
  }, [plugins]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    void desktopBridge.persistSettings(settings).catch(() => {});
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customThemes, JSON.stringify(customThemes));
    } catch {
      // Ignore storage quota errors
    }
  }, [customThemes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.discord, JSON.stringify(discordState));
    } catch {
      // Ignore storage quota errors
    }
  }, [discordState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customIcons, JSON.stringify(customIcons));
    } catch {
      // Ignore storage quota errors
    }
  }, [customIcons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.videoApps, JSON.stringify(videoApps));
    } catch {
      // Ignore storage quota errors
    }
  }, [videoApps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.musicApps, JSON.stringify(musicApps));
    } catch {
      // Ignore storage quota errors
    }
  }, [musicApps]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.storeApps, JSON.stringify(storeApps));
    } catch {
      // Ignore storage quota errors
    }
  }, [storeApps]);

  // Load disk themes, detect installed OS browsers, audio outputs, Wi-Fi, local media & real games on startup
  useEffect(() => {
    void desktopBridge
      .loadCustomThemes()
      .then((diskThemes) => {
        if (diskThemes.length > 0) {
          setCustomThemes((prev) => {
            const merged = new Map(prev.map((t) => [t.id, t]));
            diskThemes.forEach((t) => merged.set(t.id, t));
            return Array.from(merged.values());
          });
        }
      })
      .catch(() => {});

    void desktopBridge
      .detectBrowsers()
      .then((detected) => {
        if (detected.length > 0) setBrowserOptions(detected);
      })
      .catch(() => {});

    void desktopBridge
      .listAudioOutputs()
      .then((outputs) => {
        if (outputs.length > 0 || isNativeDesktop) setAudioOutputs(outputs);
      })
      .catch(() => {});

    if (isNativeDesktop && !settings.demoMode) {
      void desktopBridge
        .scanWifiNetworks()
        .then((nets) => setWifiNetworks(nets))
        .catch(() => {});

      void desktopBridge
        .scanLocalMedia('video', settings.localVideoFolder)
        .then((vids) => setLocalVideos(vids))
        .catch(() => {});

      void desktopBridge
        .scanLocalMedia('music', settings.localMusicFolder)
        .then((tracks) => setLocalMusic(tracks))
        .catch(() => {});

      void Promise.all([
        desktopBridge.loadLibraryCache().catch(() => [] as GameEntry[]),
        desktopBridge.scanLibraries(settings.customFolders).catch(() => null),
      ]).then(([cached, scanRes]) => {
        const merged = new Map<string, GameEntry>();
        for (const g of cached) merged.set(g.id, g);
        if (scanRes?.games) {
          for (const g of scanRes.games) {
            if (!merged.has(g.id)) merged.set(g.id, g);
          }
        }
        const finalGames = Array.from(merged.values());
        setGames((prev) => {
          const prevMap = new Map(prev.map((g) => [g.id, g]));
          for (const g of finalGames) {
            if (!prevMap.has(g.id)) prevMap.set(g.id, g);
          }
          return Array.from(prevMap.values());
        });
      });
    }

    void readOfflineCacheStats(games)
      .then((stats) => {
        if (stats) setCacheStats(stats);
      })
      .catch(() => {});

    // Automatic background update check & install on native desktop launch (if enabled)
    if (isNativeDesktop && settings.autoUpdateEnabled !== false) {
      const updateTimer = window.setTimeout(() => {
        void desktopBridge
          .checkForAppUpdate()
          .then(async (info) => {
            if (info.available) {
              setAvailableUpdate(info);
              setUpdateStatus('installing');
              showToast(
                `Updating pcXMB to v${info.latestVersion ?? 'latest'}`,
                'Downloading verified release — pcXMB will relaunch automatically.',
                'info'
              );
              try {
                await desktopBridge.installAppUpdate();
              } catch (err) {
                setUpdateStatus('available');
                const detail = err instanceof Error ? err.message : String(err);
                showToast('Auto-update failed', detail, 'warning');
              }
            } else {
              setUpdateStatus('upToDate');
            }
          })
          .catch(() => {
            // Silently ignore offline / network errors during background startup check
          });
      }, 3500);

      return () => window.clearTimeout(updateTimer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync audio engine & CSS theme tokens
  useEffect(() => {
    xmbAudio.setMuted(settings.audioMuted);
    xmbAudio.setProfile(activeTheme.soundProfile);
    document.documentElement.style.setProperty('--xmb-accent', activeTheme.accentColor);
    document.documentElement.style.setProperty('--xmb-panel-bg', activeTheme.panelBg);
    if (activeTheme.fontFamily) {
      document.documentElement.style.setProperty(
        '--xmb-font-body',
        `"${activeTheme.fontFamily}", "Plus Jakarta Sans", system-ui, sans-serif`
      );
    }
  }, [settings.audioMuted, activeTheme]);

  // Shift category position left or right
  const shiftCategoryOrder = useCallback(
    (fromIndex: number, direction: -1 | 1) => {
      const targetIndex = fromIndex + direction;
      if (targetIndex < 0 || targetIndex >= settings.categoryOrder.length) {
        xmbAudio.playError();
        return;
      }
      xmbAudio.playTick('horizontal');
      setSettings((prev) => {
        const next = [...prev.categoryOrder];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(targetIndex, 0, moved);
        return { ...prev, categoryOrder: next };
      });
      setCategoryIndex(targetIndex);
    },
    [settings.categoryOrder.length]
  );

  // Windows Wi-Fi actions
  const handleScanWifi = useCallback(async () => {
    if (wifiScanning) return;
    setWifiScanning(true);
    try {
      const found = await desktopBridge.scanWifiNetworks();
      setWifiNetworks((prev) => {
        const activeSsid = prev.find((n) => n.connected)?.ssid;
        return found.map((n) => ({
          ...n,
          connected: activeSsid ? n.ssid === activeSsid : n.connected,
        }));
      });
    } catch {
      xmbAudio.playError();
      showToast('Wi-Fi scan failed', 'Check that your Windows WLAN adapter is enabled.', 'warning');
    } finally {
      setWifiScanning(false);
    }
  }, [showToast, wifiScanning]);

  const handleConnectWifi = useCallback(
    async (ssid: string, password: string) => {
      setWifiConnectingSsid(ssid);
      xmbAudio.playConfirm();
      try {
        const msg = await desktopBridge.connectWifiNetwork(ssid, password);
        setWifiNetworks((prev) => prev.map((n) => ({ ...n, connected: n.ssid === ssid })));
        showToast(`Connected to ${ssid}`, msg, 'success');
      } catch {
        xmbAudio.playError();
        showToast(
          `Could not connect to ${ssid}`,
          'Verify your Wi-Fi password and try again.',
          'warning'
        );
      } finally {
        setWifiConnectingSsid(null);
      }
    },
    [showToast]
  );

  const handleDisconnectWifi = useCallback(async () => {
    xmbAudio.playCancel();
    await desktopBridge.disconnectWifi();
    setWifiNetworks((prev) => prev.map((n) => ({ ...n, connected: false })));
    showToast('Disconnected from Wi-Fi');
  }, [showToast]);

  // Launch Game or Trigger Storefront Install for Uninstalled Backlog Titles
  const launchGame = useCallback(
    async (game: GameEntry) => {
      if (game.installState === 'installing') {
        xmbAudio.playTick('vertical');
        showToast(`${game.title} is installing…`, `Managed by ${game.platformLabel}`);
        return;
      }

      if (game.installState === 'uninstalled') {
        xmbAudio.playConfirm();
        setGames((prev) =>
          prev.map((g) => (g.id === game.id ? { ...g, installState: 'installing' } : g))
        );
        const res = await desktopBridge.triggerGameInstall(game);
        showToast(`Installing ${game.title}`, res.message, 'info');

        if (res.mode === 'preview') {
          window.setTimeout(() => {
            setGames((prev) =>
              prev.map((g) =>
                g.id === game.id
                  ? { ...g, installState: 'installed', lastPlayed: 'Ready to play' }
                  : g
              )
            );
            showToast(
              `${game.title} installed`,
              'Added to your local library and ready to launch.',
              'success'
            );
          }, 2600);
        }
        return;
      }

      xmbAudio.playLaunch();
      try {
        const { mode } = await desktopBridge.launchGame(game, settings.autoSuspendOnLaunch);
        const argsSuffix = game.launchArgs?.trim() ? ` ${game.launchArgs.trim()}` : '';
        const isMac = getOsLabels().os === 'macos';
        const launchCommand =
          game.emulatorBackend === 'retroarch' && game.emulatorCore
            ? isMac
              ? `RetroArch -f -L "${game.emulatorCore}" "${game.executablePath}"${argsSuffix}`
              : `retroarch.exe -f -L cores\\${game.emulatorCore} "${game.executablePath}"${argsSuffix}`
            : `${game.launchUri || game.executablePath}${argsSuffix}`;

        setOverlay({
          type: 'suspendedTarget',
          target: {
            id: game.id,
            title: game.title,
            kind: 'game',
            launchCommand,
            gameRef: game,
          },
          startedAt: Date.now(),
          runtimeMode: mode,
        });
      } catch (err) {
        xmbAudio.playError();
        showToast(
          `Unable to launch ${game.title}`,
          err instanceof Error ? err.message : String(err),
          'warning'
        );
      }
    },
    [settings.autoSuspendOnLaunch, showToast]
  );

  // Launch Streaming / Native Desktop / Store App
  const launchMediaApp = useCallback(
    async (app: MediaAppEntry) => {
      xmbAudio.playLaunch();
      try {
        const { mode, commandPreview } = await desktopBridge.launchMediaApp(
          app,
          settings.defaultBrowser
        );
        const isChromiumBrowser =
          settings.defaultBrowser === 'chrome' ||
          settings.defaultBrowser === 'edge' ||
          settings.defaultBrowser === 'brave' ||
          settings.defaultBrowser === 'opera';
        const needsMacAccessibility =
          mode === 'tauri' &&
          getOsLabels().os === 'macos' &&
          !fullscreenAutomationGranted &&
          (app.launchMethod !== 'web-app' || !isChromiumBrowser);
        if (needsMacAccessibility) {
          showToast(
            'Enable Fullscreen App Control on macOS',
            'Grant pcXMB Accessibility access in Settings → macOS System & Network to auto-fullscreen every app.',
            'info'
          );
        }
        setOverlay({
          type: 'suspendedTarget',
          target: {
            id: app.id,
            title: app.name,
            kind: 'app',
            launchCommand: commandPreview,
          },
          startedAt: Date.now(),
          runtimeMode: mode,
        });
      } catch (err) {
        xmbAudio.playError();
        showToast(
          `Unable to launch ${app.name}`,
          err instanceof Error ? err.message : String(err),
          'warning'
        );
      }
    },
    [fullscreenAutomationGranted, settings.defaultBrowser, showToast]
  );

  // Launch Web Browser (asks for default browser on first launch!)
  const launchWebBrowser = useCallback(
    async (browserOverride?: BrowserId, url?: string) => {
      const chosen = browserOverride ?? settings.defaultBrowser;
      if (!chosen) {
        xmbAudio.playDrawer(true);
        setOverlay({
          type: 'browserSetup',
          launchAfterSelect: true,
          pendingUrl: url,
        });
        return;
      }

      xmbAudio.playLaunch();
      const browserName =
        browserOptions.find((b) => b.id === chosen)?.name ?? 'Default Web Browser';
      try {
        const { mode, commandPreview } = await desktopBridge.launchBrowser(
          chosen,
          url,
          browserOptions
        );
        const isChromiumBrowser =
          chosen === 'chrome' || chosen === 'edge' || chosen === 'brave' || chosen === 'opera';
        if (
          mode === 'tauri' &&
          getOsLabels().os === 'macos' &&
          !fullscreenAutomationGranted &&
          !isChromiumBrowser
        ) {
          showToast(
            `Enable Fullscreen App Control for ${browserName}`,
            'Grant pcXMB Accessibility access in Settings → macOS System & Network (or pick Chrome/Brave/Edge).',
            'info'
          );
        }
        setOverlay({
          type: 'suspendedTarget',
          target: {
            id: `browser-${chosen}`,
            title: url ? `${browserName} — ${url.replace(/^https?:\/\//, '')}` : browserName,
            kind: 'browser',
            launchCommand: commandPreview,
          },
          startedAt: Date.now(),
          runtimeMode: mode,
        });
      } catch (err) {
        xmbAudio.playError();
        showToast(
          `Unable to launch ${browserName}`,
          err instanceof Error ? err.message : String(err),
          'warning'
        );
      }
    },
    [browserOptions, fullscreenAutomationGranted, settings.defaultBrowser, showToast]
  );

  // Music transport controls (shared by Music library, mini-bar, and Hold-Guide Quick Menu)
  const handleToggleMusicPlay = useCallback(() => {
    if (localMusic.length === 0) {
      xmbAudio.playError();
      return;
    }
    const track = localMusic[musicTrackIndex] ?? localMusic[0];
    if (isMusicPlaying) {
      xmbAudio.playCancel();
      setIsMusicPlaying(false);
      showToast(`Paused: ${track.title}`);
    } else {
      xmbAudio.playConfirm();
      setIsMusicPlaying(true);
      showToast(`Now Playing: ${track.title}`, `${track.subtitle} · ${track.formatLabel}`, 'success');
    }
  }, [isMusicPlaying, localMusic, musicTrackIndex, showToast]);

  const handleNextMusicTrack = useCallback(() => {
    if (localMusic.length === 0) {
      xmbAudio.playError();
      return;
    }
    xmbAudio.playTick('horizontal');
    const nextIdx = (musicTrackIndex + 1) % localMusic.length;
    setMusicTrackIndex(nextIdx);
    setIsMusicPlaying(true);
    const nextTrack = localMusic[nextIdx];
    showToast(`Next Track: ${nextTrack.title}`, `${nextTrack.subtitle} · ${nextTrack.formatLabel}`);
  }, [localMusic, musicTrackIndex, showToast]);

  const handlePrevMusicTrack = useCallback(() => {
    if (localMusic.length === 0) {
      xmbAudio.playError();
      return;
    }
    xmbAudio.playTick('horizontal');
    const prevIdx = (musicTrackIndex - 1 + localMusic.length) % localMusic.length;
    setMusicTrackIndex(prevIdx);
    setIsMusicPlaying(true);
    const prevTrack = localMusic[prevIdx];
    showToast(`Previous Track: ${prevTrack.title}`, `${prevTrack.subtitle} · ${prevTrack.formatLabel}`);
  }, [localMusic, musicTrackIndex, showToast]);

  const handleAdjustVolume = useCallback((delta: number) => {
    xmbAudio.playTick('horizontal');
    setSettings((prev) => {
      const nextVol = Math.max(0, Math.min(100, prev.systemVolume + delta));
      void desktopBridge.setWindowsVolume(nextVol);
      return { ...prev, systemVolume: nextVol };
    });
  }, []);

  // Quick Audio Output & Display Projection Switcher handlers
  const handleSelectAudioOutput = useCallback(
    async (deviceId: string) => {
      const device = audioOutputs.find((d) => d.id === deviceId);
      if (!device) return;
      xmbAudio.playConfirm();
      setSettings((s) => ({ ...s, activeAudioOutputId: device.id }));
      setAudioOutputs((prev) => prev.map((d) => ({ ...d, isDefault: d.id === device.id })));
      const msg = await desktopBridge.setAudioOutput(device);
      showToast(`Audio Output: ${device.name}`, msg, 'success');
    },
    [audioOutputs, showToast]
  );

  const handleCycleAudioOutput = useCallback(
    (direction: -1 | 1 = 1) => {
      if (audioOutputs.length === 0) return;
      const curIdx = Math.max(
        0,
        audioOutputs.findIndex((d) => d.id === settings.activeAudioOutputId)
      );
      const nextDev = audioOutputs[(curIdx + direction + audioOutputs.length) % audioOutputs.length];
      if (nextDev) void handleSelectAudioOutput(nextDev.id);
    },
    [audioOutputs, handleSelectAudioOutput, settings.activeAudioOutputId]
  );

  const handleSelectDisplayMode = useCallback(
    async (mode: DisplayOutputMode) => {
      xmbAudio.playConfirm();
      setSettings((s) => ({ ...s, displayOutputMode: mode }));
      const msg = await desktopBridge.setDisplayMode(mode);
      const profile = DISPLAY_OUTPUT_PROFILES.find((p) => p.id === mode);
      showToast(`Display Output: ${profile?.label ?? mode}`, msg, 'success');
    },
    [showToast]
  );

  const handleCycleDisplayMode = useCallback(
    (direction: -1 | 1 = 1) => {
      const curIdx = Math.max(
        0,
        DISPLAY_OUTPUT_PROFILES.findIndex((p) => p.id === settings.displayOutputMode)
      );
      const nextProfile =
        DISPLAY_OUTPUT_PROFILES[
          (curIdx + direction + DISPLAY_OUTPUT_PROFILES.length) % DISPLAY_OUTPUT_PROFILES.length
        ];
      if (nextProfile) void handleSelectDisplayMode(nextProfile.id);
    },
    [handleSelectDisplayMode, settings.displayOutputMode]
  );

  // Boot-to-Console Mode (Startup + Borderless Fullscreen in one switch)
  const handleToggleBootToConsole = useCallback(() => {
    xmbAudio.playConfirm();
    const next = !settings.bootToConsole;
    setSettings((s) => ({
      ...s,
      bootToConsole: next,
      startWithWindows: next,
      fullscreenBorderless: next ? true : s.fullscreenBorderless,
    }));
    void desktopBridge.setStartWithWindows(next);
    if (next) void desktopBridge.setFullscreenBorderless(true);
    showToast(
      `Boot-to-Console Mode ${next ? 'Enabled' : 'Disabled'}`,
      next
        ? 'pcXMB will launch on Windows startup directly into borderless fullscreen.'
        : 'Disabled automatic console boot.',
      'success'
    );
  }, [settings.bootToConsole, showToast]);

  // Portable Mode & Backup / Restore handlers
  const handleTogglePortableMode = useCallback(
    async (enabled: boolean) => {
      xmbAudio.playConfirm();
      setSettings((s) => ({ ...s, portableMode: enabled }));
      const msg = await desktopBridge.setPortableMode(enabled);
      showToast(enabled ? 'Portable Mode Enabled' : 'Standard AppData Mode', msg, 'success');
    },
    [showToast]
  );

  const handleExportBackup = useCallback(() => {
    xmbAudio.playConfirm();
    const payload = {
      format: 'pcxmb-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      games,
      customThemes,
      customIcons,
      plugins,
      videoApps,
      musicApps,
      storeApps,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pcxmb-backup-${new Date().toISOString().slice(0, 10)}.pcxmb-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported', 'Saved settings, library, themes, icons & plugins.', 'success');
  }, [
    customIcons,
    customThemes,
    games,
    musicApps,
    plugins,
    settings,
    showToast,
    storeApps,
    videoApps,
  ]);

  const handleImportBackup = useCallback(
    (jsonText: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.games)) {
          xmbAudio.playError();
          return { ok: false, message: 'Invalid backup file. Expected a pcXMB backup JSON.' };
        }
        xmbAudio.playConfirm();
        setGames(parsed.games as GameEntry[]);
        if (parsed.settings && typeof parsed.settings === 'object') {
          const incoming = parsed.settings as Partial<AppSettings>;
          setSettings({
            ...getDefaultSettingsForOs(isTauriRuntime()),
            ...incoming,
            categoryOrder: normalizeCategoryOrder(incoming.categoryOrder),
          });
        }
        if (Array.isArray(parsed.customThemes)) {
          setCustomThemes(parsed.customThemes as ThemeConfig[]);
        }
        if (parsed.customIcons && typeof parsed.customIcons === 'object') {
          setCustomIcons(parsed.customIcons as Record<string, string>);
        }
        if (Array.isArray(parsed.plugins)) {
          setPlugins(mergeWithBuiltinPlugins(parsed.plugins as XmbPluginManifest[]));
        }
        if (Array.isArray(parsed.videoApps)) setVideoApps(parsed.videoApps as MediaAppEntry[]);
        if (Array.isArray(parsed.musicApps)) setMusicApps(parsed.musicApps as MediaAppEntry[]);
        if (Array.isArray(parsed.storeApps)) setStoreApps(parsed.storeApps as MediaAppEntry[]);

        showToast('Backup restored', 'Library, themes, plugins, and layout imported.', 'success');
        return { ok: true, message: 'Restored pcXMB backup successfully.' };
      } catch {
        xmbAudio.playError();
        return { ok: false, message: 'Could not parse JSON backup archive.' };
      }
    },
    [showToast]
  );

  const handleRebuildOfflineCache = useCallback(() => {
    xmbAudio.playConfirm();
    void syncLibraryToOfflineCache(games).then((stats) => setCacheStats(stats));
    void desktopBridge.saveLibraryCache(games).catch(() => {});
  }, [games]);

  // Modular Plugin Architecture handlers
  const handleTogglePlugin = useCallback(
    (pluginId: string) => {
      xmbAudio.playTick('vertical');
      setPlugins((prev) =>
        prev.map((p) => (p.id === pluginId ? { ...p, enabled: !p.enabled } : p))
      );
      const target = plugins.find((p) => p.id === pluginId);
      if (target) {
        showToast(`${target.name} ${target.enabled ? 'disabled' : 'enabled'}`);
      }
    },
    [plugins, showToast]
  );

  const handleInstallPlugin = useCallback(
    (plugin: XmbPluginManifest) => {
      xmbAudio.playConfirm();
      setPlugins((prev) => [...prev.filter((p) => p.id !== plugin.id), plugin]);
      showToast(`Plugin installed: ${plugin.name}`, `v${plugin.version} · ${plugin.category}`, 'success');
    },
    [showToast]
  );

  const handleRemovePlugin = useCallback(
    (pluginId: string) => {
      xmbAudio.playCancel();
      setPlugins((prev) => prev.filter((p) => p.id !== pluginId));
      showToast('Custom plugin removed');
    },
    [showToast]
  );

  // Discord integration actions
  const handleJoinLeaveDiscordVoice = useCallback(
    (channelId: string) => {
      const channel = DISCORD_VOICE_CHANNELS.find((c) => c.id === channelId);
      setDiscordState((prev) => {
        const leaving = prev.connectedChannelId === channelId;
        if (leaving) {
          xmbAudio.playCancel();
          showToast('Disconnected from Discord Voice');
          return { ...prev, connectedChannelId: null };
        }
        xmbAudio.playConfirm();
        if (channel) {
          showToast(
            `Joined Discord Voice: ${channel.channelName}`,
            channel.serverName,
            'success'
          );
        }
        return { ...prev, connectedChannelId: channelId };
      });
    },
    [showToast]
  );

  const handleToggleDiscordMic = useCallback(() => {
    xmbAudio.playTick('vertical');
    setDiscordState((prev) => {
      const nextMuted = !prev.micMuted;
      showToast(nextMuted ? 'Discord Microphone Muted' : 'Discord Microphone Unmuted');
      return { ...prev, micMuted: nextMuted };
    });
  }, [showToast]);

  const handleToggleDiscordDeafen = useCallback(() => {
    xmbAudio.playTick('vertical');
    setDiscordState((prev) => {
      const nextDeaf = !prev.deafened;
      showToast(nextDeaf ? 'Discord Audio Deafened' : 'Discord Audio Undeafened');
      return {
        ...prev,
        deafened: nextDeaf,
        micMuted: nextDeaf ? true : prev.micMuted,
      };
    });
  }, [showToast]);

  const handleToggleDiscordRichPresence = useCallback(() => {
    xmbAudio.playConfirm();
    setDiscordState((prev) => {
      const next = !prev.richPresenceEnabled;
      showToast(
        next ? 'Discord Rich Presence Enabled' : 'Discord Rich Presence Paused',
        next ? 'Active pcXMB game status will be shared with friends.' : undefined
      );
      return { ...prev, richPresenceEnabled: next };
    });
  }, [showToast]);

  const handleLaunchDiscordApp = useCallback(() => {
    setQuickMenuOpen(false);
    const isMac = getOsLabels().os === 'macos';
    void launchMediaApp({
      id: 'app-discord-desktop',
      category: 'apps',
      name: 'Discord',
      subtitle: isMac ? 'macOS App · Voice & Rich Presence' : 'Desktop Client · Voice & Rich Presence',
      launchMethod: isMac ? 'executable' : 'uri',
      executablePath: isMac ? '/Applications/Discord.app' : undefined,
      uri: isMac ? 'https://discord.com/app' : 'discord://',
      wingetId: 'Discord.Discord',
      brewCask: 'discord',
      accentColor: '#5865F2',
      shortBadge: 'DC',
      iconKey: 'discord',
    });
  }, [launchMediaApp]);

  // Open Local Video or Play Local Music
  const openLocalMedia = useCallback(
    async (file: LocalMediaFile) => {
      if (file.kind === 'music') {
        const idx = localMusic.findIndex((t) => t.id === file.id);
        if (idx >= 0 && isMusicPlaying && musicTrackIndex === idx) {
          xmbAudio.playCancel();
          setIsMusicPlaying(false);
          showToast('Paused local music playback');
        } else {
          xmbAudio.playConfirm();
          if (idx >= 0) setMusicTrackIndex(idx);
          setIsMusicPlaying(true);
          showToast(`Now Playing: ${file.title}`, `${file.subtitle} · ${file.formatLabel}`, 'success');
        }
        return;
      }

      xmbAudio.playLaunch();
      const { mode, commandPreview } = await desktopBridge.openLocalMediaFile(file);
      setOverlay({
        type: 'suspendedTarget',
        target: {
          id: file.id,
          title: file.title,
          kind: 'media',
          launchCommand: commandPreview,
        },
        startedAt: Date.now(),
        runtimeMode: mode,
      });
    },
    [isMusicPlaying, localMusic, musicTrackIndex, showToast]
  );

  const handleResumeFromTarget = useCallback(
    (target: SuspendedTarget, elapsedSeconds: number) => {
      xmbAudio.playCancel();
      if (target.gameRef) {
        const addedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
        setGames((prev) =>
          prev.map((g) =>
            g.id === target.gameRef!.id
              ? {
                  ...g,
                  playtimeMinutes: g.playtimeMinutes + addedMinutes,
                  lastPlayed: 'Just now',
                }
              : g
          )
        );
      }
      setOverlay({ type: 'none' });
      showToast(
        `Returned from ${target.title}`,
        'WebGL silk wave resumed and pcXMB focus restored.',
        'success'
      );
    },
    [showToast]
  );

  const handleScanLibraries = useCallback(async () => {
    if (scanning) return;
    setScanning(true);
    xmbAudio.playConfirm();
    try {
      const result = await desktopBridge.scanLibraries(settings.customFolders);
      if (result.games && result.games.length > 0) {
        setGames((prev) => {
          const existing = new Map(prev.map((g) => [g.id, g]));
          for (const discovered of result.games!) {
            if (!existing.has(discovered.id)) {
              existing.set(discovered.id, discovered);
            }
          }
          return Array.from(existing.values());
        });
      }
      showToast(
        `Library scan complete (${result.discoveredCount} titles)`,
        result.sources.join(' · '),
        'success'
      );
    } catch {
      xmbAudio.playError();
      showToast('Library scan failed', 'Check folder permissions in Settings.', 'warning');
    } finally {
      setScanning(false);
    }
  }, [scanning, settings.customFolders, showToast]);

  const handleToggleDemoMode = useCallback(async () => {
    const nextDemo = !settings.demoMode;
    xmbAudio.playConfirm();
    setSettings((s) => ({ ...s, demoMode: nextDemo }));

    if (nextDemo) {
      setGames(INITIAL_GAMES);
      setLocalVideos(LOCAL_VIDEOS);
      setLocalMusic(LOCAL_MUSIC_TRACKS);
      setWifiNetworks(INITIAL_WIFI_NETWORKS);
      setBluetoothDevices(INITIAL_BLUETOOTH_DEVICES);
      setAudioOutputs(INITIAL_AUDIO_OUTPUTS);
      showToast(
        'Developer Demo Mode Enabled',
        'Loaded sample games, ROMs, local media, and mock hardware.',
        'info'
      );
      return;
    }

    // Turning Demo Mode OFF: purge all sample fixtures and load real native system data
    setGames([]);
    setLocalVideos([]);
    setLocalMusic([]);
    setBluetoothDevices([]);
    if (isNativeDesktop) {
      const [scanRes, vids, tracks, nets, outputs] = await Promise.all([
        desktopBridge.scanLibraries(settings.customFolders).catch(() => null),
        desktopBridge.scanLocalMedia('video', settings.localVideoFolder).catch(() => []),
        desktopBridge.scanLocalMedia('music', settings.localMusicFolder).catch(() => []),
        desktopBridge.scanWifiNetworks().catch(() => []),
        desktopBridge.listAudioOutputs().catch(() => []),
      ]);
      setGames(scanRes?.games ?? []);
      setLocalVideos(vids);
      setLocalMusic(tracks);
      setWifiNetworks(nets);
      setAudioOutputs(outputs);
    } else {
      setWifiNetworks([]);
      setAudioOutputs([]);
    }
    showToast(
      'Demo Mode Disabled',
      'Cleared sample fixtures — showing only your real system libraries.',
      'success'
    );
  }, [
    isNativeDesktop,
    settings.customFolders,
    settings.demoMode,
    settings.localMusicFolder,
    settings.localVideoFolder,
    showToast,
  ]);

  const activeCategory = orderedCategories[categoryIndex]?.id ?? 'favorites';

  // Filtered multi-storefront library (respects active storefront plugins, hidden, and uninstalled backlog toggle)
  const visibleLibraryGames = useMemo(
    () =>
      games.filter(
        (g) =>
          STOREFRONT_PLATFORMS.has(g.platform) &&
          isStorefrontEnabledByPlugins(plugins, g.platform as StorefrontPlatformId) &&
          (settings.showHiddenGames || !g.isHidden) &&
          (settings.showUninstalledGames || g.installState !== 'uninstalled')
      ),
    [games, plugins, settings.showHiddenGames, settings.showUninstalledGames]
  );

  const favoriteGames = useMemo(
    () => games.filter((g) => g.isFavorite && (settings.showHiddenGames || !g.isHidden)),
    [games, settings.showHiddenGames]
  );

  // Build rows for active column or sub-folder
  const activeRows: XmbRow[] = useMemo(() => {
    // 1. Settings sub-folders
    if (activeCategory === 'settings' && subFolder?.category === 'settings') {
      const groupId = subFolder.id as SettingsGroupId;

      if (groupId === 'windowsNetwork') {
        const osLabels = getOsLabels();
        const connectedBtCount = bluetoothDevices.filter((d) => d.connected).length;
        return [
          {
            id: 'win-wifi',
            title: 'Wi-Fi & Internet Connection',
            subtitle: connectedWifiSsid
              ? `Connected to ${connectedWifiSsid} · Select to switch networks`
              : `Not connected · Scan & connect to ${osLabels.osName} Wi-Fi networks`,
            valueLabel: connectedWifiSsid || 'Offline',
            icon: () => <Wifi className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'wifiManager' });
              void handleScanWifi();
            },
          },
          {
            id: 'win-bluetooth',
            title: 'Bluetooth & Wireless Controllers',
            subtitle: 'Manage paired PlayStation, Xbox, 8BitDo controllers & audio',
            valueLabel: settings.bluetoothEnabled ? `${connectedBtCount} Active` : 'Off',
            icon: () => <Bluetooth className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'bluetoothManager' });
            },
          },
          {
            id: 'win-default-browser',
            title: 'Default Web Browser',
            subtitle: 'Browser launched by pcXMB Web Browser & web streaming apps',
            valueLabel: defaultBrowserObj ? defaultBrowserObj.name : 'Not Set',
            icon: () => <Globe className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'browserSetup', launchAfterSelect: false });
            },
          },
          {
            id: 'win-audio-display',
            title: 'Audio Output & Display Switcher',
            subtitle: `${activeAudioOutput?.name ?? 'Default Audio'} · Switch headset, TV HDMI & display mode`,
            valueLabel: `${settings.systemVolume}%`,
            icon: () => <Headphones className="h-7 w-7 text-sky-300" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'audioDisplaySwitcher' });
            },
          },
          ...(osLabels.os === 'macos'
            ? [
                {
                  id: 'mac-fullscreen-accessibility',
                  title: 'Fullscreen App Control (macOS Accessibility)',
                  subtitle: fullscreenAutomationGranted
                    ? 'Granted · pcXMB can automatically enter native macOS full-screen for launched apps & Safari'
                    : 'Permission needed · Enable pcXMB in Privacy & Security → Accessibility to auto-fullscreen all apps',
                  valueLabel: fullscreenAutomationGranted ? 'Granted' : 'Permission Needed',
                  icon: () => (
                    <Monitor
                      className={`h-7 w-7 ${fullscreenAutomationGranted ? 'text-emerald-300' : 'text-amber-300'}`}
                    />
                  ),
                  onActivate: () => {
                    xmbAudio.playConfirm();
                    void desktopBridge.openFullscreenAutomationSettings().catch(() => {});
                    showToast(
                      'Opened macOS Accessibility Settings',
                      'Toggle pcXMB ON under Privacy & Security → Accessibility so launched apps open full-screen.',
                      'info'
                    );
                  },
                },
              ]
            : []),
          {
            id: 'win-volume',
            title: 'System Master Volume',
            subtitle: 'Press Confirm to cycle volume level (25% steps)',
            valueLabel: `${settings.systemVolume}%`,
            icon: () =>
              settings.systemVolume === 0 ? (
                <VolumeX className="h-7 w-7 text-white/80" />
              ) : (
                <Volume2 className="h-7 w-7 text-white/90" />
              ),
            onActivate: () => {
              const nextVol = settings.systemVolume >= 100 ? 0 : settings.systemVolume + 25;
              xmbAudio.playConfirm();
              setSettings((s) => ({ ...s, systemVolume: nextVol }));
              void desktopBridge.setWindowsVolume(nextVol);
              showToast(`Master Volume: ${nextVol}%`);
            },
          },
        ];
      }

      if (groupId === 'layoutOrder') {
        return [
          {
            id: 'layout-live-reorder',
            title: 'Enter Live Bar Reorder Mode',
            subtitle: 'Slide any XMB category icon left or right directly on the bar',
            valueLabel: 'Press R',
            icon: () => <ArrowLeftRight className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              setSubFolder(null);
              setReorderMode(true);
              showToast(
                'Reorder Mode active',
                'Use Left / Right to slide the active icon, then press Confirm or Back to save.'
              );
            },
          },
          ...settings.categoryOrder.map((catId, idx) => ({
            id: `order-item-${catId}`,
            title: `${idx + 1}. ${CATEGORY_META[catId].label}`,
            subtitle:
              idx < settings.categoryOrder.length - 1
                ? 'Press Confirm to shift right'
                : 'Press Confirm to wrap to far left (slot 1)',
            valueLabel:
              idx === 0
                ? 'Far Left'
                : idx === settings.categoryOrder.length - 1
                  ? 'Far Right'
                  : `Slot ${idx + 1}`,
            icon: (active: boolean) => (
              <div className="scale-75">
                <XmbCategoryIcon
                  category={catId}
                  active={active}
                  tint={activeTheme.iconTint}
                  controllerIconStyle={settings.controllerIconStyle}
                  controllerFamily={
                    settings.glyphMode === 'xbox'
                      ? 'xbox'
                      : settings.glyphMode === '8bit'
                        ? '8bit'
                        : 'playstation'
                  }
                />
              </div>
            ),
            onActivate: () => {
              xmbAudio.playTick('horizontal');
              setSettings((prev) => {
                const next = [...prev.categoryOrder];
                const [item] = next.splice(idx, 1);
                const nextPos = idx < prev.categoryOrder.length - 1 ? idx + 1 : 0;
                next.splice(nextPos, 0, item);
                return { ...prev, categoryOrder: next };
              });
              setCategoryIndex((prevIdx) => {
                const next = [...settings.categoryOrder];
                const [item] = next.splice(idx, 1);
                const nextPos = idx < settings.categoryOrder.length - 1 ? idx + 1 : 0;
                next.splice(nextPos, 0, item);
                const newSettingsIdx = next.indexOf('settings');
                return newSettingsIdx >= 0 ? newSettingsIdx : prevIdx;
              });
            },
          })),
          {
            id: 'layout-reset-order',
            title: 'Reset Default Bar Order',
            subtitle: 'Favorites first, Browser second-to-last, Apps at the end',
            icon: () => <RotateCcw className="h-7 w-7 text-white/85" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              setSettings((s) => ({ ...s, categoryOrder: [...DEFAULT_CATEGORY_ORDER] }));
              setCategoryIndex(DEFAULT_CATEGORY_ORDER.indexOf('settings'));
              showToast('XMB bar order reset to default', undefined, 'success');
            },
          },
        ];
      }

      if (groupId === 'themes') {
        return [
          {
            id: 'theme-pack-studio',
            title: 'Theme Pack Studio',
            subtitle: 'Create, customize, import & export .pcxmb-theme.json packs',
            valueLabel: `${allThemes.length} Packs`,
            icon: () => <Sparkles className="h-7 w-7 text-sky-300" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'themePackStudio' });
            },
          },
          ...allThemes.map((t) => ({
            id: `theme-${t.id}`,
            title: t.name,
            subtitle: t.author ? `${t.description} · by ${t.author}` : t.description,
            valueLabel: settings.activeThemeId === t.id ? 'Active' : undefined,
            icon: (active: boolean) => (
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-md border ${
                  active ? 'border-white/80' : 'border-white/20'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${t.waveColors.bgDeep} 0%, ${t.waveColors.bgHorizon} 100%)`,
                }}
              >
                <div
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: t.waveColors.ribbonPrimary }}
                />
              </div>
            ),
            onActivate: () => {
              xmbAudio.playConfirm();
              setSettings((s) => ({ ...s, activeThemeId: t.id }));
              showToast(`Theme applied: ${t.name}`, 'Wave shader and palette updated.', 'success');
            },
          })),
          {
            id: 'theme-import-json',
            title: 'Quick Theme JSON Editor',
            subtitle: 'Directly inspect or paste raw /themes/*.json shader presets',
            icon: () => <Palette className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'themeImport' });
            },
          },
        ];
      }

      if (groupId === 'audioDisplay') {
        return [
          {
            id: 'setting-audio-mute',
            title: 'UI Sound Effects',
            subtitle: 'Web Audio navigation clicks, chimes, and drawer acoustics',
            valueLabel: settings.audioMuted ? 'Muted' : 'Enabled',
            icon: () =>
              settings.audioMuted ? (
                <VolumeX className="h-7 w-7 text-white/80" />
              ) : (
                <Volume2 className="h-7 w-7 text-white/95" />
              ),
            onActivate: () => {
              const nextMuted = !settings.audioMuted;
              setSettings((s) => ({ ...s, audioMuted: nextMuted }));
              if (!nextMuted) {
                xmbAudio.setMuted(false);
                xmbAudio.playConfirm();
              }
            },
          },
          {
            id: 'setting-fullscreen',
            title: 'Fullscreen Borderless',
            subtitle: 'Lock pcXMB to native borderless console viewport',
            valueLabel: settings.fullscreenBorderless ? 'On' : 'Windowed',
            icon: () => <Monitor className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              const next = !settings.fullscreenBorderless;
              setSettings((s) => ({ ...s, fullscreenBorderless: next }));
              void desktopBridge.setFullscreenBorderless(next);
              showToast(
                `Display mode: ${next ? 'Fullscreen Borderless' : 'Windowed'}`,
                undefined,
                'info'
              );
            },
          },
          {
            id: 'setting-controller-icon-style',
            title: 'Controller & Console Icon Style',
            subtitle: 'Switch controller & emulator icon packs between Solid, Outline, Duotone, and Full Color',
            valueLabel:
              settings.controllerIconStyle === 'outline'
                ? 'Outline'
                : settings.controllerIconStyle === 'duotone'
                  ? 'Duotone'
                  : settings.controllerIconStyle === 'full-color'
                    ? 'Full Color'
                    : 'Solid',
            icon: () => (
              <ControllerAssetIcon
                icon={
                  settings.glyphMode === 'xbox'
                    ? 'xbox-series-x'
                    : settings.glyphMode === '8bit'
                      ? '8bit'
                      : 'ps5'
                }
                style={settings.controllerIconStyle}
                className="h-7 w-8 text-white/95"
              />
            ),
            onActivate: () => {
              xmbAudio.playConfirm();
              const nextStyleMap: Record<
                AppSettings['controllerIconStyle'],
                AppSettings['controllerIconStyle']
              > = {
                solid: 'outline',
                outline: 'duotone',
                duotone: 'full-color',
                'full-color': 'solid',
              };
              const styleLabels: Record<AppSettings['controllerIconStyle'], string> = {
                solid: 'Solid',
                outline: 'Outline',
                duotone: 'Duotone',
                'full-color': 'Full Color',
              };
              const next = nextStyleMap[settings.controllerIconStyle];
              setSettings((s) => ({ ...s, controllerIconStyle: next }));
              showToast(
                `Icon Style: ${styleLabels[next]}`,
                'Updated controller & emulator icons across pcXMB.'
              );
            },
          },
          {
            id: 'setting-emulator-icon-type',
            title: 'Emulator Icon Type',
            subtitle: 'Choose whether retro systems in Emulators show Controller or Console hardware icons',
            valueLabel: settings.emulatorIconType === 'console' ? 'Console' : 'Controller',
            icon: () => (
              <ConsolePlatformIcon
                platform="ps2"
                active
                iconStyle={settings.controllerIconStyle}
                iconType={settings.emulatorIconType}
              />
            ),
            onActivate: () => {
              xmbAudio.playConfirm();
              const next: AppSettings['emulatorIconType'] =
                settings.emulatorIconType === 'controller' ? 'console' : 'controller';
              setSettings((s) => ({ ...s, emulatorIconType: next }));
              showToast(
                `Emulator Icons: ${next === 'console' ? 'Console Hardware' : 'Controller'}`,
                next === 'console'
                  ? 'Loading console icons from /assets/consoles/ (falls back to controller if missing).'
                  : 'Showing controller icons from /assets/controllers/.'
              );
            },
          },
          {
            id: 'setting-boot-console',
            title: 'Boot-to-Console Mode',
            subtitle: `Launch automatically at ${getOsLabels().osName} startup directly into borderless fullscreen`,
            valueLabel: settings.bootToConsole ? 'Enabled' : 'Disabled',
            icon: () => <Power className="h-7 w-7 text-sky-300" />,
            onActivate: handleToggleBootToConsole,
          },
          {
            id: 'setting-auto-suspend',
            title: 'Auto-Suspend & Resource Throttling',
            subtitle: 'Pause WebGL shaders & minimize shell while games run (0% GPU/VRAM overhead)',
            valueLabel: settings.autoSuspendOnLaunch ? 'On' : 'Off',
            icon: () => <PauseCircle className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              const next = !settings.autoSuspendOnLaunch;
              setSettings((s) => ({ ...s, autoSuspendOnLaunch: next }));
              showToast(
                `Auto-Suspend ${next ? 'Enabled' : 'Disabled'}`,
                next
                  ? 'Shaders pause and launcher minimizes when a game starts.'
                  : 'Background wave stays active during game sessions.'
              );
            },
          },
          {
            id: 'setting-autostart',
            title: getOsLabels().startOnLoginLabel,
            subtitle: getOsLabels().startOnLoginSubtitle,
            valueLabel: settings.startWithWindows ? 'Enabled' : 'Disabled',
            icon: () => <Power className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              const osLabels = getOsLabels();
              xmbAudio.playConfirm();
              const next = !settings.startWithWindows;
              setSettings((s) => ({
                ...s,
                startWithWindows: next,
                bootToConsole: next ? s.bootToConsole : false,
              }));
              void desktopBridge.setStartWithWindows(next);
              showToast(
                `${osLabels.startOnLoginLabel} ${next ? 'enabled' : 'disabled'}`,
                `Synced to ${osLabels.osName} startup configuration.`,
                'success'
              );
            },
          },
        ];
      }

      if (groupId === 'updatesAbout') {
        const osLabels = getOsLabels();
        const isNativeDesktop = isTauriRuntime();
        return [
          {
            id: 'setting-check-updates',
            title:
              availableUpdate?.available && availableUpdate.latestVersion
                ? `Install pcXMB v${availableUpdate.latestVersion}`
                : 'Check for pcXMB Updates',
            subtitle:
              updateStatus === 'installing'
                ? 'Downloading & verifying signed update package…'
                : updateStatus === 'checking'
                  ? 'Checking GitHub Releases (gh0st011/pcXMB)…'
                  : availableUpdate?.available && availableUpdate.latestVersion
                    ? `New release ready (current v${availableUpdate.currentVersion}) · Select to update & relaunch`
                    : `Signed in-app updater · Current version v${APP_VERSION}`,
            valueLabel:
              updateStatus === 'checking'
                ? 'Checking…'
                : updateStatus === 'installing'
                  ? 'Installing…'
                  : availableUpdate?.available && availableUpdate.latestVersion
                    ? `v${availableUpdate.latestVersion}`
                    : updateStatus === 'upToDate'
                      ? 'Up to date'
                      : `v${APP_VERSION}`,
            icon: () => (
              <RefreshCw
                className={`h-7 w-7 text-sky-300 ${
                  updateStatus === 'checking' || updateStatus === 'installing' ? 'animate-spin' : ''
                }`}
              />
            ),
            onActivate: () => {
              if (updateStatus === 'checking' || updateStatus === 'installing') return;
              xmbAudio.playConfirm();
              if (!isTauriRuntime()) {
                showToast(
                  'Desktop Updater Ready',
                  `Signed auto-updates run inside the native Windows & macOS executables (v${APP_VERSION}).`
                );
                return;
              }
              if (availableUpdate?.available) {
                setUpdateStatus('installing');
                showToast(
                  `Installing pcXMB v${availableUpdate.latestVersion ?? 'latest'}`,
                  'Downloading verified update — pcXMB will restart automatically.',
                  'info'
                );
                void desktopBridge.installAppUpdate().catch((err) => {
                  setUpdateStatus('available');
                  const detail = err instanceof Error ? err.message : String(err);
                  showToast('Update installation failed', detail, 'warning');
                });
                return;
              }
              setUpdateStatus('checking');
              void desktopBridge
                .checkForAppUpdate()
                .then((info) => {
                  if (info.available) {
                    setAvailableUpdate(info);
                    setUpdateStatus('available');
                    showToast(
                      `Update available: v${info.latestVersion ?? 'latest'}`,
                      'Select this option again to download, install, and relaunch.',
                      'success'
                    );
                  } else {
                    setAvailableUpdate(null);
                    setUpdateStatus('upToDate');
                    showToast(
                      'pcXMB is up to date',
                      `Running the latest release (v${info.currentVersion}).`,
                      'success'
                    );
                  }
                })
                .catch((err) => {
                  setUpdateStatus('idle');
                  const detail = err instanceof Error ? err.message : String(err);
                  showToast('Update check failed', detail, 'warning');
                });
            },
          },
          {
            id: 'setting-auto-update',
            title: 'Automatic Updates',
            subtitle: 'Check GitHub Releases on launch and auto-install signed pcXMB updates',
            valueLabel: settings.autoUpdateEnabled !== false ? 'On' : 'Off',
            icon: () => <CloudDownload className="h-7 w-7 text-emerald-300" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              const next = !(settings.autoUpdateEnabled !== false);
              setSettings((s) => ({ ...s, autoUpdateEnabled: next }));
              showToast(
                `Automatic Updates ${next ? 'Enabled' : 'Disabled'}`,
                next
                  ? 'pcXMB will automatically update when a new signed release is published.'
                  : 'Automatic update checks are disabled. You can still check manually above.'
              );
            },
          },
          {
            id: 'about-version-info',
            title: `About pcXMB`,
            subtitle: `Version v${APP_VERSION} · ${osLabels.osName} · ${
              isNativeDesktop ? 'Native Desktop Build' : 'Web Preview'
            }`,
            valueLabel: `v${APP_VERSION}`,
            icon: () => <Info className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              showToast(
                `pcXMB v${APP_VERSION}`,
                `${osLabels.osName} (${isNativeDesktop ? 'Native Desktop' : 'Web Preview'}) · Signed GitHub Auto-Updater`
              );
            },
          },
          {
            id: 'about-github-releases',
            title: 'Release Notes & GitHub Releases',
            subtitle: 'Open github.com/gh0st011/pcXMB/releases in your configured browser',
            valueLabel: 'gh0st011/pcXMB',
            icon: () => <ExternalLink className="h-7 w-7 text-sky-300" />,
            onActivate: () => {
              void launchWebBrowser(undefined, 'https://github.com/gh0st011/pcXMB/releases');
            },
          },
        ];
      }

      if (groupId === 'controller') {
        const nextGlyphMap: Record<AppSettings['glyphMode'], AppSettings['glyphMode']> = {
          auto: 'playstation',
          playstation: 'xbox',
          xbox: '8bit',
          '8bit': 'auto',
        };
        const labelMap: Record<AppSettings['glyphMode'], string> = {
          auto: 'Auto-Detect',
          playstation: 'PlayStation (× ○ △ □)',
          xbox: 'Xbox (A B Y X)',
          '8bit': '8Bit / Retro (A B X Y)',
        };
        return [
          {
            id: 'setting-glyph-mode',
            title: 'Controller Button Glyphs',
            subtitle: 'Out-of-the-box PlayStation, Xbox & 8BitDo / 8-bit auto-detection',
            valueLabel: labelMap[settings.glyphMode],
            icon: () => (
              <ControllerAssetIcon
                icon={
                  settings.glyphMode === 'xbox'
                    ? 'xbox-series-x'
                    : settings.glyphMode === '8bit'
                      ? '8bit'
                      : 'ps5'
                }
                style={settings.controllerIconStyle}
                className="h-7 w-8 text-white/90"
              />
            ),
            onActivate: () => {
              xmbAudio.playConfirm();
              const next = nextGlyphMap[settings.glyphMode];
              setSettings((s) => ({ ...s, glyphMode: next }));
              showToast(`Controller glyphs: ${labelMap[next]}`);
            },
          },
          {
            id: 'setting-deadzone',
            title: 'Plug-and-Play Controller Support',
            subtitle: '0.25 stick deadzone · HID POV hat & D-Input auto-mapping active',
            valueLabel: 'Ready',
            icon: () => <Sliders className="h-7 w-7 text-white/80" />,
            onActivate: () => {
              xmbAudio.playTick('vertical');
              showToast(
                'Zero-setup controller engine active',
                'Supports DualSense, DualShock, Xbox XInput, 8BitDo, and 8-bit USB/BT pads.'
              );
            },
          },
        ];
      }

      if (groupId === 'libraryScraping') {
        return [
          {
            id: 'setting-rescan',
            title: scanning ? 'Scanning Storefronts…' : 'Scan All Storefronts',
            subtitle: 'Steam, Epic, GOG, Xbox/Game Pass, EA, Ubisoft, Battle.net & ROMs',
            icon: () => (
              <RefreshCw className={`h-7 w-7 text-white/90 ${scanning ? 'animate-spin' : ''}`} />
            ),
            onActivate: () => {
              void handleScanLibraries();
            },
          },
          {
            id: 'setting-show-uninstalled',
            title: 'Show Uninstalled Backlog Games',
            subtitle: 'Browse owned-but-uninstalled titles and trigger couch installs',
            valueLabel: settings.showUninstalledGames ? 'Shown' : 'Installed Only',
            icon: () => <CloudDownload className="h-7 w-7 text-sky-300" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              const next = !settings.showUninstalledGames;
              setSettings((s) => ({ ...s, showUninstalledGames: next }));
              showToast(
                next ? 'Showing owned uninstalled backlog' : 'Showing installed games only'
              );
            },
          },
          {
            id: 'setting-sgdb-key',
            title: 'SteamGridDB API Key',
            subtitle: 'Configure personal API key for automatic artwork scraping & caching',
            valueLabel: settings.steamGridDbApiKey ? 'Configured' : 'Not Set',
            icon: () => <KeyRound className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'apiKey' });
            },
          },
          {
            id: 'setting-custom-folders',
            title: 'Custom Scan Folders',
            subtitle: `${settings.customFolders.length} custom directories indexed (.exe / .lnk / .url)`,
            icon: () => <FolderCog className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'customFolders' });
            },
          },
          {
            id: 'setting-show-hidden',
            title: 'Show Hidden Games',
            subtitle: 'Reveal titles hidden via the XMB Options drawer',
            valueLabel: settings.showHiddenGames ? 'Shown' : 'Hidden',
            icon: () => <Star className="h-7 w-7 text-white/85" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              setSettings((s) => ({ ...s, showHiddenGames: !s.showHiddenGames }));
            },
          },
        ];
      }

      if (groupId === 'developer') {
        const osLabels = getOsLabels();
        return [
          {
            id: 'dev-demo-mode',
            title: 'Demo Mode (Sample Games & Mock Media)',
            subtitle: settings.demoMode
              ? 'Showing built-in showcase games, ROMs & mock media · Select to disable'
              : 'Disabled (real system libraries only) · Select to load sample demo data',
            valueLabel: settings.demoMode ? 'Enabled' : 'Off',
            icon: () => <Wrench className="h-7 w-7 text-amber-300" />,
            onActivate: () => {
              void handleToggleDemoMode();
            },
          },
          {
            id: 'dev-runtime-info',
            title: 'Runtime Environment',
            subtitle: isNativeDesktop
              ? `Native Tauri Desktop Executable · ${osLabels.osName} (${osLabels.storeInstallHint})`
              : `Browser Web Preview · ${osLabels.osName} (native OS calls simulated)`,
            valueLabel: isNativeDesktop ? 'Native' : 'Preview',
            icon: () => <Monitor className="h-7 w-7 text-sky-300" />,
            onActivate: () => {
              xmbAudio.playConfirm();
              showToast(
                isNativeDesktop ? 'Native Desktop Runtime Active' : 'Web Preview Runtime',
                `OS: ${osLabels.osName} · Demo Mode: ${settings.demoMode ? 'On' : 'Off'}`
              );
            },
          },
          {
            id: 'dev-reset-setup',
            title: 'Reset Cached Data & Re-run Setup',
            subtitle: 'Clear saved settings, app lists & game cache, then launch the Setup Guide',
            icon: () => <RotateCcw className="h-7 w-7 text-rose-300" />,
            onActivate: () => {
              xmbAudio.playCancel();
              Object.values(STORAGE_KEYS).forEach((k) => {
                try {
                  localStorage.removeItem(k);
                } catch {
                  // ignore
                }
              });
              const fresh = getDefaultSettingsForOs(isNativeDesktop);
              setSettings(fresh);
              setGames(fresh.demoMode ? INITIAL_GAMES : []);
              setVideoApps(getVideoAppsForOs());
              setMusicApps(getMusicAppsForOs());
              setStoreApps(getStoreAppsForOs());
              setSubFolder(null);
              setOverlay({ type: 'setupGuide' });
              showToast('Reset complete', 'Re-opened Initial Setup Guide.', 'info');
            },
          },
        ];
      }
    }

    // 2. Emulators sub-folder (Individual console ROM list)
    if (activeCategory === 'emulators' && subFolder?.category === 'emulators') {
      const platformId = subFolder.id as EmulatorPlatformId;
      const roms = games.filter(
        (g) => g.platform === platformId && (settings.showHiddenGames || !g.isHidden)
      );
      return roms.map((game) => ({
        id: game.id,
        title: game.title,
        subtitle: game.subtitle || game.platformLabel,
        game,
        icon: (active) => (
          <GameRowIcon game={game} active={active} customIconUrl={customIcons[game.id]} />
        ),
        onActivate: () => {
          void launchGame(game);
        },
      }));
    }

    // 3. Video Local Library sub-folder
    if (activeCategory === 'video' && subFolder?.category === 'video') {
      return [
        ...localVideos.map((vid) => ({
          id: vid.id,
          title: vid.title,
          subtitle: `${vid.subtitle} · ${vid.formatLabel}`,
          valueLabel: vid.duration,
          icon: () => <Film className="h-7 w-7 text-white/90" />,
          onActivate: () => {
            void openLocalMedia(vid);
          },
        })),
        {
          id: 'rescan-local-videos',
          title: 'Refresh Local Videos',
          subtitle: settings.localVideoFolder,
          icon: () => <RefreshCw className="h-6 w-6 text-white/80" />,
          onActivate: async () => {
            xmbAudio.playConfirm();
            const found = await desktopBridge.scanLocalMedia('video', settings.localVideoFolder);
            setLocalVideos(found);
            showToast(`Indexed ${found.length} local videos`, settings.localVideoFolder, 'success');
          },
        },
      ];
    }

    // 4. Music Local Library sub-folder
    if (activeCategory === 'music' && subFolder?.category === 'music') {
      return [
        ...localMusic.map((track) => {
          const isPlaying = nowPlayingTrack?.id === track.id;
          return {
            id: track.id,
            title: track.title,
            subtitle: `${track.subtitle} · ${track.formatLabel}`,
            valueLabel: isPlaying ? 'Playing' : track.duration,
            icon: () =>
              isPlaying ? (
                <Pause className="h-7 w-7 text-sky-300" />
              ) : (
                <Disc3 className="h-7 w-7 text-white/90" />
              ),
            onActivate: () => {
              void openLocalMedia(track);
            },
          };
        }),
        {
          id: 'rescan-local-music',
          title: 'Refresh Local Music',
          subtitle: settings.localMusicFolder,
          icon: () => <RefreshCw className="h-6 w-6 text-white/80" />,
          onActivate: async () => {
            xmbAudio.playConfirm();
            const found = await desktopBridge.scanLocalMedia('music', settings.localMusicFolder);
            setLocalMusic(found);
            showToast(`Indexed ${found.length} local tracks`, settings.localMusicFolder, 'success');
          },
        },
      ];
    }

    // 5. Root Category Views
    if (activeCategory === 'video') {
      return [
        ...videoApps.map((app) => ({
          id: app.id,
          title: app.name,
          subtitle: app.subtitle,
          valueLabel:
            app.launchMethod === 'uwp-store'
              ? 'Store App'
              : app.launchMethod === 'executable'
                ? 'Desktop App'
                : 'Web TV',
          mediaApp: app,
          icon: (active: boolean) => (
            <MediaServiceTile
              iconKey={app.iconKey}
              badge={app.shortBadge}
              accentColor={app.accentColor}
              active={active}
              customIconUrl={customIcons[app.id]}
            />
          ),
          onActivate: () => {
            void launchMediaApp(app);
          },
        })),
        {
          id: 'video-local-library',
          title: 'Local Video Library',
          subtitle: `${settings.localVideoFolder} · ${localVideos.length} videos`,
          hasSubFolder: true,
          icon: () => <FolderOpen className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({ category: 'video', id: 'localVideos', label: 'Local Videos' });
            setSubItemIndex(0);
          },
        },
        {
          id: 'video-add-system-app',
          title: 'Add App to Video…',
          subtitle: `Pick from installed ${getOsLabels().osName} apps or add a custom executable / URL`,
          valueLabel: 'Manage',
          icon: () => (
            <div className="flex h-12 w-12 items-center justify-center rounded-md border border-dashed border-white/30 bg-white/5 text-white/90">
              <Plus className="h-6 w-6" />
            </div>
          ),
          onActivate: () => {
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'addMediaApp', targetCategory: 'video' });
          },
        },
      ];
    }

    if (activeCategory === 'music') {
      return [
        ...musicApps.map((app) => ({
          id: app.id,
          title: app.name,
          subtitle: app.subtitle,
          valueLabel:
            app.launchMethod === 'uwp-store'
              ? 'Store App'
              : app.launchMethod === 'executable'
                ? 'Desktop App'
                : 'Web App',
          mediaApp: app,
          icon: (active: boolean) => (
            <MediaServiceTile
              iconKey={app.iconKey}
              badge={app.shortBadge}
              accentColor={app.accentColor}
              active={active}
              customIconUrl={customIcons[app.id]}
            />
          ),
          onActivate: () => {
            void launchMediaApp(app);
          },
        })),
        {
          id: 'music-local-library',
          title: 'Local Music Library',
          subtitle: `${settings.localMusicFolder} · ${localMusic.length} tracks`,
          hasSubFolder: true,
          icon: () => <Music2 className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({ category: 'music', id: 'localMusic', label: 'Local Music' });
            setSubItemIndex(0);
          },
        },
        {
          id: 'music-add-system-app',
          title: 'Add App to Music…',
          subtitle: `Pick from installed ${getOsLabels().osName} apps or add a custom executable / URL`,
          valueLabel: 'Manage',
          icon: () => (
            <div className="flex h-12 w-12 items-center justify-center rounded-md border border-dashed border-white/30 bg-white/5 text-white/90">
              <Plus className="h-6 w-6" />
            </div>
          ),
          onActivate: () => {
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'addMediaApp', targetCategory: 'music' });
          },
        },
      ];
    }

    if (activeCategory === 'browser') {
      const osLabels = getOsLabels();
      return [
        {
          id: 'browser-launch-default',
          title: defaultBrowserObj ? `Open ${defaultBrowserObj.name}` : 'Open Web Browser',
          subtitle: defaultBrowserObj
            ? 'Launch your default browser in fullscreen living-room view'
            : `First launch — select your preferred default ${osLabels.osName} browser`,
          valueLabel: defaultBrowserObj ? 'Default' : 'Setup',
          icon: () => <Globe className="h-8 w-8 text-white/95" />,
          onActivate: () => {
            void launchWebBrowser();
          },
        },
        {
          id: 'browser-open-url',
          title: 'Enter Website Address',
          subtitle: 'Open a specific URL or quick bookmark in your browser',
          icon: () => <ExternalLink className="h-7 w-7 text-white/90" />,
          onActivate: () => {
            if (!settings.defaultBrowser) {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'browserSetup', launchAfterSelect: false });
              showToast('Choose a default browser first');
              return;
            }
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'browserUrl' });
          },
        },
        {
          id: 'browser-change-default',
          title: 'Change Default Browser',
          subtitle: defaultBrowserObj
            ? `Currently set to ${defaultBrowserObj.name}`
            : 'Safari, Edge, Chrome, Firefox, Brave, Opera GX, or System Default',
          icon: () => <Sliders className="h-7 w-7 text-white/85" />,
          onActivate: () => {
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'browserSetup', launchAfterSelect: false });
          },
        },
      ];
    }

    if (activeCategory === 'apps') {
      const connectedDiscordChannel =
        DISCORD_VOICE_CHANNELS.find((c) => c.id === discordState.connectedChannelId) ?? null;

      return storeApps.map((app) => {
        const isDiscord = app.launchMethod === 'discord';
        return {
          id: app.id,
          title: app.name,
          subtitle:
            isDiscord && connectedDiscordChannel
              ? `In Voice: ${connectedDiscordChannel.channelName} (${connectedDiscordChannel.serverName})`
              : app.subtitle,
          valueLabel: isDiscord
            ? connectedDiscordChannel
              ? 'Voice Live'
              : 'Voice & App'
            : app.launchMethod === 'uwp-store'
              ? 'Store App'
              : 'Launcher',
          mediaApp: app,
          icon: (active: boolean) => (
            <MediaServiceTile
              iconKey={app.iconKey}
              badge={app.shortBadge}
              accentColor={app.accentColor}
              active={active}
              customIconUrl={customIcons[app.id]}
            />
          ),
          onActivate: () => {
            if (isDiscord) {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'discordHub' });
              return;
            }
            void launchMediaApp(app);
          },
        };
      });
    }

    if (activeCategory === 'settings') {
      const osLabels = getOsLabels();
      return [
        {
          id: 'group-updates-about',
          title: 'System Update & About',
          subtitle:
            availableUpdate?.available && availableUpdate.latestVersion
              ? `Update ready: v${availableUpdate.latestVersion} (Current: v${APP_VERSION})`
              : `pcXMB v${APP_VERSION} · Auto-Updates ${
                  settings.autoUpdateEnabled !== false ? 'On' : 'Off'
                }`,
          valueLabel:
            availableUpdate?.available && availableUpdate.latestVersion
              ? `Update v${availableUpdate.latestVersion}`
              : `v${APP_VERSION}`,
          hasSubFolder: true,
          icon: () => <CloudDownload className="h-8 w-8 text-emerald-300" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({
              category: 'settings',
              id: 'updatesAbout',
              label: 'System Update & About',
            });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-windows-network',
          title: osLabels.systemSettingsLabel,
          subtitle: connectedWifiSsid
            ? `Wi-Fi: ${connectedWifiSsid} · Bluetooth, Browser & Volume`
            : 'Connect to Wi-Fi, Bluetooth controllers & default browser',
          hasSubFolder: true,
          icon: () => <Wifi className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({
              category: 'settings',
              id: 'windowsNetwork',
              label: osLabels.systemSettingsLabel,
            });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-layout-order',
          title: 'Customize XMB Bar Order',
          subtitle: 'Rearrange category icons freely or press R / Square on the bar',
          hasSubFolder: true,
          icon: () => <ArrowLeftRight className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({
              category: 'settings',
              id: 'layoutOrder',
              label: 'Customize XMB Bar',
            });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-themes',
          title: 'Theme & Wave Settings',
          subtitle: `Active: ${activeTheme.name} · Custom JSON themes`,
          hasSubFolder: true,
          icon: () => <Palette className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({ category: 'settings', id: 'themes', label: 'Theme & Wave' });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-audio-display',
          title: 'Audio & Display',
          subtitle: `${settings.audioMuted ? 'Muted' : 'UI Audio On'} · ${
            settings.fullscreenBorderless ? 'Fullscreen Borderless' : 'Windowed'
          }`,
          hasSubFolder: true,
          icon: () => <Monitor className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({ category: 'settings', id: 'audioDisplay', label: 'Audio & Display' });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-controller',
          title: 'Controller & Input',
          subtitle: `PlayStation · Xbox · 8BitDo / 8-bit ready (${
            settings.glyphMode === 'auto' ? 'Auto' : settings.glyphMode
          })`,
          hasSubFolder: true,
          icon: () => (
            <ControllerAssetIcon
              icon={
                settings.glyphMode === 'xbox'
                  ? 'xbox-series-x'
                  : settings.glyphMode === '8bit'
                    ? '8bit'
                    : 'ps5'
              }
              style={settings.controllerIconStyle}
              className="h-8 w-9 text-white/90"
            />
          ),
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({ category: 'settings', id: 'controller', label: 'Controller & Input' });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-library',
          title: 'Library & Storefronts',
          subtitle: 'Steam, Epic, GOG, Xbox, EA, Ubisoft, Battle.net & backlog',
          hasSubFolder: true,
          icon: () => <FolderCog className="h-8 w-8 text-white/90" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({
              category: 'settings',
              id: 'libraryScraping',
              label: 'Library & Storefronts',
            });
            setSubItemIndex(0);
          },
        },
        {
          id: 'group-portable-backup',
          title: 'Portable Mode, Backup & Cache',
          subtitle: settings.portableMode
            ? `Portable ./pcXMB-data/ · ${cacheStats.cachedGamesCount} cached offline`
            : `One-click migration backup · ${cacheStats.cachedGamesCount} titles cached offline`,
          valueLabel: settings.portableMode ? 'Portable' : `${cacheStats.estimatedSizeKb} KB`,
          icon: () => <FolderArchive className="h-8 w-8 text-emerald-300" />,
          onActivate: () => {
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'portableBackup' });
          },
        },
        {
          id: 'group-plugins',
          title: 'Plugins & Extensions',
          subtitle: 'Toggle storefront connectors, metadata scrapers & achievement trackers',
          valueLabel: `${plugins.filter((p) => p.enabled).length} Active`,
          icon: () => <Puzzle className="h-8 w-8 text-sky-300" />,
          onActivate: () => {
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'pluginsManager' });
          },
        },
        {
          id: 'group-setup-guide',
          title: 'Initial Setup Guide',
          subtitle: `Re-run service picker, ${osLabels.storeInstallHint} setup & console preferences`,
          valueLabel: 'Wizard',
          icon: () => <Sparkles className="h-8 w-8 text-sky-300" />,
          onActivate: () => {
            xmbAudio.playDrawer(true);
            setOverlay({ type: 'setupGuide' });
          },
        },
        {
          id: 'group-developer-options',
          title: 'Developer Options',
          subtitle: settings.demoMode
            ? 'Demo Mode active (sample data) · Runtime diagnostics & reset'
            : 'Demo Mode (Off) · Runtime diagnostics & cache reset',
          valueLabel: settings.demoMode ? 'Demo On' : undefined,
          hasSubFolder: true,
          icon: () => <Wrench className="h-8 w-8 text-amber-300" />,
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({
              category: 'settings',
              id: 'developer',
              label: 'Developer Options',
            });
            setSubItemIndex(0);
          },
        },
      ];
    }

    if (activeCategory === 'library') {
      if (visibleLibraryGames.length === 0) {
        return [
          {
            id: 'library-empty-scan',
            title: scanning ? 'Scanning Installed Games…' : 'Scan Installed Game Libraries',
            subtitle:
              'Auto-detect games from Steam, Epic, GOG, Battle.net & custom folders on this machine',
            icon: () => <RefreshCw className={`h-7 w-7 text-sky-300 ${scanning ? 'animate-spin' : ''}`} />,
            onActivate: () => {
              void handleScanLibraries();
            },
          },
          {
            id: 'library-empty-folders',
            title: 'Add Custom Game Folder…',
            subtitle: `Point pcXMB at any folder containing games (${getOsLabels().executableHint})`,
            icon: () => <FolderCog className="h-7 w-7 text-white/90" />,
            onActivate: () => {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'customFolders' });
            },
          },
        ];
      }
      return visibleLibraryGames.map((game) => ({
        id: game.id,
        title: game.title,
        subtitle: `${game.platformLabel} · ${game.genre}${
          game.installState === 'uninstalled' ? ' · Owned Backlog' : ''
        }${game.isHidden ? ' · Hidden' : ''}`,
        valueLabel:
          game.installState === 'installing'
            ? 'Installing…'
            : game.installState === 'uninstalled'
              ? `Install${game.installSizeGb ? ` · ${game.installSizeGb} GB` : ''}`
              : undefined,
        game,
        icon: (active) => (
          <GameRowIcon game={game} active={active} customIconUrl={customIcons[game.id]} />
        ),
        onActivate: () => {
          void launchGame(game);
        },
      }));
    }

    if (activeCategory === 'favorites') {
      if (favoriteGames.length === 0) {
        return [
          {
            id: 'favorites-empty-hint',
            title: 'No Favorite Games Yet',
            subtitle: 'Press Triangle / Y (or Tab / Right-Click) on any game in Library to pin it here',
            icon: () => <Star className="h-7 w-7 text-white/75" />,
            onActivate: () => {
              const libIdx = orderedCategories.findIndex((c) => c.id === 'library');
              if (libIdx >= 0) {
                xmbAudio.playTick('horizontal');
                setCategoryIndex(libIdx);
              }
            },
          },
        ];
      }
      return favoriteGames.map((game) => ({
        id: game.id,
        title: game.title,
        subtitle: `${game.platformLabel} · ${game.genre}`,
        game,
        icon: (active) => (
          <GameRowIcon game={game} active={active} customIconUrl={customIcons[game.id]} />
        ),
        onActivate: () => {
          void launchGame(game);
        },
      }));
    }

    if (activeCategory === 'emulators') {
      return osEmulatorGroups.map((group) => {
        const count = games.filter(
          (g) => g.platform === group.id && (settings.showHiddenGames || !g.isHidden)
        ).length;
        return {
          id: `emu-${group.id}`,
          title: group.name,
          subtitle: `${group.manufacturer} · ${count} ${count === 1 ? 'title' : 'titles'} · Direct Launch`,
          hasSubFolder: true,
          emulatorGroupId: group.id,
          icon: (active) => (
            <ConsolePlatformIcon
              platform={group.id}
              active={active}
              customIconUrl={customIcons[`emu-${group.id}`]}
              iconStyle={settings.controllerIconStyle}
              iconType={settings.emulatorIconType}
            />
          ),
          onActivate: () => {
            xmbAudio.playConfirm();
            setSubFolder({ category: 'emulators', id: group.id, label: group.name });
            setSubItemIndex(0);
          },
        };
      });
    }

    // System / Power column
    const powerItems: {
      id: PowerActionType;
      title: string;
      subtitle: string;
      icon: ReactNode;
    }[] = [
      {
        id: 'sleep',
        title: 'Sleep',
        subtitle: `Put ${getOsLabels().osName} into low-power suspend state`,
        icon: <Moon className="h-8 w-8 text-white/90" />,
      },
      {
        id: 'restart',
        title: 'Restart System',
        subtitle: `Reboot ${getOsLabels().osName} cleanly`,
        icon: <RotateCw className="h-8 w-8 text-white/90" />,
      },
      {
        id: 'shutdown',
        title: 'Turn Off System',
        subtitle: `Shut down ${getOsLabels().osName} completely`,
        icon: <Power className="h-8 w-8 text-white/90" />,
      },
      {
        id: 'exit',
        title: getOsLabels().exitDesktopLabel,
        subtitle: 'Close pcXMB console shell',
        icon: <LogOut className="h-8 w-8 text-white/90" />,
      },
    ];

    return powerItems.map((item) => ({
      id: `power-${item.id}`,
      title: item.title,
      subtitle: item.subtitle,
      icon: () => item.icon,
      onActivate: () => {
        xmbAudio.playDrawer(true);
        setOverlay({ type: 'powerConfirm', action: item.id, focusedButton: 'cancel' });
      },
    }));
  }, [
    activeAudioOutput?.name,
    activeCategory,
    activeTheme.iconTint,
    activeTheme.name,
    allThemes,
    bluetoothDevices,
    cacheStats.cachedGamesCount,
    cacheStats.estimatedSizeKb,
    connectedWifiSsid,
    customIcons,
    defaultBrowserObj,
    discordState.connectedChannelId,
    favoriteGames,
    fullscreenAutomationGranted,
    games,
    handleScanLibraries,
    handleScanWifi,
    handleToggleBootToConsole,
    launchGame,
    launchMediaApp,
    launchWebBrowser,
    localMusic,
    localVideos,
    musicApps,
    nowPlayingTrack?.id,
    openLocalMedia,
    plugins,
    scanning,
    settings,
    showToast,
    storeApps,
    subFolder,
    availableUpdate,
    updateStatus,
    videoApps,
    visibleLibraryGames,
  ]);

  const rawVerticalIndex = subFolder ? subItemIndex : itemIndices[activeCategory];
  const currentVerticalIndex =
    activeRows.length === 0 ? 0 : Math.min(Math.max(0, rawVerticalIndex), activeRows.length - 1);

  const focusedRow = activeRows[currentVerticalIndex] ?? null;
  const focusedGame = focusedRow?.game ?? null;

  // 800ms Dynamic Hover Preview dwell timer
  useEffect(() => {
    if (!focusedGame || overlay.type !== 'none' || reorderMode) {
      if (overlay.type === 'none') setPreviewGame(null);
      return;
    }

    const dwellTimer = window.setTimeout(() => {
      setPreviewGame(focusedGame);
    }, 800);

    return () => window.clearTimeout(dwellTimer);
  }, [focusedGame, overlay.type, reorderMode]);

  // Custom Icon & Setup Guide & Item Options handlers
  const handleSaveCustomIcon = useCallback(
    (targetId: string, dataUrl: string) => {
      xmbAudio.playConfirm();
      setCustomIcons((prev) => ({ ...prev, [targetId]: dataUrl }));
      setOverlay({ type: 'none' });
      showToast('Custom icon applied', 'Saved to your pcXMB icon library.', 'success');
    },
    [showToast]
  );

  const handleResetCustomIcon = useCallback(
    (targetId: string) => {
      xmbAudio.playCancel();
      setCustomIcons((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
      setOverlay({ type: 'none' });
      showToast('Default icon restored');
    },
    [showToast]
  );

  const handleCompleteSetupGuide = useCallback(
    (result: SetupGuideResult) => {
      xmbAudio.playConfirm();
      setSettings((s) => ({
        ...s,
        setupCompleted: true,
        defaultBrowser: result.defaultBrowser,
        glyphMode: result.glyphMode,
        fullscreenBorderless: result.fullscreenBorderless,
        startWithWindows: result.startWithWindows,
        activeThemeId: result.activeThemeId,
      }));
      void desktopBridge.setFullscreenBorderless(result.fullscreenBorderless);
      void desktopBridge.setStartWithWindows(result.startWithWindows);

      // Apply chosen OS-tailored Video, Music, and Store/Social services (respecting empty selections!)
      const osVideoCatalog = getVideoAppsForOs();
      const osMusicCatalog = getMusicAppsForOs();
      const osStoreCatalog = getStoreAppsForOs();

      const nextVideo = [
        ...osVideoCatalog.filter((a) => result.selectedVideoAppIds.includes(a.id)),
        ...result.extraCatalogApps.filter((a) => a.category === 'video'),
      ];
      const nextMusic = [
        ...osMusicCatalog.filter((a) => result.selectedMusicAppIds.includes(a.id)),
        ...result.extraCatalogApps.filter((a) => a.category === 'music'),
      ];
      const nextStore = osStoreCatalog.filter((a) =>
        result.selectedStoreAppIds.includes(a.id)
      );

      setVideoApps(nextVideo);
      setMusicApps(nextMusic);
      setStoreApps(nextStore);

      if (result.storeInstallCommands.length > 0) {
        void desktopBridge.installStoreApps(result.storeInstallCommands);
      }

      setOverlay({ type: 'none' });
      showToast(
        'pcXMB setup complete',
        result.storeInstallCommands.length > 0
          ? `Configured ${nextVideo.length + nextMusic.length + nextStore.length} apps & queued ${result.storeInstallCommands.length} ${getOsLabels().storeInstallHint} installs.`
          : `Configured ${nextVideo.length + nextMusic.length + nextStore.length} apps for your console layout.`,
        'success'
      );
    },
    [showToast]
  );

  const handleSkipSetupGuide = useCallback(() => {
    xmbAudio.playCancel();
    setSettings((s) => ({ ...s, setupCompleted: true }));
    setOverlay({ type: 'none' });
    showToast('Setup skipped', 'Re-open Initial Setup Guide anytime under Settings.');
  }, [showToast]);

  const openIconEditorForRow = useCallback(
    (row: XmbRow | null): boolean => {
      if (!row) return false;
      if (row.game) {
        xmbAudio.playDrawer(true);
        setOverlay({
          type: 'iconEditor',
          targetId: row.game.id,
          targetTitle: row.game.title,
          defaultPreviewType: 'game',
        });
        return true;
      }
      if (row.mediaApp) {
        xmbAudio.playDrawer(true);
        setOverlay({
          type: 'iconEditor',
          targetId: row.mediaApp.id,
          targetTitle: row.mediaApp.name,
          defaultPreviewType: 'app',
          iconKey: row.mediaApp.iconKey,
          accentColor: row.mediaApp.accentColor,
        });
        return true;
      }
      if (row.emulatorGroupId) {
        xmbAudio.playDrawer(true);
        setOverlay({
          type: 'iconEditor',
          targetId: `emu-${row.emulatorGroupId}`,
          targetTitle: row.title,
          defaultPreviewType: 'emulator',
          platform: row.emulatorGroupId,
        });
        return true;
      }
      return false;
    },
    []
  );

  const openOptionsForRow = useCallback((row: XmbRow | null): boolean => {
    if (!row) return false;
    if (row.game) {
      xmbAudio.playDrawer(true);
      setOverlay({ type: 'options', gameId: row.game.id, selectedIndex: 0 });
      return true;
    }
    if (row.mediaApp) {
      xmbAudio.playDrawer(true);
      setOverlay({
        type: 'itemOptions',
        targetId: row.mediaApp.id,
        targetTitle: row.mediaApp.name,
        subtitle: row.mediaApp.subtitle,
        targetKind: 'app',
        appCategory: row.mediaApp.category,
        iconKey: row.mediaApp.iconKey,
        accentColor: row.mediaApp.accentColor,
        removable: Boolean(row.mediaApp.isCustomAdded),
        selectedIndex: 0,
      });
      return true;
    }
    if (row.emulatorGroupId) {
      xmbAudio.playDrawer(true);
      setOverlay({
        type: 'itemOptions',
        targetId: `emu-${row.emulatorGroupId}`,
        targetTitle: row.title,
        subtitle: row.subtitle ?? 'Emulator Console',
        targetKind: 'emulator',
        platform: row.emulatorGroupId,
        removable: false,
        selectedIndex: 0,
      });
      return true;
    }
    return false;
  }, []);

  // Options Drawer Action Executor (Games)
  const executeOptionAction = useCallback(
    async (action: OptionsActionId, gameId: string) => {
      const game = games.find((g) => g.id === gameId);
      if (!game) return;

      switch (action) {
        case 'launch':
          setOverlay({ type: 'none' });
          await launchGame(game);
          break;

        case 'favorite': {
          xmbAudio.playConfirm();
          const nextFav = !game.isFavorite;
          setGames((prev) =>
            prev.map((g) => (g.id === game.id ? { ...g, isFavorite: nextFav } : g))
          );
          showToast(
            nextFav ? `Added ${game.title} to Favorites` : `Removed ${game.title} from Favorites`,
            undefined,
            'success'
          );
          break;
        }

        case 'changeIcon':
          xmbAudio.playConfirm();
          setOverlay({
            type: 'iconEditor',
            targetId: game.id,
            targetTitle: game.title,
            defaultPreviewType: 'game',
          });
          break;

        case 'rescrape': {
          if (scraping) return;
          setScraping(true);
          xmbAudio.playConfirm();
          try {
            const res = await desktopBridge.scrapeMetadata(game, settings.steamGridDbApiKey);
            setGames((prev) =>
              prev.map((g) =>
                g.id === game.id
                  ? {
                      ...g,
                      metadataSource: res.source,
                      heroArt: res.heroArt ?? g.heroArt,
                    }
                  : g
              )
            );
            showToast('Metadata updated', res.message, 'success');
          } catch {
            xmbAudio.playError();
            showToast('Metadata scrape failed', 'Fallback artwork remains active.', 'warning');
          } finally {
            setScraping(false);
          }
          break;
        }

        case 'editPath':
          xmbAudio.playConfirm();
          setOverlay({ type: 'editPath', gameId: game.id });
          break;

        case 'openFolder': {
          xmbAudio.playConfirm();
          const res = await desktopBridge.openInstallFolder(game);
          setOverlay({ type: 'none' });
          showToast(
            res.mode === 'tauri' ? 'Opened Install Folder' : 'Install Folder (Explorer)',
            res.path,
            'info'
          );
          break;
        }

        case 'hide': {
          xmbAudio.playCancel();
          const nextHidden = !game.isHidden;
          setGames((prev) =>
            prev.map((g) => (g.id === game.id ? { ...g, isHidden: nextHidden } : g))
          );
          setOverlay({ type: 'none' });
          showToast(
            nextHidden ? `Hidden ${game.title}` : `Restored ${game.title} to Library`,
            nextHidden ? 'Re-enable anytime via Settings → Library & SteamGridDB.' : undefined,
            'info'
          );
          break;
        }
      }
    },
    [games, launchGame, scraping, settings.steamGridDbApiKey, showToast]
  );

  // Options Drawer Action Executor (Media Apps & Emulator Consoles)
  const executeItemOptionAction = useCallback(
    (action: ItemOptionsActionId) => {
      if (overlay.type !== 'itemOptions') return;
      switch (action) {
        case 'open': {
          setOverlay({ type: 'none' });
          if (overlay.targetKind === 'emulator' && overlay.platform) {
            const group = osEmulatorGroups.find((g) => g.id === overlay.platform);
            if (group) {
              xmbAudio.playConfirm();
              setSubFolder({ category: 'emulators', id: group.id, label: group.name });
              setSubItemIndex(0);
            }
            return;
          }
          const app =
            videoApps.find((a) => a.id === overlay.targetId) ||
            musicApps.find((a) => a.id === overlay.targetId) ||
            storeApps.find((a) => a.id === overlay.targetId);
          if (app) {
            if (app.launchMethod === 'discord') {
              xmbAudio.playDrawer(true);
              setOverlay({ type: 'discordHub' });
            } else {
              void launchMediaApp(app);
            }
          }
          break;
        }

        case 'changeIcon':
          xmbAudio.playConfirm();
          setOverlay({
            type: 'iconEditor',
            targetId: overlay.targetId,
            targetTitle: overlay.targetTitle,
            defaultPreviewType: overlay.targetKind === 'emulator' ? 'emulator' : 'app',
            iconKey: overlay.iconKey,
            accentColor: overlay.accentColor,
            platform: overlay.platform,
          });
          break;

        case 'resetIcon':
          handleResetCustomIcon(overlay.targetId);
          break;

        case 'remove': {
          xmbAudio.playCancel();
          if (overlay.appCategory === 'video') {
            setVideoApps((prev) => prev.filter((a) => a.id !== overlay.targetId));
          } else if (overlay.appCategory === 'music') {
            setMusicApps((prev) => prev.filter((a) => a.id !== overlay.targetId));
          }
          setOverlay({ type: 'none' });
          showToast(`Removed ${overlay.targetTitle}`);
          break;
        }
      }
    },
    [
      handleResetCustomIcon,
      launchMediaApp,
      musicApps,
      osEmulatorGroups,
      overlay,
      showToast,
      storeApps,
      videoApps,
    ]
  );

  // Power Action Executor
  const handleConfirmPower = useCallback(
    async (action: PowerActionType) => {
      xmbAudio.playConfirm();
      setOverlay({ type: 'none' });
      const msg = await desktopBridge.executePowerAction(action);
      showToast(msg, undefined, 'info');
    },
    [showToast]
  );

  // Performance Overlay controls (Quick Menu)
  const handleTogglePerformanceOverlay = useCallback(() => {
    setSettings((s) => {
      const next = !s.performanceOverlayEnabled;
      if (next) {
        xmbAudio.playConfirm();
        showToast('Performance Overlay enabled', `Mode: ${s.performanceOverlayMode.toUpperCase()}`);
      } else {
        xmbAudio.playCancel();
        showToast('Performance Overlay disabled');
      }
      return { ...s, performanceOverlayEnabled: next };
    });
  }, [showToast]);

  const handleSetPerformanceMode = useCallback(
    (mode: PerformanceOverlayMode) => {
      xmbAudio.playTick('horizontal');
      setSettings((s) => ({
        ...s,
        performanceOverlayEnabled: true,
        performanceOverlayMode: mode,
      }));
      const labels: Record<PerformanceOverlayMode, string> = {
        fps: 'FPS Counter',
        compact: 'Compact Performance Bar',
        detailed: 'Detailed Performance HUD',
      };
      showToast(`Performance Overlay: ${labels[mode]}`);
    },
    [showToast]
  );

  const handleCyclePerformanceMode = useCallback(
    (direction: -1 | 1 = 1) => {
      const modes: PerformanceOverlayMode[] = ['fps', 'compact', 'detailed'];
      const currentIdx = modes.indexOf(settings.performanceOverlayMode);
      const nextMode = modes[(currentIdx + direction + modes.length) % modes.length];
      handleSetPerformanceMode(nextMode);
    },
    [handleSetPerformanceMode, settings.performanceOverlayMode]
  );

  // Console Quick Menu Action Executor
  const executeQuickMenuAction = useCallback(
    (action: QuickMenuActionId) => {
      switch (action) {
        case 'exitGame':
          if (overlay.type === 'suspendedTarget') {
            const elapsed = Math.floor((Date.now() - overlay.startedAt) / 1000);
            setQuickMenuOpen(false);
            handleResumeFromTarget(overlay.target, elapsed);
          }
          break;
        case 'perfToggle':
          handleTogglePerformanceOverlay();
          break;
        case 'perfMode':
          handleCyclePerformanceMode(1);
          break;
        case 'musicToggle':
          handleToggleMusicPlay();
          break;
        case 'musicNext':
          handleNextMusicTrack();
          break;
        case 'musicPrev':
          handlePrevMusicTrack();
          break;
        case 'volume': {
          const nextVol = settings.systemVolume >= 100 ? 0 : settings.systemVolume + 25;
          xmbAudio.playConfirm();
          setSettings((s) => ({ ...s, systemVolume: nextVol }));
          void desktopBridge.setWindowsVolume(nextVol);
          showToast(`Windows Master Volume: ${nextVol}%`);
          break;
        }
        case 'audioOutput':
          handleCycleAudioOutput(1);
          break;
        case 'displayMode':
          handleCycleDisplayMode(1);
          break;
        case 'discordHub':
          xmbAudio.playDrawer(true);
          setQuickMenuOpen(false);
          setOverlay({ type: 'discordHub' });
          break;
        case 'discordMic':
          handleToggleDiscordMic();
          break;
        case 'discordDeafen':
          handleToggleDiscordDeafen();
          break;
        case 'discordApp':
          handleLaunchDiscordApp();
          break;
        case 'sleep':
          xmbAudio.playDrawer(true);
          setQuickMenuOpen(false);
          setOverlay({ type: 'powerConfirm', action: 'sleep', focusedButton: 'cancel' });
          break;
        case 'restart':
          xmbAudio.playDrawer(true);
          setQuickMenuOpen(false);
          setOverlay({ type: 'powerConfirm', action: 'restart', focusedButton: 'cancel' });
          break;
        case 'shutdown':
          xmbAudio.playDrawer(true);
          setQuickMenuOpen(false);
          setOverlay({ type: 'powerConfirm', action: 'shutdown', focusedButton: 'cancel' });
          break;
        case 'exitPcxmb':
          xmbAudio.playDrawer(true);
          setQuickMenuOpen(false);
          setOverlay({ type: 'powerConfirm', action: 'exit', focusedButton: 'cancel' });
          break;
      }
    },
    [
      handleCycleAudioOutput,
      handleCycleDisplayMode,
      handleCyclePerformanceMode,
      handleLaunchDiscordApp,
      handleNextMusicTrack,
      handlePrevMusicTrack,
      handleResumeFromTarget,
      handleToggleDiscordDeafen,
      handleToggleDiscordMic,
      handleToggleMusicPlay,
      handleTogglePerformanceOverlay,
      overlay,
      settings.systemVolume,
      showToast,
    ]
  );

  // Unified Input Action Handler
  const handleInput = useCallback(
    (action: InputAction) => {
      // 0. Hold Middle / Guide Button (or M / Home / F1) → Console Quick Menu (works anywhere, even in-game!)
      if (action === 'guideHold') {
        if (quickMenuOpen) {
          xmbAudio.playDrawer(false);
          setQuickMenuOpen(false);
        } else {
          xmbAudio.playDrawer(true);
          setQuickMenuIndex(0);
          setQuickMenuOpen(true);
        }
        return;
      }

      // 0b. Active Console Quick Menu navigation
      if (quickMenuOpen) {
        const actions = getQuickMenuActionIds(overlay.type === 'suspendedTarget');
        const clampedIdx = Math.min(Math.max(0, quickMenuIndex), actions.length - 1);
        const focusedQuickAction = actions[clampedIdx];

        if (action === 'up') {
          if (clampedIdx > 0) {
            xmbAudio.playTick('vertical');
            setQuickMenuIndex(clampedIdx - 1);
          }
        } else if (action === 'down') {
          if (clampedIdx < actions.length - 1) {
            xmbAudio.playTick('vertical');
            setQuickMenuIndex(clampedIdx + 1);
          }
        } else if (action === 'left') {
          if (focusedQuickAction === 'volume') {
            handleAdjustVolume(-10);
          } else if (focusedQuickAction === 'audioOutput') {
            handleCycleAudioOutput(-1);
          } else if (focusedQuickAction === 'displayMode') {
            handleCycleDisplayMode(-1);
          } else if (focusedQuickAction === 'musicToggle') {
            handlePrevMusicTrack();
          } else if (focusedQuickAction === 'perfMode') {
            handleCyclePerformanceMode(-1);
          } else if (focusedQuickAction === 'perfToggle') {
            handleTogglePerformanceOverlay();
          }
        } else if (action === 'right') {
          if (focusedQuickAction === 'volume') {
            handleAdjustVolume(10);
          } else if (focusedQuickAction === 'audioOutput') {
            handleCycleAudioOutput(1);
          } else if (focusedQuickAction === 'displayMode') {
            handleCycleDisplayMode(1);
          } else if (focusedQuickAction === 'musicToggle') {
            handleNextMusicTrack();
          } else if (focusedQuickAction === 'perfMode') {
            handleCyclePerformanceMode(1);
          } else if (focusedQuickAction === 'perfToggle') {
            handleTogglePerformanceOverlay();
          }
        } else if (action === 'confirm') {
          if (focusedQuickAction) executeQuickMenuAction(focusedQuickAction);
        } else if (action === 'back') {
          xmbAudio.playDrawer(false);
          setQuickMenuOpen(false);
        }
        return;
      }

      // 1. Suspended target overlay
      if (overlay.type === 'suspendedTarget') {
        if (action === 'back' || action === 'confirm') {
          const elapsed = Math.floor((Date.now() - overlay.startedAt) / 1000);
          handleResumeFromTarget(overlay.target, elapsed);
        }
        return;
      }

      // 2. Power confirmation modal
      if (overlay.type === 'powerConfirm') {
        if (action === 'left' || action === 'right') {
          xmbAudio.playTick('horizontal');
          setOverlay({
            ...overlay,
            focusedButton: overlay.focusedButton === 'cancel' ? 'confirm' : 'cancel',
          });
        } else if (action === 'confirm') {
          if (overlay.focusedButton === 'confirm') {
            void handleConfirmPower(overlay.action);
          } else {
            xmbAudio.playCancel();
            setOverlay({ type: 'none' });
          }
        } else if (action === 'back') {
          xmbAudio.playCancel();
          setOverlay({ type: 'none' });
        }
        return;
      }

      // 3. Modals (Back / Esc closes)
      if (overlay.type === 'setupGuide') {
        if (action === 'back') {
          handleSkipSetupGuide();
        }
        return;
      }

      if (
        overlay.type === 'editPath' ||
        overlay.type === 'apiKey' ||
        overlay.type === 'themeImport' ||
        overlay.type === 'customFolders' ||
        overlay.type === 'wifiManager' ||
        overlay.type === 'bluetoothManager' ||
        overlay.type === 'browserSetup' ||
        overlay.type === 'browserUrl' ||
        overlay.type === 'discordHub' ||
        overlay.type === 'iconEditor' ||
        overlay.type === 'addMediaApp' ||
        overlay.type === 'themePackStudio' ||
        overlay.type === 'portableBackup' ||
        overlay.type === 'pluginsManager' ||
        overlay.type === 'audioDisplaySwitcher'
      ) {
        if (action === 'back') {
          xmbAudio.playCancel();
          setOverlay({ type: 'none' });
        }
        return;
      }

      // 4. Slide-out Options Drawer (Games)
      if (overlay.type === 'options') {
        const targetGame = games.find((g) => g.id === overlay.gameId);
        if (!targetGame) {
          setOverlay({ type: 'none' });
          return;
        }
        const optionsList = getOptionsList(targetGame);
        if (action === 'up') {
          if (overlay.selectedIndex > 0) {
            xmbAudio.playTick('vertical');
            setOverlay({ ...overlay, selectedIndex: overlay.selectedIndex - 1 });
          }
        } else if (action === 'down') {
          if (overlay.selectedIndex < optionsList.length - 1) {
            xmbAudio.playTick('vertical');
            setOverlay({ ...overlay, selectedIndex: overlay.selectedIndex + 1 });
          }
        } else if (action === 'confirm') {
          const chosen = optionsList[overlay.selectedIndex];
          if (chosen) {
            void executeOptionAction(chosen.id, targetGame.id);
          }
        } else if (action === 'back' || action === 'options' || action === 'left') {
          xmbAudio.playDrawer(false);
          setOverlay({ type: 'none' });
        }
        return;
      }

      // 4b. Slide-out Options Drawer (Apps & Emulator Consoles)
      if (overlay.type === 'itemOptions') {
        const list = getGenericOptionsList(
          Boolean(customIcons[overlay.targetId]),
          Boolean(overlay.removable)
        );
        if (action === 'up') {
          if (overlay.selectedIndex > 0) {
            xmbAudio.playTick('vertical');
            setOverlay({ ...overlay, selectedIndex: overlay.selectedIndex - 1 });
          }
        } else if (action === 'down') {
          if (overlay.selectedIndex < list.length - 1) {
            xmbAudio.playTick('vertical');
            setOverlay({ ...overlay, selectedIndex: overlay.selectedIndex + 1 });
          }
        } else if (action === 'confirm') {
          const chosen = list[overlay.selectedIndex];
          if (chosen) executeItemOptionAction(chosen.id);
        } else if (action === 'back' || action === 'options' || action === 'left') {
          xmbAudio.playDrawer(false);
          setOverlay({ type: 'none' });
        }
        return;
      }

      // 5. Live XMB Category Bar Reorder Mode
      if (reorderMode) {
        if (action === 'left') {
          shiftCategoryOrder(categoryIndex, -1);
        } else if (action === 'right') {
          shiftCategoryOrder(categoryIndex, 1);
        } else if (action === 'confirm' || action === 'back' || action === 'reorder') {
          xmbAudio.playConfirm();
          setReorderMode(false);
          showToast('XMB bar layout saved');
        }
        return;
      }

      if (action === 'reorder' && !subFolder) {
        xmbAudio.playDrawer(true);
        setReorderMode(true);
        setPreviewGame(null);
        showToast(
          `Moving ${orderedCategories[categoryIndex]?.label}`,
          'Use Left / Right to reposition, Confirm or Back to lock in.'
        );
        return;
      }

      // 6. Primary XMB Navigation
      // Left/Right strictly navigate categories (Enter / Confirm opens sub-menus)
      if (action === 'left') {
        if (subFolder) {
          xmbAudio.playCancel();
          setSubFolder(null);
          return;
        }
        if (categoryIndex > 0) {
          xmbAudio.playTick('horizontal');
          setCategoryIndex((c) => c - 1);
          setPreviewGame(null);
        }
        return;
      }

      if (action === 'right') {
        if (subFolder) return;
        if (categoryIndex < orderedCategories.length - 1) {
          xmbAudio.playTick('horizontal');
          setCategoryIndex((c) => c + 1);
          setPreviewGame(null);
        }
        return;
      }

      if (action === 'up') {
        if (activeRows.length === 0) return;
        if (currentVerticalIndex > 0) {
          xmbAudio.playTick('vertical');
          if (subFolder) {
            setSubItemIndex((i) => Math.max(0, i - 1));
          } else {
            setItemIndices((prev) => ({
              ...prev,
              [activeCategory]: Math.max(0, currentVerticalIndex - 1),
            }));
          }
        }
        return;
      }

      if (action === 'down') {
        if (activeRows.length === 0) return;
        if (currentVerticalIndex < activeRows.length - 1) {
          xmbAudio.playTick('vertical');
          if (subFolder) {
            setSubItemIndex((i) => Math.min(activeRows.length - 1, i + 1));
          } else {
            setItemIndices((prev) => ({
              ...prev,
              [activeCategory]: Math.min(activeRows.length - 1, currentVerticalIndex + 1),
            }));
          }
        }
        return;
      }

      if (action === 'confirm') {
        if (focusedRow) {
          focusedRow.onActivate();
        } else {
          xmbAudio.playError();
        }
        return;
      }

      if (action === 'back') {
        if (subFolder) {
          xmbAudio.playCancel();
          setSubFolder(null);
        }
        return;
      }

      // Hold Triangle / Y (or press I): PSP/PS3-style direct Icon Customizer
      if (action === 'optionsHold') {
        if (openIconEditorForRow(focusedRow)) return;
        const activeCat = orderedCategories[categoryIndex];
        if (activeCat) {
          xmbAudio.playDrawer(true);
          setOverlay({
            type: 'iconEditor',
            targetId: `cat-${activeCat.id}`,
            targetTitle: `${activeCat.label} Category Icon`,
            defaultPreviewType: 'category',
            category: activeCat.id,
          });
        }
        return;
      }

      // Tap Triangle / Y (or press Tab / O): XMB Options Drawer
      if (action === 'options') {
        if (!openOptionsForRow(focusedRow)) {
          xmbAudio.playError();
        }
      }
    },
    [
      activeCategory,
      activeRows.length,
      categoryIndex,
      currentVerticalIndex,
      customIcons,
      executeItemOptionAction,
      executeOptionAction,
      executeQuickMenuAction,
      focusedRow,
      games,
      handleAdjustVolume,
      handleConfirmPower,
      handleCycleAudioOutput,
      handleCycleDisplayMode,
      handleCyclePerformanceMode,
      handleNextMusicTrack,
      handlePrevMusicTrack,
      handleResumeFromTarget,
      handleSkipSetupGuide,
      handleTogglePerformanceOverlay,
      openIconEditorForRow,
      openOptionsForRow,
      orderedCategories,
      overlay,
      quickMenuIndex,
      quickMenuOpen,
      reorderMode,
      shiftCategoryOrder,
      showToast,
      subFolder,
    ]
  );

  const gamepadState = useGamepadInput(handleInput, false);
  const perfMetrics = useSystemPerformance(
    settings.performanceOverlayEnabled || quickMenuOpen,
    overlay.type === 'suspendedTarget'
  );

  const resolvedGlyph: ResolvedGlyphFamily = useMemo(() => {
    if (settings.glyphMode === 'playstation') return 'playstation';
    if (settings.glyphMode === 'xbox') return 'xbox';
    if (settings.glyphMode === '8bit') return '8bit';
    return gamepadState.detectedFamily;
  }, [settings.glyphMode, gamepadState.detectedFamily]);

  const wheelLockRef = useRef(0);
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (overlay.type !== 'none' || quickMenuOpen) return;
      const now = performance.now();
      if (now - wheelLockRef.current < 90) return;
      wheelLockRef.current = now;
      if (e.shiftKey) {
        handleInput(e.deltaY > 0 ? 'right' : 'left');
      } else if (Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        handleInput(e.deltaY > 0 ? 'down' : 'up');
      } else {
        handleInput(e.deltaX > 0 ? 'right' : 'left');
      }
    },
    [handleInput, overlay.type, quickMenuOpen]
  );

  const prompts: PromptHint[] = useMemo(() => {
    if (reorderMode) {
      return [
        {
          button: 'confirm',
          label: 'Done Moving',
          keyHint: 'Enter',
          onClick: () => handleInput('confirm'),
        },
        {
          button: 'back',
          label: 'Exit Reorder',
          keyHint: 'Esc',
          onClick: () => handleInput('back'),
        },
      ];
    }

    if (overlay.type === 'options' || overlay.type === 'itemOptions') {
      return [
        {
          button: 'confirm',
          label: 'Select',
          keyHint: 'Enter',
          onClick: () => handleInput('confirm'),
        },
        {
          button: 'back',
          label: 'Back',
          keyHint: 'Esc',
          onClick: () => handleInput('back'),
        },
      ];
    }

    const list: PromptHint[] = [];
    const isCustomizableRow = Boolean(
      focusedGame || focusedRow?.mediaApp || focusedRow?.emulatorGroupId
    );
    if (focusedRow) {
      list.push({
        button: 'confirm',
        label:
          focusedRow.game?.installState === 'uninstalled'
            ? 'Install'
            : focusedRow.hasSubFolder
              ? 'Open'
              : 'Launch',
        keyHint: 'Enter',
        onClick: () => handleInput('confirm'),
      });
    }
    if (isCustomizableRow) {
      list.push({
        button: 'options',
        label: 'Options / Hold: Icon',
        keyHint: 'Tab / I',
        onClick: () => handleInput('options'),
      });
    }

    if (!subFolder) {
      list.push({
        button: 'alt',
        label: 'Reorder Bar',
        keyHint: 'R',
        onClick: () => handleInput('reorder'),
      });
    } else {
      list.push({
        button: 'back',
        label: 'Back',
        keyHint: 'Esc',
        onClick: () => handleInput('back'),
      });
    }

    list.push({
      button: 'guide',
      label: 'Quick Menu',
      keyHint: 'Hold / M',
      onClick: () => handleInput('guideHold'),
    });

    return list;
  }, [focusedGame, focusedRow, handleInput, overlay.type, reorderMode, subFolder]);

  const optionsGame =
    overlay.type === 'options' ? games.find((g) => g.id === overlay.gameId) ?? null : null;

  const genericDrawerItem =
    overlay.type === 'itemOptions'
      ? {
          id: overlay.targetId,
          title: overlay.targetTitle,
          subtitle: overlay.subtitle,
          hasCustomIcon: Boolean(customIcons[overlay.targetId]),
          removable: Boolean(overlay.removable),
        }
      : null;

  const HORIZONTAL_STEP_PX = 140;
  const VERTICAL_STEP_PX = 76;
  const isWavePaused = overlay.type === 'suspendedTarget' && settings.autoSuspendOnLaunch;

  const connectedBtController = bluetoothDevices.find(
    (d) => d.kind === 'controller' && d.connected && d.batteryPercent !== undefined
  );
  const controllerBatteryPercent =
    connectedBtController?.batteryPercent ?? (gamepadState.connected ? 86 : null);

  return (
    <main onWheel={handleWheel} className="relative h-screen w-screen overflow-hidden select-none">
      {/* Layer 0: WebGL2 PlayStation 3 Silk-Ribbon & Sparkle Canvas */}
      <XmbWaveCanvas theme={activeTheme} isPaused={isWavePaused} />

      {/* Layer 1: 800ms Dynamic Hover Hero Artwork Backdrop & Right Showcase */}
      <HeroBackdrop
        game={previewGame}
        visible={Boolean(previewGame && overlay.type === 'none' && !reorderMode)}
        showAchievements={achievementsPluginEnabled}
      />

      {/* Layer 2: Top-Right System Status Bar */}
      <TopStatusBar
        gamepad={gamepadState}
        resolvedGlyph={resolvedGlyph}
        controllerIconStyle={settings.controllerIconStyle}
        audioMuted={settings.audioMuted}
        connectedWifiSsid={connectedWifiSsid}
        bluetoothEnabled={settings.bluetoothEnabled}
        controllerBatteryPercent={controllerBatteryPercent}
        activeAudioOutput={activeAudioOutput}
      />

      {/* Layer 3: XrossMediaBar Crosshair Stage */}
      <section aria-label="XrossMediaBar Navigation" className="relative z-10 h-full w-full">
        <div className="absolute top-[31%] left-[18%] sm:left-[22%] lg:left-[24%]">
          {/* HORIZONTAL CATEGORY BAR */}
          <div
            className="relative"
            style={{
              opacity: subFolder ? 0.35 : 1,
              transform: subFolder ? 'translate3d(-72px, 0, 0)' : 'translate3d(0, 0, 0)',
              transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease',
            }}
          >
            {reorderMode && (
              <div className="pointer-events-auto absolute -top-2 left-0 z-20 flex -translate-x-1/2 items-center gap-24">
                <button
                  type="button"
                  disabled={categoryIndex === 0}
                  onClick={() => shiftCategoryOrder(categoryIndex, -1)}
                  aria-label="Move category left"
                  className="rounded-full border border-white/30 bg-black/50 p-1.5 text-white transition-opacity hover:bg-white/20 disabled:opacity-25"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={categoryIndex === orderedCategories.length - 1}
                  onClick={() => shiftCategoryOrder(categoryIndex, 1)}
                  aria-label="Move category right"
                  className="rounded-full border border-white/30 bg-black/50 p-1.5 text-white transition-opacity hover:bg-white/20 disabled:opacity-25"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <div
              className="flex items-center"
              style={{
                transform: `translate3d(${-categoryIndex * HORIZONTAL_STEP_PX}px, 0, 0)`,
                transition: 'transform 190ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {orderedCategories.map((cat, idx) => {
                const isActive = idx === categoryIndex;
                const dist = Math.abs(idx - categoryIndex);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      xmbAudio.playDrawer(true);
                      setOverlay({
                        type: 'iconEditor',
                        targetId: `cat-${cat.id}`,
                        targetTitle: `${cat.label} Category Icon`,
                        defaultPreviewType: 'category',
                        category: cat.id,
                      });
                    }}
                    onClick={() => {
                      if (reorderMode) {
                        if (idx === categoryIndex) {
                          xmbAudio.playConfirm();
                          setReorderMode(false);
                          showToast('XMB bar layout saved');
                        } else {
                          shiftCategoryOrder(categoryIndex, idx > categoryIndex ? 1 : -1);
                        }
                        return;
                      }
                      if (subFolder) setSubFolder(null);
                      if (idx !== categoryIndex) {
                        xmbAudio.playTick('horizontal');
                        setCategoryIndex(idx);
                        setPreviewGame(null);
                      } else if (cat.id === 'browser') {
                        // Clicking the already-active Browser icon launches or triggers first-launch setup
                        void launchWebBrowser();
                      }
                    }}
                    style={{
                      width: `${HORIZONTAL_STEP_PX}px`,
                      opacity: isActive ? 1 : Math.max(0.24, 0.72 - dist * 0.14),
                    }}
                    title={`${cat.label} (Right-click to customize icon)`}
                    className="group flex shrink-0 -translate-x-1/2 flex-col items-center focus-visible:outline-none"
                  >
                    <div
                      className={`transition-transform duration-150 ${
                        isActive
                          ? reorderMode
                            ? 'scale-125 xmb-focus-glow'
                            : 'scale-115 xmb-focus-glow'
                          : 'scale-90 group-hover:scale-100'
                      }`}
                    >
                      <XmbCategoryIcon
                        category={cat.id}
                        active={isActive}
                        tint={activeTheme.iconTint}
                        controllerIconStyle={settings.controllerIconStyle}
                        controllerFamily={resolvedGlyph}
                        customIconUrl={
                          activeTheme.categoryIconOverrides?.[cat.id] ||
                          customIcons[`cat-${cat.id}`]
                        }
                      />
                    </div>
                    <span
                      className={`font-display mt-2.5 text-sm font-medium tracking-wide whitespace-nowrap transition-opacity duration-150 xmb-text-shadow ${
                        isActive
                          ? 'text-white opacity-100'
                          : 'text-white/60 opacity-0 group-hover:opacity-75'
                      }`}
                    >
                      {cat.label}
                    </span>
                    {isActive && reorderMode && (
                      <span className="mt-1 text-[11px] font-medium text-sky-200 xmb-text-shadow">
                        Moving · Slot {idx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sub-folder Parent Breadcrumb Indicator */}
          {subFolder && (
            <button
              type="button"
              onClick={() => {
                xmbAudio.playCancel();
                setSubFolder(null);
              }}
              className="absolute -top-3 -left-36 flex items-center gap-2 text-xs font-medium text-white/75 transition-colors hover:text-white xmb-text-shadow"
            >
              <span>{orderedCategories[categoryIndex]?.label}</span>
              <ChevronRight className="h-3.5 w-3.5 opacity-70" />
              <span className="text-white">{subFolder.label}</span>
            </button>
          )}

          {/* VERTICAL ITEM LIST */}
          <div
            className="relative mt-12 transition-opacity duration-200"
            style={{ opacity: reorderMode ? 0.2 : 1, pointerEvents: reorderMode ? 'none' : 'auto' }}
          >
            {activeRows.length === 0 ? (
              <div className="-ml-10 w-80 py-6 text-left">
                <p className="font-display text-lg font-medium text-white/90 xmb-text-shadow">
                  {activeCategory === 'favorites'
                    ? 'No Favorite Games Yet'
                    : 'No Titles Available'}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200/75 xmb-text-shadow">
                  {activeCategory === 'favorites'
                    ? 'Press Options on any game in Library or Emulators to pin it here.'
                    : 'Run a library scan or restore hidden games in Settings.'}
                </p>
              </div>
            ) : (
              <div className="relative h-0 w-0">
                {activeRows.map((row, idx) => {
                  const delta = idx - currentVerticalIndex;
                  const isActive = delta === 0;

                  let translateY = delta * VERTICAL_STEP_PX;
                  if (delta < 0) {
                    translateY = delta * VERTICAL_STEP_PX - 134;
                  }

                  const absDelta = Math.abs(delta);
                  const opacity = isActive
                    ? 1
                    : absDelta === 1
                      ? 0.62
                      : absDelta === 2
                        ? 0.34
                        : absDelta === 3
                          ? 0.16
                          : 0;

                  if (absDelta > 4) return null;

                  const isCustomizable = Boolean(
                    row.game || row.mediaApp || row.emulatorGroupId
                  );

                  const focusRowAtIdx = () => {
                    if (subFolder) {
                      setSubItemIndex(idx);
                    } else {
                      setItemIndices((prev) => ({
                        ...prev,
                        [activeCategory]: idx,
                      }));
                    }
                  };

                  return (
                    <div
                      key={row.id}
                      role="button"
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => {
                        if (isActive) {
                          row.onActivate();
                        } else {
                          xmbAudio.playTick('vertical');
                          focusRowAtIdx();
                        }
                      }}
                      onDoubleClick={() => {
                        if (!isActive) focusRowAtIdx();
                        row.onActivate();
                      }}
                      onContextMenu={(e) => {
                        if (!isCustomizable) return;
                        e.preventDefault();
                        if (!isActive) focusRowAtIdx();
                        openOptionsForRow(row);
                      }}
                      style={{
                        transform: `translate3d(-38px, ${translateY}px, 0)`,
                        opacity,
                        pointerEvents: opacity < 0.12 ? 'none' : 'auto',
                        transition:
                          'transform 170ms cubic-bezier(0.16, 1, 0.3, 1), opacity 170ms ease',
                      }}
                      className="group absolute top-0 left-0 flex w-[468px] max-w-[78vw] cursor-pointer items-center gap-5 rounded-md py-2 pr-3 pl-2 text-left transition-colors hover:bg-white/[0.04] focus-visible:outline-none"
                    >
                      <div
                        className={`flex shrink-0 items-center justify-center transition-transform duration-150 ${
                          isActive ? 'scale-105 xmb-focus-glow' : 'scale-95'
                        }`}
                      >
                        {row.icon(isActive)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`truncate transition-all duration-150 xmb-text-shadow ${
                              isActive
                                ? 'font-display text-xl font-semibold text-white'
                                : 'text-[15px] font-medium text-white/85 group-hover:text-white'
                            }`}
                          >
                            {row.title}
                          </span>
                          {row.game?.isFavorite && (
                            <Star
                              className="h-3.5 w-3.5 shrink-0 fill-amber-300/90 text-amber-300/90"
                              aria-label="Favorite"
                            />
                          )}
                          {row.hasSubFolder && isActive && (
                            <ChevronRight className="h-4 w-4 shrink-0 text-white/70" />
                          )}
                        </div>

                        {row.subtitle && (
                          <div
                            className={`mt-0.5 truncate text-xs transition-opacity duration-150 xmb-text-shadow ${
                              isActive ? 'text-slate-200/85' : 'text-slate-300/55'
                            }`}
                          >
                            {row.subtitle}
                          </div>
                        )}
                      </div>

                      {row.valueLabel && (
                        <span
                          className={`font-mono-tabular shrink-0 text-xs xmb-text-shadow ${
                            isActive ? 'font-medium text-white' : 'text-slate-300/60'
                          }`}
                        >
                          {row.valueLabel}
                        </span>
                      )}

                      {isCustomizable && (
                        <button
                          type="button"
                          aria-label={`Options for ${row.title}`}
                          title="Options & Custom Icon (Right-click or Tab)"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isActive) focusRowAtIdx();
                            openOptionsForRow(row);
                          }}
                          className={`shrink-0 rounded-md p-1.5 text-slate-300 transition-opacity hover:bg-white/15 hover:text-white ${
                            isActive ? 'opacity-75 hover:opacity-100' : 'opacity-0 group-hover:opacity-75'
                          }`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      )}

                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-6 bottom-0 left-2 h-px bg-gradient-to-r from-white/75 via-white/30 to-transparent xmb-active-pulse"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Layer 4: Slide-Out Right-Hand XMB Options Panel (Games, Apps & Consoles) */}
      <OptionsDrawer
        open={overlay.type === 'options' || overlay.type === 'itemOptions'}
        game={optionsGame}
        genericItem={genericDrawerItem}
        selectedIndex={
          overlay.type === 'options' || overlay.type === 'itemOptions' ? overlay.selectedIndex : 0
        }
        scraping={scraping}
        glyphFamily={resolvedGlyph}
        theme={activeTheme}
        onSelectIndex={(idx) => {
          if (
            (overlay.type === 'options' || overlay.type === 'itemOptions') &&
            idx !== overlay.selectedIndex
          ) {
            xmbAudio.playTick('vertical');
            setOverlay({ ...overlay, selectedIndex: idx });
          }
        }}
        onExecute={(action) => {
          if (overlay.type === 'options') {
            void executeOptionAction(action, overlay.gameId);
          }
        }}
        onExecuteGeneric={(action) => {
          executeItemOptionAction(action);
        }}
        onClose={() => {
          xmbAudio.playDrawer(false);
          setOverlay({ type: 'none' });
        }}
      />

      {/* Layer 4b: PS3/PSP Interactive Icon Customizer & Editor GUI */}
      {overlay.type === 'iconEditor' && (
        <IconEditorModal
          targetId={overlay.targetId}
          targetTitle={overlay.targetTitle}
          defaultPreviewType={overlay.defaultPreviewType}
          iconKey={overlay.iconKey}
          accentColor={overlay.accentColor}
          platform={overlay.platform}
          category={overlay.category}
          existingCustomUrl={customIcons[overlay.targetId]}
          controllerIconStyle={settings.controllerIconStyle}
          emulatorIconType={settings.emulatorIconType}
          controllerFamily={resolvedGlyph}
          theme={activeTheme}
          onSaveIcon={handleSaveCustomIcon}
          onResetIcon={handleResetCustomIcon}
          onClose={() => {
            xmbAudio.playCancel();
            setOverlay({ type: 'none' });
          }}
        />
      )}

      {/* Layer 4c: Add System / Store / Custom App to Video or Music */}
      {overlay.type === 'addMediaApp' && (
        <AddMediaAppModal
          targetCategory={overlay.targetCategory}
          systemApps={osSystemAppCatalog}
          existingApps={overlay.targetCategory === 'video' ? videoApps : musicApps}
          theme={activeTheme}
          onAddApp={(newApp) => {
            xmbAudio.playConfirm();
            if (overlay.targetCategory === 'video') {
              setVideoApps((prev) =>
                prev.some((a) => a.id === newApp.id) ? prev : [...prev, newApp]
              );
            } else {
              setMusicApps((prev) =>
                prev.some((a) => a.id === newApp.id) ? prev : [...prev, newApp]
              );
            }
            showToast(
              `Added ${newApp.name} to ${overlay.targetCategory === 'video' ? 'Video' : 'Music'}`,
              undefined,
              'success'
            );
          }}
          onRemoveApp={(appId) => {
            xmbAudio.playCancel();
            if (overlay.targetCategory === 'video') {
              setVideoApps((prev) => prev.filter((a) => a.id !== appId));
            } else {
              setMusicApps((prev) => prev.filter((a) => a.id !== appId));
            }
            showToast('Removed app from section');
          }}
          onClose={() => {
            xmbAudio.playCancel();
            setOverlay({ type: 'none' });
          }}
        />
      )}

      {/* Layer 4d: Custom Theme Pack Studio */}
      {overlay.type === 'themePackStudio' && (
        <ThemePackStudioModal
          allThemes={allThemes}
          activeTheme={activeTheme}
          onApplyTheme={(themeId) => {
            xmbAudio.playConfirm();
            setSettings((s) => ({ ...s, activeThemeId: themeId }));
            const found = allThemes.find((t) => t.id === themeId);
            if (found) showToast(`Theme pack applied: ${found.name}`, undefined, 'success');
          }}
          onSaveThemePack={(newPack) => {
            xmbAudio.playConfirm();
            setCustomThemes((prev) => {
              const filtered = prev.filter((t) => t.id !== newPack.id);
              return [...filtered, newPack];
            });
            setSettings((s) => ({ ...s, activeThemeId: newPack.id }));
            void desktopBridge.saveThemePack(newPack);
            showToast(
              `Theme pack saved: ${newPack.name}`,
              'Saved locally and applied to WebGL wave shader.',
              'success'
            );
          }}
          onDeleteThemePack={(themeId) => {
            xmbAudio.playCancel();
            setCustomThemes((prev) => prev.filter((t) => t.id !== themeId));
            if (settings.activeThemeId === themeId) {
              setSettings((s) => ({ ...s, activeThemeId: BUILTIN_THEMES[0].id }));
            }
            showToast('Deleted custom theme pack');
          }}
          onClose={() => {
            xmbAudio.playCancel();
            setOverlay({ type: 'none' });
          }}
        />
      )}

      {/* Layer 4e: Initial Startup Setup Guide Wizard */}
      {overlay.type === 'setupGuide' && (
        <SetupGuideModal
          themes={allThemes}
          activeTheme={activeTheme}
          browserOptions={browserOptions}
          currentBrowser={settings.defaultBrowser}
          currentGlyphMode={settings.glyphMode}
          controllerIconStyle={settings.controllerIconStyle}
          currentFullscreen={settings.fullscreenBorderless}
          currentStartWithWindows={settings.startWithWindows}
          onComplete={handleCompleteSetupGuide}
          onSkip={handleSkipSetupGuide}
        />
      )}

      {/* Layer 4f: Portable Mode, Backup/Restore & Offline Cache Modal */}
      <PortableBackupModal
        open={overlay.type === 'portableBackup'}
        theme={activeTheme}
        portableMode={settings.portableMode}
        cacheStats={cacheStats}
        onTogglePortableMode={(enabled) => void handleTogglePortableMode(enabled)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        onRebuildOfflineCache={handleRebuildOfflineCache}
        onClose={() => {
          xmbAudio.playCancel();
          setOverlay({ type: 'none' });
        }}
      />

      {/* Layer 4g: Modular Plugin Architecture Manager */}
      <PluginsModal
        open={overlay.type === 'pluginsManager'}
        theme={activeTheme}
        plugins={plugins}
        onTogglePlugin={handleTogglePlugin}
        onInstallPlugin={handleInstallPlugin}
        onRemovePlugin={handleRemovePlugin}
        onClose={() => {
          xmbAudio.playCancel();
          setOverlay({ type: 'none' });
        }}
      />

      {/* Layer 4h: Quick Audio Output & Display Projection Switcher Modal */}
      <AudioDisplayModal
        open={overlay.type === 'audioDisplaySwitcher'}
        theme={activeTheme}
        systemVolume={settings.systemVolume}
        audioOutputs={audioOutputs}
        activeAudioOutputId={settings.activeAudioOutputId}
        displayOutputMode={settings.displayOutputMode}
        onAdjustVolume={handleAdjustVolume}
        onSelectAudioOutput={(id) => void handleSelectAudioOutput(id)}
        onSelectDisplayMode={(mode) => void handleSelectDisplayMode(mode)}
        onClose={() => {
          xmbAudio.playCancel();
          setOverlay({ type: 'none' });
        }}
      />

      {/* Layer 5: XMB Modals */}
      <XmbModals
        overlay={overlay}
        games={games}
        activeTheme={activeTheme}
        steamGridDbApiKey={settings.steamGridDbApiKey}
        customFolders={settings.customFolders}
        wifiNetworks={wifiNetworks}
        wifiScanning={wifiScanning}
        wifiConnectingSsid={wifiConnectingSsid}
        bluetoothEnabled={settings.bluetoothEnabled}
        bluetoothDevices={bluetoothDevices}
        browserOptions={browserOptions}
        defaultBrowser={settings.defaultBrowser}
        discordState={discordState}
        glyphFamily={resolvedGlyph}
        controllerIconStyle={settings.controllerIconStyle}
        onClose={() => {
          xmbAudio.playCancel();
          setOverlay({ type: 'none' });
        }}
        onOpenQuickMenu={() => {
          xmbAudio.playDrawer(true);
          setQuickMenuIndex(0);
          setQuickMenuOpen(true);
        }}
        onConfirmPower={(action) => void handleConfirmPower(action)}
        onUpdatePowerFocus={(focusedButton) => {
          if (overlay.type === 'powerConfirm') {
            setOverlay({ ...overlay, focusedButton });
          }
        }}
        onSaveGamePath={(gameId, executablePath, launchUri, launchArgs) => {
          xmbAudio.playConfirm();
          setGames((prev) =>
            prev.map((g) =>
              g.id === gameId
                ? {
                    ...g,
                    executablePath,
                    launchUri: launchUri || undefined,
                    launchArgs: launchArgs || undefined,
                  }
                : g
            )
          );
          setOverlay({ type: 'none' });
          showToast(
            'Launch target updated',
            launchArgs ? `${executablePath} ${launchArgs}` : executablePath,
            'success'
          );
        }}
        onSaveApiKey={(key) => {
          xmbAudio.playConfirm();
          setSettings((s) => ({ ...s, steamGridDbApiKey: key }));
          setOverlay({ type: 'none' });
          showToast(
            key ? 'SteamGridDB API key saved' : 'SteamGridDB API key cleared',
            undefined,
            'success'
          );
        }}
        onImportTheme={(newTheme) => {
          xmbAudio.playConfirm();
          setCustomThemes((prev) => {
            const filtered = prev.filter((t) => t.id !== newTheme.id);
            return [...filtered, newTheme];
          });
          setSettings((s) => ({ ...s, activeThemeId: newTheme.id }));
          setOverlay({ type: 'none' });
          showToast(`Custom theme saved: ${newTheme.name}`, 'Applied to WebGL wave shader.', 'success');
        }}
        onUpdateCustomFolders={(folders) => {
          xmbAudio.playTick('vertical');
          setSettings((s) => ({ ...s, customFolders: folders }));
        }}
        onScanWifi={() => void handleScanWifi()}
        onConnectWifi={(ssid, password) => void handleConnectWifi(ssid, password)}
        onDisconnectWifi={() => void handleDisconnectWifi()}
        onToggleBluetooth={() => {
          xmbAudio.playConfirm();
          setSettings((s) => ({ ...s, bluetoothEnabled: !s.bluetoothEnabled }));
        }}
        onToggleBluetoothDevice={(deviceId) => {
          xmbAudio.playConfirm();
          setBluetoothDevices((prev) =>
            prev.map((d) => (d.id === deviceId ? { ...d, connected: !d.connected } : d))
          );
        }}
        onOpenNativeBluetooth={() => {
          const osLabels = getOsLabels();
          xmbAudio.playConfirm();
          void desktopBridge.openWindowsBluetoothSettings();
          showToast(
            `${osLabels.osName} Bluetooth Pairing`,
            osLabels.bluetoothSettingsHint
          );
        }}
        onSelectDefaultBrowser={(browserId, launchAfterSelect, pendingUrl) => {
          xmbAudio.playConfirm();
          setSettings((s) => ({ ...s, defaultBrowser: browserId }));
          const chosenName =
            browserOptions.find((b) => b.id === browserId)?.name ?? 'Web Browser';
          setOverlay({ type: 'none' });
          showToast(`Default browser set to ${chosenName}`, undefined, 'success');
          if (launchAfterSelect) {
            void launchWebBrowser(browserId, pendingUrl);
          }
        }}
        onLaunchBrowserUrl={(url) => {
          setOverlay({ type: 'none' });
          void launchWebBrowser(undefined, url);
        }}
        onJoinLeaveDiscordVoice={handleJoinLeaveDiscordVoice}
        onToggleDiscordMic={handleToggleDiscordMic}
        onToggleDiscordDeafen={handleToggleDiscordDeafen}
        onToggleDiscordRichPresence={handleToggleDiscordRichPresence}
        onLaunchDiscordApp={handleLaunchDiscordApp}
        onResumeFromTarget={handleResumeFromTarget}
      />

      {/* Layer 6: Bottom-Right Button Prompt Legend */}
      {overlay.type !== 'suspendedTarget' && !quickMenuOpen && (
        <BottomPromptLegend family={resolvedGlyph} prompts={prompts} />
      )}

      {/* Layer 7: Quiet Local Music Now-Playing Mini Bar */}
      {nowPlayingTrack && overlay.type === 'none' && !quickMenuOpen && (
        <div
          className="fixed bottom-16 left-10 z-30 flex items-center gap-3 rounded-md border border-white/15 px-3.5 py-2 backdrop-blur-md lg:left-14"
          style={{ backgroundColor: activeTheme.panelBg }}
        >
          <Music2 className="h-4 w-4 text-sky-300" />
          <div className="min-w-0">
            <div className="max-w-[190px] truncate text-xs font-medium text-white">
              {nowPlayingTrack.title}
            </div>
            <div className="text-[11px] text-slate-300/75">
              {nowPlayingTrack.formatLabel} · {nowPlayingTrack.duration}
            </div>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handlePrevMusicTrack}
              aria-label="Previous track"
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleMusicPlay}
              aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
              className="rounded p-1 text-slate-200 hover:bg-white/10 hover:text-white"
            >
              {isMusicPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNextMusicTrack}
              aria-label="Next track"
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Layer 8: Quiet Bottom-Left Transient Toast */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-10 z-[70] max-w-md rounded-md border border-white/15 px-4 py-3 backdrop-blur-md lg:left-14"
          style={{ backgroundColor: activeTheme.panelBg }}
        >
          <div className="text-xs font-medium text-white">{toast.message}</div>
          {toast.detail && (
            <div className="mt-0.5 text-[11px] text-slate-300/80">{toast.detail}</div>
          )}
        </div>
      )}

      {/* Layer 8b: Live Console System Performance Overlay HUD */}
      <PerformanceHud
        visible={settings.performanceOverlayEnabled}
        mode={settings.performanceOverlayMode}
        metrics={perfMetrics}
        theme={activeTheme}
      />

      {/* Layer 9: Hold Middle/Guide Button Console Quick Menu */}
      <ConsoleQuickMenu
        open={quickMenuOpen}
        selectedIndex={quickMenuIndex}
        theme={activeTheme}
        glyphFamily={resolvedGlyph}
        activeTarget={overlay.type === 'suspendedTarget' ? overlay.target : null}
        currentTrack={currentMusicTrack}
        isMusicPlaying={isMusicPlaying}
        systemVolume={settings.systemVolume}
        audioOutputs={audioOutputs}
        activeAudioOutputId={settings.activeAudioOutputId}
        displayOutputMode={settings.displayOutputMode}
        discordState={discordState}
        performanceEnabled={settings.performanceOverlayEnabled}
        performanceMode={settings.performanceOverlayMode}
        performanceMetrics={perfMetrics}
        onSelectIndex={(idx) => {
          if (idx !== quickMenuIndex) {
            xmbAudio.playTick('vertical');
            setQuickMenuIndex(idx);
          }
        }}
        onExecuteAction={executeQuickMenuAction}
        onSetPerformanceMode={handleSetPerformanceMode}
        onAdjustVolume={handleAdjustVolume}
        onSelectAudioOutput={(id) => void handleSelectAudioOutput(id)}
        onSelectDisplayMode={(mode) => void handleSelectDisplayMode(mode)}
        onClose={() => {
          xmbAudio.playDrawer(false);
          setQuickMenuOpen(false);
        }}
      />
    </main>
  );
}
