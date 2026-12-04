export type XmbCategoryId =
  | 'favorites'
  | 'library'
  | 'emulators'
  | 'video'
  | 'music'
  | 'settings'
  | 'power'
  | 'browser'
  | 'apps';

export type EmulatorPlatformId =
  | 'ps2'
  | 'ps1'
  | 'gamecube'
  | 'snes'
  | 'gba'
  | 'n64';

export type StorefrontPlatformId =
  | 'steam'
  | 'epic'
  | 'gog'
  | 'xbox'
  | 'ea'
  | 'ubisoft'
  | 'battlenet'
  | 'standalone';

export type GamePlatform = StorefrontPlatformId | EmulatorPlatformId;

export type ControllerGlyphMode = 'auto' | 'playstation' | 'xbox' | '8bit';
export type ResolvedGlyphFamily = 'playstation' | 'xbox' | '8bit';
export type ControllerIconStyle = 'solid' | 'outline' | 'duotone' | 'full-color';
export type EmulatorIconType = 'controller' | 'console';

export type SoundProfile = 'classic' | 'stealth' | 'crimson';

export type PowerActionType = 'sleep' | 'restart' | 'shutdown' | 'exit';

export type BrowserId = 'safari' | 'edge' | 'chrome' | 'firefox' | 'brave' | 'opera' | 'system';

export interface BrowserOption {
  id: BrowserId;
  name: string;
  subtitle: string;
  executablePath: string;
  installed: boolean;
}

export interface MediaAppEntry {
  id: string;
  category: 'video' | 'music' | 'apps';
  name: string;
  subtitle: string;
  launchMethod: 'uwp-store' | 'uri' | 'web-app' | 'executable' | 'discord';
  aumid?: string;
  uri?: string;
  executablePath?: string;
  wingetId?: string;
  storeProductId?: string;
  brewCask?: string;
  accentColor: string;
  shortBadge: string;
  iconKey: string;
  isCustomAdded?: boolean;
}

export interface SystemInstalledApp {
  id: string;
  name: string;
  subtitle: string;
  categoryHint: 'video' | 'music' | 'apps';
  launchMethod: 'uwp-store' | 'uri' | 'web-app' | 'executable' | 'discord';
  aumid?: string;
  uri?: string;
  executablePath?: string;
  wingetId?: string;
  storeProductId?: string;
  brewCask?: string;
  accentColor: string;
  shortBadge: string;
  iconKey: string;
  installed: boolean;
}

export interface LocalMediaFile {
  id: string;
  kind: 'video' | 'music';
  title: string;
  subtitle: string;
  filePath: string;
  duration: string;
  formatLabel: string;
  accentColor: string;
}

export interface DiscordFriend {
  id: string;
  name: string;
  status: 'online' | 'in-game' | 'idle';
  activity: string;
}

export interface DiscordVoiceChannel {
  id: string;
  serverName: string;
  channelName: string;
  members: string[];
}

export interface DiscordState {
  connectedChannelId: string | null;
  micMuted: boolean;
  deafened: boolean;
  richPresenceEnabled: boolean;
}

export interface WifiNetwork {
  ssid: string;
  signalStrength: number;
  secured: boolean;
  securityType: string;
  connected: boolean;
  band: '2.4 GHz' | '5 GHz' | '6 GHz';
}

export interface BluetoothDevice {
  id: string;
  name: string;
  kind: 'controller' | 'audio' | 'peripheral';
  connected: boolean;
  batteryPercent?: number;
}

export type AudioDeviceKind = 'hdmi-tv' | 'headset' | 'speakers' | 'usb-dac';

export interface AudioOutputDevice {
  id: string;
  name: string;
  subtitle: string;
  kind: AudioDeviceKind;
  isDefault: boolean;
}

export type DisplayOutputMode = 'tv-only' | 'pc-only' | 'extend' | 'duplicate';

export interface DisplayProfileOption {
  id: DisplayOutputMode;
  label: string;
  subtitle: string;
  windowsFlag: string;
}

export type PluginCategory = 'storefront' | 'metadata' | 'achievements' | 'integration';

export interface XmbPluginManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  category: PluginCategory;
  description: string;
  enabled: boolean;
  builtIn: boolean;
  storefrontId?: StorefrontPlatformId;
  capabilities: string[];
  configEndpoint?: string;
}

export interface OfflineCacheStats {
  cachedGamesCount: number;
  cachedArtworkCount: number;
  estimatedSizeKb: number;
  lastSyncedAt: string | null;
  offlineReady: boolean;
}

export interface GameEntry {
  id: string;
  title: string;
  subtitle?: string;
  platform: GamePlatform;
  platformLabel: string;
  executablePath: string;
  installDir?: string;
  launchUri?: string;
  launchArgs?: string;
  installState?: 'installed' | 'uninstalled' | 'installing';
  installSizeGb?: number;
  installUri?: string;
  achievementsUnlocked?: number;
  achievementsTotal?: number;
  emulatorCore?: string;
  emulatorBackend?: 'pcsx2' | 'dolphin' | 'retroarch';
  steamAppId?: string;
  playtimeMinutes: number;
  lastPlayed: string;
  isFavorite: boolean;
  isHidden: boolean;
  heroArt?: string;
  coverGradient: [string, string];
  accentColor: string;
  genre: string;
  releaseYear: number;
  metadataSource: 'local-cache' | 'steamgriddb' | 'fallback';
}

export interface EmulatorGroup {
  id: EmulatorPlatformId;
  name: string;
  shortCode: string;
  manufacturer: string;
  backendLabel: string;
  emulatorBinary: string;
  libretroCore?: string;
  romDirectory: string;
  extensions: string[];
  accentColor: string;
}

export interface ThemeWaveColors {
  bgDeep: string;
  bgMid: string;
  bgHorizon: string;
  ribbonPrimary: string;
  ribbonSecondary: string;
  sparkleTint: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  description: string;
  author?: string;
  version?: string;
  waveColors: ThemeWaveColors;
  backgroundEffect?: 'waves' | 'hyperspace';
  ribbonSpeed: number;
  sparkleDensity: number;
  backgroundMediaUrl?: string;
  wallpaperOpacity?: number;
  categoryIconOverrides?: Partial<Record<XmbCategoryId, string>>;
  fontFamily: string;
  soundProfile: SoundProfile;
  iconTint: string;
  accentColor: string;
  panelBg: string;
}

export type PerformanceOverlayMode = 'fps' | 'compact' | 'detailed';

export interface SystemPerformanceMetrics {
  fps: number;
  frameTimeMs: number;
  frameHistory: number[];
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
}

export interface AppSettings {
  setupCompleted: boolean;
  categoryOrder: XmbCategoryId[];
  defaultBrowser: BrowserId | null;
  localVideoFolder: string;
  localMusicFolder: string;
  activeThemeId: string;
  audioMuted: boolean;
  systemVolume: number;
  bluetoothEnabled: boolean;
  glyphMode: ControllerGlyphMode;
  controllerIconStyle: ControllerIconStyle;
  emulatorIconType: EmulatorIconType;
  steamGridDbApiKey: string;
  customFolders: string[];
  showHiddenGames: boolean;
  showUninstalledGames: boolean;
  autoSuspendOnLaunch: boolean;
  bootToConsole: boolean;
  startWithWindows: boolean;
  fullscreenBorderless: boolean;
  portableMode: boolean;
  activeAudioOutputId: string;
  displayOutputMode: DisplayOutputMode;
  performanceOverlayEnabled: boolean;
  performanceOverlayMode: PerformanceOverlayMode;
  demoMode: boolean;
  autoUpdateEnabled: boolean;
}

export interface AppUpdateInfo {
  available: boolean;
  currentVersion: string;
  latestVersion?: string | null;
  releaseNotes?: string | null;
  publishedAt?: string | null;
}

export interface SuspendedTarget {
  id: string;
  title: string;
  kind: 'game' | 'app' | 'browser' | 'media';
  launchCommand: string;
  gameRef?: GameEntry;
}

export type ActiveOverlay =
  | { type: 'none' }
  | { type: 'options'; gameId: string; selectedIndex: number }
  | {
      type: 'itemOptions';
      targetId: string;
      targetTitle: string;
      subtitle: string;
      targetKind: 'app' | 'emulator';
      appCategory?: 'video' | 'music' | 'apps';
      iconKey?: string;
      accentColor?: string;
      platform?: EmulatorPlatformId;
      removable?: boolean;
      selectedIndex: number;
    }
  | {
      type: 'iconEditor';
      targetId: string;
      targetTitle: string;
      defaultPreviewType: 'game' | 'app' | 'emulator' | 'category';
      iconKey?: string;
      accentColor?: string;
      platform?: EmulatorPlatformId;
      category?: XmbCategoryId;
    }
  | { type: 'addMediaApp'; targetCategory: 'video' | 'music' }
  | { type: 'setupGuide' }
  | { type: 'themePackStudio' }
  | { type: 'portableBackup' }
  | { type: 'pluginsManager' }
  | { type: 'audioDisplaySwitcher' }
  | { type: 'editPath'; gameId: string }
  | { type: 'powerConfirm'; action: PowerActionType; focusedButton: 'cancel' | 'confirm' }
  | { type: 'apiKey' }
  | { type: 'themeImport' }
  | { type: 'customFolders' }
  | { type: 'wifiManager' }
  | { type: 'bluetoothManager' }
  | { type: 'browserSetup'; launchAfterSelect: boolean; pendingUrl?: string }
  | { type: 'browserUrl' }
  | { type: 'discordHub' }
  | {
      type: 'suspendedTarget';
      target: SuspendedTarget;
      startedAt: number;
      runtimeMode: 'tauri' | 'preview';
    };

export type InputAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'back'
  | 'options'
  | 'optionsHold'
  | 'reorder'
  | 'guideHold';

export interface GamepadConnectionState {
  connected: boolean;
  name: string;
  detectedFamily: ResolvedGlyphFamily;
  mappingMode: 'standard' | 'dinput-hid' | 'keyboard';
}

export interface ToastNotice {
  id: number;
  message: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning';
}
