import { detectHostOs, HostOs } from '../lib/platform';
import {
  AppSettings,
  BrowserOption,
  EmulatorGroup,
  MediaAppEntry,
  SystemInstalledApp,
} from '../types/xmb';
import {
  DEFAULT_CATEGORY_ORDER,
  EMULATOR_GROUPS,
  MUSIC_APPS,
  STORE_PLATFORM_APPS,
  SYSTEM_APP_CATALOG,
  VIDEO_APPS,
} from './mockLibrary';

export function getDefaultSettingsForOs(
  isNativeDesktop: boolean,
  os: HostOs = detectHostOs()
): AppSettings {
  const isMac = os === 'macos';
  return {
    setupCompleted: false,
    categoryOrder: [...DEFAULT_CATEGORY_ORDER],
    defaultBrowser: null,
    localVideoFolder: isMac ? '~/Movies' : 'C:\\Users\\Public\\Videos',
    localMusicFolder: isMac ? '~/Music' : 'C:\\Users\\Public\\Music',
    activeThemeId: 'ps3-classic-blue',
    audioMuted: false,
    systemVolume: 75,
    bluetoothEnabled: true,
    glyphMode: 'auto',
    controllerIconStyle: 'solid',
    emulatorIconType: 'controller',
    steamGridDbApiKey: '',
    customFolders: isNativeDesktop ? [] : isMac ? ['~/Games', '~/ROMs'] : ['D:\\Games\\Standalone', 'E:\\ROMs'],
    showHiddenGames: false,
    showUninstalledGames: true,
    autoSuspendOnLaunch: true,
    bootToConsole: false,
    startWithWindows: false,
    fullscreenBorderless: true,
    portableMode: false,
    activeAudioOutputId: '',
    displayOutputMode: 'tv-only',
    performanceOverlayEnabled: false,
    performanceOverlayMode: 'compact',
    // Native executables start clean (no fake demo data); browser preview starts with Demo Mode on
    demoMode: !isNativeDesktop,
    autoUpdateEnabled: true,
  };
}

export function getBrowserOptionsForOs(os: HostOs = detectHostOs()): BrowserOption[] {
  if (os === 'macos') {
    return [
      {
        id: 'safari',
        name: 'Safari',
        subtitle: 'Built-in macOS browser · Hardware-accelerated WebKit',
        executablePath: '/Applications/Safari.app',
        installed: true,
      },
      {
        id: 'chrome',
        name: 'Google Chrome',
        subtitle: 'Fast web apps & controller extensions',
        executablePath: '/Applications/Google Chrome.app',
        installed: false,
      },
      {
        id: 'firefox',
        name: 'Mozilla Firefox',
        subtitle: 'Independent Gecko engine & privacy controls',
        executablePath: '/Applications/Firefox.app',
        installed: false,
      },
      {
        id: 'brave',
        name: 'Brave Browser',
        subtitle: 'Built-in ad blocking for streaming & web browsing',
        executablePath: '/Applications/Brave Browser.app',
        installed: false,
      },
      {
        id: 'edge',
        name: 'Microsoft Edge',
        subtitle: 'Chromium engine with streaming support',
        executablePath: '/Applications/Microsoft Edge.app',
        installed: false,
      },
      {
        id: 'opera',
        name: 'Opera GX',
        subtitle: 'Gaming browser with CPU & RAM limiters',
        executablePath: '/Applications/Opera GX.app',
        installed: false,
      },
      {
        id: 'system',
        name: 'macOS Default Browser',
        subtitle: 'Delegates URLs directly to your macOS default browser',
        executablePath: 'open',
        installed: true,
      },
    ];
  }

  return [
    {
      id: 'edge',
      name: 'Microsoft Edge',
      subtitle: 'Pre-installed on Windows · Supports fullscreen TV app mode',
      executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      installed: true,
    },
    {
      id: 'chrome',
      name: 'Google Chrome',
      subtitle: 'Fast web apps & controller extensions',
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      installed: true,
    },
    {
      id: 'firefox',
      name: 'Mozilla Firefox',
      subtitle: 'Independent Gecko engine & privacy controls',
      executablePath: 'C:\\Program Files\\Mozilla Firefox\\firefox.exe',
      installed: true,
    },
    {
      id: 'brave',
      name: 'Brave Browser',
      subtitle: 'Built-in ad blocking for streaming & web browsing',
      executablePath: 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
      installed: true,
    },
    {
      id: 'opera',
      name: 'Opera GX',
      subtitle: 'Gaming browser with CPU & RAM limiters',
      executablePath: '%LOCALAPPDATA%\\Programs\\Opera GX\\opera.exe',
      installed: false,
    },
    {
      id: 'system',
      name: 'Windows Default Browser',
      subtitle: 'Delegates URLs directly to your Windows default handler',
      executablePath: 'cmd /C start',
      installed: true,
    },
  ];
}

export function getVideoAppsForOs(os: HostOs = detectHostOs()): MediaAppEntry[] {
  if (os === 'macos') {
    return [
      {
        id: 'video-youtube',
        category: 'video',
        name: 'YouTube',
        subtitle: 'Web App · TV Leanback Interface & 4K Streaming',
        launchMethod: 'web-app',
        uri: 'https://www.youtube.com/tv',
        accentColor: '#FF0000',
        shortBadge: 'YT',
        iconKey: 'youtube',
      },
      {
        id: 'video-netflix',
        category: 'video',
        name: 'Netflix',
        subtitle: 'Web App · Movies, Series & HDR Streaming',
        launchMethod: 'web-app',
        uri: 'https://www.netflix.com',
        accentColor: '#E50914',
        shortBadge: 'NF',
        iconKey: 'netflix',
      },
      {
        id: 'video-plex',
        category: 'video',
        name: 'Plex',
        subtitle: 'macOS App (Homebrew Cask) · Personal Media Server & Live TV',
        launchMethod: 'executable',
        executablePath: '/Applications/Plex.app',
        uri: 'https://app.plex.tv/desktop',
        brewCask: 'plex',
        accentColor: '#E5A00D',
        shortBadge: 'PLX',
        iconKey: 'plex',
      },
      {
        id: 'video-appletv',
        category: 'video',
        name: 'Apple TV',
        subtitle: 'Built-in macOS App · Apple TV+, Movies & Library',
        launchMethod: 'executable',
        executablePath: '/System/Applications/TV.app',
        uri: 'https://tv.apple.com',
        accentColor: '#CBD5E1',
        shortBadge: 'TV',
        iconKey: 'appletv',
      },
      {
        id: 'video-prime',
        category: 'video',
        name: 'Prime Video',
        subtitle: 'Web App · Movies, Originals & Channels',
        launchMethod: 'web-app',
        uri: 'https://www.primevideo.com',
        accentColor: '#00A8E1',
        shortBadge: 'PV',
        iconKey: 'prime',
      },
      {
        id: 'video-disney',
        category: 'video',
        name: 'Disney+',
        subtitle: 'Web App · Disney, Pixar, Marvel & Star Wars',
        launchMethod: 'web-app',
        uri: 'https://www.disneyplus.com',
        accentColor: '#113CCF',
        shortBadge: 'D+',
        iconKey: 'disney',
      },
      {
        id: 'video-twitch',
        category: 'video',
        name: 'Twitch',
        subtitle: 'Web App · Live Gaming Streams & Esports',
        launchMethod: 'web-app',
        uri: 'https://www.twitch.tv',
        accentColor: '#9146FF',
        shortBadge: 'TW',
        iconKey: 'twitch',
      },
    ];
  }
  return VIDEO_APPS;
}

export function getMusicAppsForOs(os: HostOs = detectHostOs()): MediaAppEntry[] {
  if (os === 'macos') {
    return [
      {
        id: 'music-spotify',
        category: 'music',
        name: 'Spotify',
        subtitle: 'macOS App (Homebrew Cask) · Music & Podcasts',
        launchMethod: 'executable',
        executablePath: '/Applications/Spotify.app',
        uri: 'https://open.spotify.com',
        brewCask: 'spotify',
        accentColor: '#1DB954',
        shortBadge: 'SP',
        iconKey: 'spotify',
      },
      {
        id: 'music-apple',
        category: 'music',
        name: 'Apple Music',
        subtitle: 'Built-in macOS Music App · Spatial & Lossless Audio',
        launchMethod: 'executable',
        executablePath: '/System/Applications/Music.app',
        uri: 'https://music.apple.com',
        accentColor: '#FA243C',
        shortBadge: 'AM',
        iconKey: 'applemusic',
      },
      {
        id: 'music-ytmusic',
        category: 'music',
        name: 'YouTube Music',
        subtitle: 'Web App · Mixes, Live Sets & Soundtracks',
        launchMethod: 'web-app',
        uri: 'https://music.youtube.com',
        accentColor: '#FF0000',
        shortBadge: 'YM',
        iconKey: 'ytmusic',
      },
      {
        id: 'music-soundcloud',
        category: 'music',
        name: 'SoundCloud',
        subtitle: 'Web App · Indie Synthwave, Remixes & Game OSTs',
        launchMethod: 'web-app',
        uri: 'https://soundcloud.com',
        accentColor: '#FF5500',
        shortBadge: 'SC',
        iconKey: 'soundcloud',
      },
    ];
  }
  return MUSIC_APPS;
}

export function getStoreAppsForOs(os: HostOs = detectHostOs()): MediaAppEntry[] {
  if (os === 'macos') {
    return [
      {
        id: 'app-steam-bigpicture',
        category: 'apps',
        name: 'Steam (Big Picture)',
        subtitle: 'macOS App (Homebrew Cask) · Controller-First Steam Store & Library',
        launchMethod: 'uri',
        uri: 'steam://open/bigpicture',
        executablePath: '/Applications/Steam.app',
        brewCask: 'steam',
        accentColor: '#1B75BC',
        shortBadge: 'STM',
        iconKey: 'steam',
      },
      {
        id: 'app-steam-desktop',
        category: 'apps',
        name: 'Steam (Library)',
        subtitle: 'Open macOS Steam Client Directly to Installed Games',
        launchMethod: 'uri',
        uri: 'steam://open/games',
        executablePath: '/Applications/Steam.app',
        accentColor: '#2A475E',
        shortBadge: 'STM',
        iconKey: 'steam-lib',
      },
      {
        id: 'app-discord',
        category: 'apps',
        name: 'Discord',
        subtitle: 'macOS App (Homebrew Cask) · Voice Chat, Party Overlay & Rich Presence',
        launchMethod: 'discord',
        uri: 'discord://-/channels/@me',
        executablePath: '/Applications/Discord.app',
        brewCask: 'discord',
        accentColor: '#5865F2',
        shortBadge: 'DSC',
        iconKey: 'discord',
      },
      {
        id: 'app-xbox-cloud',
        category: 'apps',
        name: 'Xbox Cloud Gaming',
        subtitle: 'Instant Game Pass Console Streaming via macOS Browser',
        launchMethod: 'web-app',
        uri: 'https://www.xbox.com/play',
        accentColor: '#22C55E',
        shortBadge: 'XCLD',
        iconKey: 'xcloud',
      },
    ];
  }
  return STORE_PLATFORM_APPS;
}

export function getSystemAppCatalogForOs(os: HostOs = detectHostOs()): SystemInstalledApp[] {
  if (os === 'macos') {
    return [
      {
        id: 'sys-vlc',
        name: 'VLC Media Player',
        subtitle: 'macOS App (Homebrew Cask) · Plays Any Local Video & Stream',
        categoryHint: 'video',
        launchMethod: 'executable',
        executablePath: '/Applications/VLC.app',
        brewCask: 'vlc',
        accentColor: '#FF8800',
        shortBadge: 'VLC',
        iconKey: 'vlc',
        installed: false,
      },
      {
        id: 'sys-iina',
        name: 'IINA Media Player',
        subtitle: 'Native macOS Video Player (Homebrew Cask) · Hardware Metal Decoding',
        categoryHint: 'video',
        launchMethod: 'executable',
        executablePath: '/Applications/IINA.app',
        brewCask: 'iina',
        accentColor: '#38BDF8',
        shortBadge: 'IINA',
        iconKey: 'vlc',
        installed: false,
      },
      {
        id: 'sys-jellyfin',
        name: 'Jellyfin Media Player',
        subtitle: 'macOS App (Homebrew Cask) · Open-Source Self-Hosted Media Server',
        categoryHint: 'video',
        launchMethod: 'executable',
        executablePath: '/Applications/Jellyfin Media Player.app',
        brewCask: 'jellyfin-media-player',
        accentColor: '#AA5CC3',
        shortBadge: 'JF',
        iconKey: 'jellyfin',
        installed: false,
      },
      {
        id: 'sys-kodi',
        name: 'Kodi Home Theater',
        subtitle: 'macOS App (Homebrew Cask) · Fullscreen 10-Foot Media Center',
        categoryHint: 'video',
        launchMethod: 'executable',
        executablePath: '/Applications/Kodi.app',
        brewCask: 'kodi',
        accentColor: '#17B2E7',
        shortBadge: 'KD',
        iconKey: 'kodi',
        installed: false,
      },
      {
        id: 'sys-stremio',
        name: 'Stremio',
        subtitle: 'macOS App (Homebrew Cask) · Unified Streaming Hub & Add-ons',
        categoryHint: 'video',
        launchMethod: 'executable',
        executablePath: '/Applications/Stremio.app',
        brewCask: 'stremio',
        accentColor: '#7B5BF5',
        shortBadge: 'ST',
        iconKey: 'stremio',
        installed: false,
      },
      {
        id: 'sys-hulu',
        name: 'Hulu',
        subtitle: 'Web App · Live TV, Series & Films',
        categoryHint: 'video',
        launchMethod: 'web-app',
        uri: 'https://www.hulu.com',
        accentColor: '#1CE783',
        shortBadge: 'HL',
        iconKey: 'hulu',
        installed: true,
      },
      {
        id: 'sys-max',
        name: 'Max',
        subtitle: 'Web App · HBO Originals, Warner Bros. Films & 4K Streams',
        categoryHint: 'video',
        launchMethod: 'web-app',
        uri: 'https://play.max.com',
        accentColor: '#002BE7',
        shortBadge: 'MAX',
        iconKey: 'max',
        installed: true,
      },
      {
        id: 'sys-crunchyroll',
        name: 'Crunchyroll',
        subtitle: 'Web App · Anime Simulcasts & Library',
        categoryHint: 'video',
        launchMethod: 'web-app',
        uri: 'https://www.crunchyroll.com',
        accentColor: '#F47521',
        shortBadge: 'CR',
        iconKey: 'crunchyroll',
        installed: true,
      },
      {
        id: 'sys-tidal',
        name: 'TIDAL',
        subtitle: 'macOS App (Homebrew Cask) · HiRes FLAC & Dolby Atmos Music',
        categoryHint: 'music',
        launchMethod: 'executable',
        executablePath: '/Applications/TIDAL.app',
        uri: 'https://listen.tidal.com',
        brewCask: 'tidal',
        accentColor: '#FFFFFF',
        shortBadge: 'TD',
        iconKey: 'tidal',
        installed: false,
      },
      {
        id: 'sys-qobuz',
        name: 'Qobuz',
        subtitle: 'macOS App (Homebrew Cask) · 24-Bit Studio Master Streaming',
        categoryHint: 'music',
        launchMethod: 'executable',
        executablePath: '/Applications/Qobuz.app',
        uri: 'https://play.qobuz.com',
        brewCask: 'qobuz',
        accentColor: '#38BDF8',
        shortBadge: 'QB',
        iconKey: 'qobuz',
        installed: false,
      },
      {
        id: 'sys-amazonmusic',
        name: 'Amazon Music',
        subtitle: 'Web App · Unlimited HD & Podcasts',
        categoryHint: 'music',
        launchMethod: 'web-app',
        uri: 'https://music.amazon.com',
        accentColor: '#25D1DA',
        shortBadge: 'AZ',
        iconKey: 'amazonmusic',
        installed: true,
      },
      {
        id: 'sys-deezer',
        name: 'Deezer',
        subtitle: 'Web App · HiFi FLAC Streaming & Flow',
        categoryHint: 'music',
        launchMethod: 'web-app',
        uri: 'https://www.deezer.com',
        accentColor: '#A238FF',
        shortBadge: 'DZ',
        iconKey: 'deezer',
        installed: true,
      },
    ];
  }
  return SYSTEM_APP_CATALOG;
}

export function getEmulatorGroupsForOs(os: HostOs = detectHostOs()): EmulatorGroup[] {
  if (os === 'macos') {
    return EMULATOR_GROUPS.map((g) => ({
      ...g,
      emulatorBinary:
        g.id === 'ps2'
          ? '/Applications/PCSX2.app'
          : g.id === 'gamecube'
            ? '/Applications/Dolphin.app'
            : '/Applications/RetroArch.app',
      libretroCore: g.libretroCore ? g.libretroCore.replace('.dll', '.dylib') : undefined,
      romDirectory: `~/ROMs/${g.shortCode}`,
    }));
  }
  return EMULATOR_GROUPS;
}
