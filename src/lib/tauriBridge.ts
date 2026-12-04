import packageJson from '../../package.json';
import {
  INITIAL_AUDIO_OUTPUTS,
  INITIAL_WIFI_NETWORKS,
  LOCAL_MUSIC_TRACKS,
  LOCAL_VIDEOS,
} from '../data/mockLibrary';
import { getBrowserOptionsForOs } from '../data/osCatalog';
import {
  AppSettings,
  AppUpdateInfo,
  AudioOutputDevice,
  BrowserId,
  BrowserOption,
  DisplayOutputMode,
  GameEntry,
  LocalMediaFile,
  MediaAppEntry,
  PowerActionType,
  ThemeConfig,
  WifiNetwork,
} from '../types/xmb';
import { detectHostOs, getOsLabels } from './platform';

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

interface TauriGlobal {
  core?: {
    invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
    __TAURI__?: TauriGlobal;
  }
}

function getTauriInvoke():
  | (<T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>)
  | null {
  if (typeof window === 'undefined') return null;
  if (typeof window.__TAURI_INTERNALS__?.invoke === 'function') {
    return window.__TAURI_INTERNALS__.invoke.bind(window.__TAURI_INTERNALS__);
  }
  if (typeof window.__TAURI__?.core?.invoke === 'function') {
    return window.__TAURI__.core.invoke.bind(window.__TAURI__.core);
  }
  return null;
}

export function isTauriRuntime(): boolean {
  return getTauriInvoke() !== null;
}

async function invokeTauri<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const invokeFn = getTauriInvoke();
  if (!invokeFn) {
    throw new Error(`Tauri runtime unavailable for command: ${cmd}`);
  }
  return invokeFn<T>(cmd, args);
}

export interface ScanResult {
  discoveredCount: number;
  sources: string[];
  games?: GameEntry[];
}

export interface ScrapeResult {
  gameId: string;
  source: 'steamgriddb' | 'fallback';
  heroArt?: string;
  message: string;
}

export const desktopBridge = {
  async scanLibraries(customFolders: string[]): Promise<ScanResult> {
    if (isTauriRuntime()) {
      const games = await invokeTauri<GameEntry[]>('scan_game_libraries', {
        customFolders,
      });
      const isMac = detectHostOs() === 'macos';
      return {
        discoveredCount: games.length,
        sources: isMac
          ? ['Steam', 'Epic Games', 'GOG Galaxy', 'Battle.net', 'Custom Folders & ROMs']
          : [
              'Steam',
              'Epic Games',
              'GOG Galaxy',
              'Xbox / Game Pass',
              'EA App',
              'Ubisoft Connect',
              'Battle.net',
              'Custom Folders & ROMs',
            ],
        games,
      };
    }

    await new Promise((r) => setTimeout(r, 650));
    return {
      discoveredCount: 25,
      sources: [
        'Steam (4)',
        'Epic (2)',
        'GOG (2)',
        'Xbox/GP (2)',
        'EA (1)',
        'Ubisoft (1)',
        'Battle.net (1)',
        '6 Consoles (11 ROMs)',
      ],
    };
  },

  async launchGame(
    game: GameEntry,
    autoSuspend = true
  ): Promise<{ mode: 'tauri' | 'preview' }> {
    if (isTauriRuntime()) {
      await invokeTauri('launch_and_monitor_game', {
        gameId: game.id,
        executablePath: game.executablePath,
        installDir: game.installDir ?? null,
        launchUri: game.launchUri ?? null,
        launchArgs: game.launchArgs ?? null,
        emulatorCore: game.emulatorCore ?? null,
        emulatorBackend: game.emulatorBackend ?? null,
        autoSuspend,
      });
      return { mode: 'tauri' };
    }
    return { mode: 'preview' };
  },

  async triggerGameInstall(
    game: GameEntry
  ): Promise<{ mode: 'tauri' | 'preview'; message: string }> {
    const uri = game.installUri || game.launchUri || '';
    if (isTauriRuntime() && uri) {
      await invokeTauri('trigger_game_install', { installUri: uri });
      return {
        mode: 'tauri',
        message: `Triggered ${game.platformLabel} installer for ${game.title}.`,
      };
    }
    return {
      mode: 'preview',
      message: `Queued ${game.title} (${game.installSizeGb ? `${game.installSizeGb} GB` : 'Storefront download'}) via ${game.platformLabel}.`,
    };
  },

  async openInstallFolder(
    game: GameEntry
  ): Promise<{ mode: 'tauri' | 'preview'; path: string }> {
    const folder = game.installDir || game.executablePath;
    if (isTauriRuntime()) {
      await invokeTauri('open_install_folder', { pathStr: folder });
      return { mode: 'tauri', path: folder };
    }
    return { mode: 'preview', path: folder };
  },

  async launchMediaApp(
    app: MediaAppEntry,
    preferredBrowser: BrowserId | null
  ): Promise<{ mode: 'tauri' | 'preview'; commandPreview: string }> {
    const isMac = detectHostOs() === 'macos';
    const commandPreview = isMac
      ? app.launchMethod === 'discord'
        ? 'open -a "Discord"'
        : app.launchMethod === 'executable' && app.executablePath
          ? `open -a "${app.executablePath}"`
          : app.launchMethod === 'uri' && app.uri
            ? `open "${app.uri}"`
            : `open -a "${preferredBrowser || 'Safari'}" "${app.uri || ''}"`
      : app.launchMethod === 'discord'
        ? '%LOCALAPPDATA%\\Discord\\Update.exe --processStart Discord.exe'
        : app.launchMethod === 'uwp-store' && app.aumid
          ? `explorer.exe shell:AppsFolder\\${app.aumid}`
          : app.launchMethod === 'uri' && app.uri
            ? app.uri
            : `${preferredBrowser || 'system'} --app="${app.uri || ''}" --start-fullscreen`;

    if (isTauriRuntime()) {
      await invokeTauri('launch_windows_app', {
        launchMethod: app.launchMethod,
        aumid: app.aumid ?? null,
        uri: app.uri ?? null,
        executablePath: app.executablePath ?? null,
        preferredBrowser: preferredBrowser ?? 'system',
      });
      return { mode: 'tauri', commandPreview };
    }
    return { mode: 'preview', commandPreview };
  },

  async detectBrowsers(): Promise<BrowserOption[]> {
    if (isTauriRuntime()) {
      return invokeTauri<BrowserOption[]>('detect_installed_browsers');
    }
    return getBrowserOptionsForOs();
  },

  async launchBrowser(
    browserId: BrowserId,
    url?: string,
    knownOptions?: BrowserOption[]
  ): Promise<{ mode: 'tauri' | 'preview'; commandPreview: string }> {
    const isMac = detectHostOs() === 'macos';
    const catalog = knownOptions && knownOptions.length > 0 ? knownOptions : getBrowserOptionsForOs();
    const opt = catalog.find((b) => b.id === browserId) ?? catalog[0];
    const targetUrl = url?.trim() || 'https://www.google.com';
    const commandPreview = isMac
      ? browserId === 'system'
        ? `open "${targetUrl}"`
        : `open -a "${opt?.name || browserId}" "${targetUrl}"`
      : browserId === 'system'
        ? `cmd /C start "" "${targetUrl}"`
        : `"${opt?.executablePath || browserId}" --start-fullscreen "${targetUrl}"`;

    if (isTauriRuntime()) {
      await invokeTauri('launch_web_browser', {
        browserId,
        url: targetUrl,
      });
      return { mode: 'tauri', commandPreview };
    }
    return { mode: 'preview', commandPreview };
  },

  async scanLocalMedia(kind: 'video' | 'music', folderPath: string): Promise<LocalMediaFile[]> {
    if (isTauriRuntime()) {
      return invokeTauri<LocalMediaFile[]>('scan_local_media', {
        kind,
        folderPath,
      });
    }
    await new Promise((r) => setTimeout(r, 350));
    return kind === 'video' ? LOCAL_VIDEOS : LOCAL_MUSIC_TRACKS;
  },

  async openLocalMediaFile(
    file: LocalMediaFile
  ): Promise<{ mode: 'tauri' | 'preview'; commandPreview: string }> {
    const isMac = detectHostOs() === 'macos';
    const commandPreview = isMac ? `open "${file.filePath}"` : `cmd /C start "" "${file.filePath}"`;
    if (isTauriRuntime()) {
      await invokeTauri('open_local_media_file', { filePath: file.filePath });
      return { mode: 'tauri', commandPreview };
    }
    return { mode: 'preview', commandPreview };
  },

  async scrapeMetadata(game: GameEntry, apiKey: string): Promise<ScrapeResult> {
    if (isTauriRuntime()) {
      return invokeTauri<ScrapeResult>('scrape_steamgriddb_metadata', {
        gameId: game.id,
        title: game.title,
        steamAppId: game.steamAppId ?? null,
        apiKey,
      });
    }

    await new Promise((r) => setTimeout(r, 750));
    if (apiKey.trim().length >= 8) {
      return {
        gameId: game.id,
        source: 'steamgriddb',
        heroArt: game.heroArt,
        message: `Refreshed hero, logo, and cover metadata for ${game.title} via SteamGridDB v2.`,
      };
    }
    return {
      gameId: game.id,
      source: 'fallback',
      heroArt: game.heroArt,
      message: `Generated offline artwork profile for ${game.title} (add a SteamGridDB API key in Settings for cloud assets).`,
    };
  },

  async scanWifiNetworks(): Promise<WifiNetwork[]> {
    if (isTauriRuntime()) {
      return invokeTauri<WifiNetwork[]>('scan_wifi_networks');
    }
    await new Promise((r) => setTimeout(r, 550));
    return INITIAL_WIFI_NETWORKS;
  },

  async connectWifiNetwork(ssid: string, password: string): Promise<string> {
    if (isTauriRuntime()) {
      return invokeTauri<string>('connect_wifi_network', { ssid, password });
    }
    await new Promise((r) => setTimeout(r, 700));
    return `Connected to ${ssid} via ${getOsLabels().osName} Wi-Fi.`;
  },

  async disconnectWifi(): Promise<string> {
    if (isTauriRuntime()) {
      return invokeTauri<string>('disconnect_wifi');
    }
    await new Promise((r) => setTimeout(r, 350));
    return 'Disconnected from Wi-Fi.';
  },

  async setWindowsVolume(volume: number): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri('set_windows_volume', { volume });
    }
  },

  async listAudioOutputs(): Promise<AudioOutputDevice[]> {
    if (isTauriRuntime()) {
      return invokeTauri<AudioOutputDevice[]>('list_audio_output_devices');
    }
    return INITIAL_AUDIO_OUTPUTS;
  },

  async setAudioOutput(device: AudioOutputDevice): Promise<string> {
    if (isTauriRuntime()) {
      return invokeTauri<string>('set_windows_audio_output', {
        deviceName: device.name,
      });
    }
    return `Audio output switched to ${device.name}.`;
  },

  async setDisplayMode(mode: DisplayOutputMode): Promise<string> {
    if (isTauriRuntime()) {
      return invokeTauri<string>('set_display_output_mode', { mode });
    }
    const labels: Record<DisplayOutputMode, string> = {
      'tv-only': 'TV / Second Screen Only',
      'pc-only': 'PC Primary Display Only',
      extend: 'Extended Desktop',
      duplicate: 'Duplicate Displays',
    };
    return `Display output switched to ${labels[mode]}.`;
  },

  async openWindowsBluetoothSettings(): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri('open_windows_bluetooth_settings');
    }
  },

  async executePowerAction(action: PowerActionType): Promise<string> {
    const osName = getOsLabels().osName;
    if (isTauriRuntime()) {
      await invokeTauri('execute_power_command', { action });
      return `Executed ${osName} ${action} command.`;
    }

    const labels: Record<PowerActionType, string> = {
      sleep: `${osName} Sleep signal simulated (runs natively in desktop build).`,
      restart: `${osName} Restart signal simulated (runs natively in desktop build).`,
      shutdown: `${osName} Shutdown signal simulated (runs natively in desktop build).`,
      exit: `Exit to ${osName} Desktop simulated (native app.exit(0) closes pcXMB).`,
    };
    return labels[action];
  },

  async setStartWithWindows(enabled: boolean): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri('set_start_with_windows', { enabled });
    }
  },

  async setFullscreenBorderless(enabled: boolean): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri('set_fullscreen_borderless', { enabled });
      return;
    }

    if (typeof document !== 'undefined') {
      try {
        if (enabled && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen?.();
        } else if (!enabled && document.fullscreenElement) {
          await document.exitFullscreen?.();
        }
      } catch {
        // Ignore browser fullscreen restrictions inside frames
      }
    }
  },

  async loadCustomThemes(): Promise<ThemeConfig[]> {
    if (isTauriRuntime()) {
      return invokeTauri<ThemeConfig[]>('load_themes_from_disk');
    }
    return [];
  },

  async saveThemePack(theme: ThemeConfig): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri('save_theme_pack_to_disk', { theme });
    }
  },

  async installStoreApps(packageIds: string[]): Promise<void> {
    if (isTauriRuntime() && packageIds.length > 0) {
      await invokeTauri('install_store_apps', { packageIds });
    }
  },

  async persistSettings(settings: AppSettings): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri('save_app_settings', { settings });
    }
  },

  async setPortableMode(enabled: boolean): Promise<string> {
    if (isTauriRuntime()) {
      return invokeTauri<string>('set_portable_mode', { enabled });
    }
    return enabled
      ? 'Portable Mode active — storing configs, themes, and library cache in ./pcXMB-data/'
      : `Standard ${getOsLabels().storageLabel} storage active.`;
  },

  async saveLibraryCache(games: GameEntry[]): Promise<number> {
    if (isTauriRuntime()) {
      return invokeTauri<number>('save_library_cache', { games });
    }
    return games.length;
  },

  async loadLibraryCache(): Promise<GameEntry[]> {
    if (isTauriRuntime()) {
      return invokeTauri<GameEntry[]>('load_library_cache');
    }
    return [];
  },

  async getSystemPerformance(isGameActive: boolean): Promise<{
    cpuUsagePercent: number;
    cpuTempC: number;
    cpuClockGhz: number;
    gpuUsagePercent: number;
    gpuTempC: number;
    vramUsedGb: number;
    vramTotalGb: number;
    ramUsedGb: number;
    ramTotalGb: number;
    powerWatts: number;
    source: 'native' | 'simulated';
  }> {
    if (isTauriRuntime()) {
      const snap = await invokeTauri<{
        cpuUsagePercent: number;
        cpuTempC: number;
        cpuClockGhz: number;
        gpuUsagePercent: number;
        gpuTempC: number;
        vramUsedGb: number;
        vramTotalGb: number;
        ramUsedGb: number;
        ramTotalGb: number;
        powerWatts: number;
      }>('get_system_performance');
      return { ...snap, source: 'native' };
    }

    const t = Date.now() / 1000;
    const waveA = Math.sin(t * 0.7) * 0.5 + 0.5;
    const waveB = Math.cos(t * 0.45) * 0.5 + 0.5;
    const jitter = (Math.sin(t * 2.3) + Math.cos(t * 3.1)) * 0.5;

    if (isGameActive) {
      const cpuUsage = Math.round(48 + waveA * 18 + jitter * 3);
      const gpuUsage = Math.round(82 + waveB * 14 + jitter * 2);
      return {
        cpuUsagePercent: Math.min(99, Math.max(25, cpuUsage)),
        cpuTempC: Math.round((64 + waveA * 8 + jitter) * 10) / 10,
        cpuClockGhz: Math.round((4.65 + waveA * 0.35) * 100) / 100,
        gpuUsagePercent: Math.min(99, Math.max(55, gpuUsage)),
        gpuTempC: Math.round((69 + waveB * 7 + jitter) * 10) / 10,
        vramUsedGb: Math.round((7.4 + waveB * 0.8) * 10) / 10,
        vramTotalGb: 12.0,
        ramUsedGb: Math.round((13.6 + waveA * 0.7) * 10) / 10,
        ramTotalGb: 32.0,
        powerWatts: Math.round(215 + waveB * 38 + jitter * 6),
        source: 'simulated',
      };
    }

    const cpuUsage = Math.round(9 + waveA * 7 + jitter * 1.5);
    const gpuUsage = Math.round(14 + waveB * 8 + jitter * 1.5);
    return {
      cpuUsagePercent: Math.min(40, Math.max(4, cpuUsage)),
      cpuTempC: Math.round((44 + waveA * 4 + jitter * 0.5) * 10) / 10,
      cpuClockGhz: Math.round((3.45 + waveA * 0.55) * 100) / 100,
      gpuUsagePercent: Math.min(45, Math.max(6, gpuUsage)),
      gpuTempC: Math.round((41 + waveB * 4 + jitter * 0.5) * 10) / 10,
      vramUsedGb: Math.round((1.8 + waveB * 0.2) * 10) / 10,
      vramTotalGb: 12.0,
      ramUsedGb: Math.round((8.4 + waveA * 0.3) * 10) / 10,
      ramTotalGb: 32.0,
      powerWatts: Math.round(52 + waveB * 12 + jitter * 2),
      source: 'simulated',
    };
  },

  async checkForAppUpdate(): Promise<AppUpdateInfo> {
    if (isTauriRuntime()) {
      return invokeTauri<AppUpdateInfo>('check_for_app_update');
    }
    return {
      available: false,
      currentVersion: packageJson.version,
      latestVersion: null,
      releaseNotes: null,
      publishedAt: null,
    };
  },

  async installAppUpdate(): Promise<string> {
    if (isTauriRuntime()) {
      return invokeTauri<string>('install_app_update');
    }
    return 'Auto-update is only available in the native Windows & macOS desktop builds.';
  },

  async checkFullscreenAutomationPermission(): Promise<boolean> {
    if (isTauriRuntime()) {
      try {
        return await invokeTauri<boolean>('check_fullscreen_automation_permission');
      } catch {
        return false;
      }
    }
    return true;
  },

  async openFullscreenAutomationSettings(): Promise<void> {
    if (isTauriRuntime()) {
      await invokeTauri<void>('open_fullscreen_automation_settings');
    }
  },
};
