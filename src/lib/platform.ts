export type HostOs = 'macos' | 'windows' | 'linux';

export function detectHostOs(): HostOs {
  if (typeof navigator === 'undefined') return 'windows';
  const platform = (
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    ''
  ).toLowerCase();

  if (platform.includes('mac') || platform.includes('darwin')) return 'macos';
  if (platform.includes('win')) return 'windows';
  if (platform.includes('linux')) return 'linux';
  return 'windows';
}

export interface OsLabels {
  os: HostOs;
  osName: string;
  fileManagerName: string;
  systemSettingsLabel: string;
  exitDesktopLabel: string;
  startOnLoginLabel: string;
  startOnLoginSubtitle: string;
  storageLabel: string;
  executableHint: string;
  storeInstallHint: string;
  bluetoothSettingsHint: string;
  sensorsLabel: string;
}

export function getOsLabels(os: HostOs = detectHostOs()): OsLabels {
  if (os === 'macos') {
    return {
      os,
      osName: 'macOS',
      fileManagerName: 'Finder',
      systemSettingsLabel: 'macOS & Network',
      exitDesktopLabel: 'Exit to macOS Desktop',
      startOnLoginLabel: 'Start with macOS',
      startOnLoginSubtitle: 'Launch pcXMB automatically at macOS login (LaunchAgent)',
      storageLabel: 'Application Support',
      executableHint: 'macOS App Bundle (.app)',
      storeInstallHint: 'Homebrew Cask / Mac App Store',
      bluetoothSettingsHint: 'Opens macOS System Settings › Bluetooth in native builds.',
      sensorsLabel: 'macOS Sensors',
    };
  }
  if (os === 'linux') {
    return {
      os,
      osName: 'Linux',
      fileManagerName: 'File Manager',
      systemSettingsLabel: 'System & Network',
      exitDesktopLabel: 'Exit to Desktop',
      startOnLoginLabel: 'Start on Login',
      startOnLoginSubtitle: 'Launch pcXMB automatically on desktop sign-in',
      storageLabel: 'Standard Config Storage',
      executableHint: 'Application Binary / AppImage',
      storeInstallHint: 'System Package Manager',
      bluetoothSettingsHint: 'Opens System Bluetooth Settings in native builds.',
      sensorsLabel: 'System Sensors',
    };
  }
  return {
    os: 'windows',
    osName: 'Windows',
    fileManagerName: 'Windows Explorer',
    systemSettingsLabel: 'Windows & Network',
    exitDesktopLabel: 'Exit to Windows Desktop',
    startOnLoginLabel: 'Start with Windows',
    startOnLoginSubtitle: 'Launch pcXMB automatically at Windows sign-in (HKCU Run)',
    storageLabel: 'Standard AppData',
    executableHint: 'Windows Executable (.exe)',
    storeInstallHint: 'Microsoft Store / winget',
    bluetoothSettingsHint: 'Opens ms-settings:bluetooth in native Windows Tauri builds.',
    sensorsLabel: 'Windows Sensors',
  };
}
