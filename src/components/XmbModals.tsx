import { useEffect, useState } from 'react';
import {
  Bluetooth,
  Check,
  Copy,
  ExternalLink,
  FolderPlus,
  Globe,
  HeadphoneOff,
  Headphones,
  KeyRound,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  PauseCircle,
  PhoneOff,
  Power,
  RefreshCw,
  RotateCcw,
  Trash2,
  Users,
  Volume2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DISCORD_FRIENDS, DISCORD_VOICE_CHANNELS } from '../data/mockLibrary';
import { validateThemeJson } from '../data/themes';
import {
  ActiveOverlay,
  BluetoothDevice,
  BrowserId,
  BrowserOption,
  ControllerIconStyle,
  DiscordState,
  GameEntry,
  PowerActionType,
  ResolvedGlyphFamily,
  SuspendedTarget,
  ThemeConfig,
  WifiNetwork,
} from '../types/xmb';
import { getOsLabels } from '../lib/platform';
import {
  ControllerAssetIcon,
  ControllerButtonGlyph,
  resolveControllerAssetFromName,
} from './Glyphs';

interface XmbModalsProps {
  overlay: ActiveOverlay;
  games: GameEntry[];
  activeTheme: ThemeConfig;
  steamGridDbApiKey: string;
  customFolders: string[];
  wifiNetworks: WifiNetwork[];
  wifiScanning: boolean;
  wifiConnectingSsid: string | null;
  bluetoothEnabled: boolean;
  bluetoothDevices: BluetoothDevice[];
  browserOptions: BrowserOption[];
  defaultBrowser: BrowserId | null;
  discordState: DiscordState;
  glyphFamily: ResolvedGlyphFamily;
  controllerIconStyle: ControllerIconStyle;
  onClose: () => void;
  onOpenQuickMenu: () => void;
  onConfirmPower: (action: PowerActionType) => void;
  onUpdatePowerFocus: (btn: 'cancel' | 'confirm') => void;
  onSaveGamePath: (
    gameId: string,
    executablePath: string,
    launchUri: string,
    launchArgs: string
  ) => void;
  onSaveApiKey: (key: string) => void;
  onImportTheme: (theme: ThemeConfig) => void;
  onUpdateCustomFolders: (folders: string[]) => void;
  onScanWifi: () => void;
  onConnectWifi: (ssid: string, password: string) => void;
  onDisconnectWifi: () => void;
  onToggleBluetooth: () => void;
  onToggleBluetoothDevice: (deviceId: string) => void;
  onOpenNativeBluetooth: () => void;
  onSelectDefaultBrowser: (
    browserId: BrowserId,
    launchAfterSelect: boolean,
    pendingUrl?: string
  ) => void;
  onLaunchBrowserUrl: (url: string) => void;
  onJoinLeaveDiscordVoice: (channelId: string) => void;
  onToggleDiscordMic: () => void;
  onToggleDiscordDeafen: () => void;
  onToggleDiscordRichPresence: () => void;
  onLaunchDiscordApp: () => void;
  onResumeFromTarget: (target: SuspendedTarget, elapsedSeconds: number) => void;
}

const OS_LABELS = getOsLabels();

const POWER_COPY: Record<
  PowerActionType,
  { title: string; message: string; confirmLabel: string }
> = {
  sleep: {
    title: 'Put System to Sleep',
    message: `Suspend ${OS_LABELS.osName} into low-power sleep mode. Your pcXMB session will resume on wake.`,
    confirmLabel: 'Sleep Now',
  },
  restart: {
    title: `Restart ${OS_LABELS.osName}`,
    message: 'Close all running applications and reboot this system immediately.',
    confirmLabel: 'Restart Now',
  },
  shutdown: {
    title: 'Shut Down System',
    message: `Power off this ${OS_LABELS.osName} machine completely. Unsaved work in background apps will be lost.`,
    confirmLabel: 'Shut Down',
  },
  exit: {
    title: OS_LABELS.exitDesktopLabel,
    message: `Close pcXMB and return to the standard ${OS_LABELS.osName} desktop environment.`,
    confirmLabel: 'Exit pcXMB',
  },
};

export function XmbModals({
  overlay,
  games,
  activeTheme,
  steamGridDbApiKey,
  customFolders,
  wifiNetworks,
  wifiScanning,
  wifiConnectingSsid,
  bluetoothEnabled,
  bluetoothDevices,
  browserOptions,
  defaultBrowser,
  discordState,
  glyphFamily,
  controllerIconStyle,
  onClose,
  onOpenQuickMenu,
  onConfirmPower,
  onUpdatePowerFocus,
  onSaveGamePath,
  onSaveApiKey,
  onImportTheme,
  onUpdateCustomFolders,
  onScanWifi,
  onConnectWifi,
  onDisconnectWifi,
  onToggleBluetooth,
  onToggleBluetoothDevice,
  onOpenNativeBluetooth,
  onSelectDefaultBrowser,
  onLaunchBrowserUrl,
  onJoinLeaveDiscordVoice,
  onToggleDiscordMic,
  onToggleDiscordDeafen,
  onToggleDiscordRichPresence,
  onLaunchDiscordApp,
  onResumeFromTarget,
}: XmbModalsProps) {
  const targetGame =
    overlay.type === 'editPath' ? games.find((g) => g.id === overlay.gameId) ?? null : null;
  const [execPath, setExecPath] = useState('');
  const [launchUri, setLaunchUri] = useState('');
  const [launchArgs, setLaunchArgs] = useState('');

  const [apiKeyDraft, setApiKeyDraft] = useState(steamGridDbApiKey);

  const [themeJsonDraft, setThemeJsonDraft] = useState('');
  const [themeError, setThemeError] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  const [folderDraft, setFolderDraft] = useState('');

  const [selectedWifiSsid, setSelectedWifiSsid] = useState<string | null>(null);
  const [wifiPassword, setWifiPassword] = useState('');

  const [urlDraft, setUrlDraft] = useState('https://');

  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (overlay.type === 'editPath' && targetGame) {
      setExecPath(targetGame.executablePath);
      setLaunchUri(targetGame.launchUri || '');
      setLaunchArgs(targetGame.launchArgs || '');
    }
    if (overlay.type === 'apiKey') {
      setApiKeyDraft(steamGridDbApiKey);
    }
    if (overlay.type === 'themeImport') {
      setThemeJsonDraft(JSON.stringify(activeTheme, null, 2));
      setThemeError('');
      setCopiedJson(false);
    }
    if (overlay.type === 'customFolders') {
      setFolderDraft('');
    }
    if (overlay.type === 'wifiManager') {
      setSelectedWifiSsid(null);
      setWifiPassword('');
    }
    if (overlay.type === 'browserUrl') {
      setUrlDraft('https://');
    }
  }, [overlay, targetGame, steamGridDbApiKey, activeTheme]);

  useEffect(() => {
    if (overlay.type !== 'suspendedTarget') {
      setElapsedSec(0);
      return;
    }
    const tick = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - overlay.startedAt) / 1000)));
    }, 500);
    return () => window.clearInterval(tick);
  }, [overlay]);

  if (
    overlay.type === 'none' ||
    overlay.type === 'options' ||
    overlay.type === 'itemOptions' ||
    overlay.type === 'iconEditor' ||
    overlay.type === 'addMediaApp' ||
    overlay.type === 'setupGuide' ||
    overlay.type === 'themePackStudio' ||
    overlay.type === 'portableBackup' ||
    overlay.type === 'pluginsManager' ||
    overlay.type === 'audioDisplaySwitcher'
  ) {
    return null;
  }

  // Suspended Game / App / Browser / Local Media Overlay
  if (overlay.type === 'suspendedTarget') {
    const mins = Math.floor(elapsedSec / 60);
    const secs = elapsedSec % 60;
    const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const kindLabel: Record<SuspendedTarget['kind'], string> = {
      game: 'Game Process Active · WebGL Paused',
      app: `${OS_LABELS.osName} App Active · WebGL Paused`,
      browser: 'Web Browser Active · WebGL Paused',
      media: 'Local Media Player Active · WebGL Paused',
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 px-6 backdrop-blur-md">
        <div className="w-full max-w-xl rounded-lg border border-white/15 bg-[#070B14]/95 p-8 shadow-2xl">
          <div className="flex items-center gap-3 text-slate-300">
            <PauseCircle className="h-5 w-5 text-sky-300" />
            <span className="text-xs font-medium tracking-wide text-slate-300">
              {overlay.runtimeMode === 'tauri'
                ? `Native ${OS_LABELS.osName} Process Running · Shell Minimized`
                : `Simulated ${kindLabel[overlay.target.kind]}`}
            </span>
          </div>

          <h2 className="font-display mt-3 text-3xl font-semibold text-white">
            {overlay.target.title}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300/80">
            WebGL2 wave rendering is halted to release GPU/VRAM resources while monitoring the
            launched session.
          </p>

          <div className="mt-6 space-y-2.5 border-y border-white/10 py-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Session Elapsed</span>
              <span className="font-mono-tabular text-sm font-medium text-white">
                {formattedClock}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="shrink-0 text-slate-400">Launch Command</span>
              <span className="font-mono-tabular truncate text-slate-200">
                {overlay.target.launchCommand}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">WebGL Shader Loop</span>
              <span className="font-mono-tabular text-slate-200">Suspended (0% GPU)</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <ControllerButtonGlyph button="back" family={glyphFamily} size={18} />
                <span>Return</span>
              </div>
              <button
                type="button"
                onClick={onOpenQuickMenu}
                className="flex items-center gap-1.5 text-slate-300 transition-colors hover:text-white"
              >
                <ControllerButtonGlyph button="guide" family={glyphFamily} size={18} />
                <span>Quick Menu (Hold / M)</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => onResumeFromTarget(overlay.target, elapsedSec)}
              className="flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-200 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Close & Restore pcXMB</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-lg border border-white/15 p-7 text-white shadow-2xl"
        style={{ backgroundColor: activeTheme.panelBg }}
      >
        {/* Discord Voice, Party & Rich Presence Hub */}
        {overlay.type === 'discordHub' && (() => {
          const activeChannel =
            DISCORD_VOICE_CHANNELS.find((c) => c.id === discordState.connectedChannelId) ?? null;

          return (
            <div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="h-5 w-5 text-indigo-300" />
                  <div>
                    <h3 className="font-display text-xl font-semibold">Discord</h3>
                    <p className="text-xs text-slate-300/75">
                      {activeChannel
                        ? `Connected · ${activeChannel.serverName} / ${activeChannel.channelName}`
                        : 'Voice channels, online friends & game Rich Presence'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleDiscordRichPresence}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    discordState.richPresenceEnabled
                      ? 'bg-indigo-500/30 text-indigo-100 border border-indigo-400/40'
                      : 'border border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Rich Presence: {discordState.richPresenceEnabled ? 'On' : 'Off'}
                </button>
              </div>

              {/* Active Voice Control Strip */}
              {activeChannel && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-indigo-400/35 bg-indigo-950/35 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
                      <Volume2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{activeChannel.channelName}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-300/75">
                      {activeChannel.serverName} · {activeChannel.members.length + 1} connected
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleDiscordMic}
                      aria-label={discordState.micMuted ? 'Unmute mic' : 'Mute mic'}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        discordState.micMuted
                          ? 'border-rose-400/40 bg-rose-500/20 text-rose-200'
                          : 'border-white/15 bg-black/30 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {discordState.micMuted ? (
                        <MicOff className="h-3.5 w-3.5" />
                      ) : (
                        <Mic className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={onToggleDiscordDeafen}
                      aria-label={discordState.deafened ? 'Undeafen' : 'Deafen'}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        discordState.deafened
                          ? 'border-rose-400/40 bg-rose-500/20 text-rose-200'
                          : 'border-white/15 bg-black/30 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {discordState.deafened ? (
                        <HeadphoneOff className="h-3.5 w-3.5" />
                      ) : (
                        <Headphones className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onJoinLeaveDiscordVoice(activeChannel.id)}
                      aria-label="Leave voice channel"
                      className="flex items-center gap-1 rounded-md border border-rose-400/40 bg-rose-500/20 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/30"
                    >
                      <PhoneOff className="h-3.5 w-3.5" />
                      <span>Leave</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Voice Channels */}
              <div className="mt-4">
                <div className="mb-2 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                  Voice Channels
                </div>
                <div className="space-y-2">
                  {DISCORD_VOICE_CHANNELS.map((channel) => {
                    const isJoined = discordState.connectedChannelId === channel.id;
                    const memberList = isJoined
                      ? ['You', ...channel.members]
                      : channel.members;
                    return (
                      <div
                        key={channel.id}
                        className={`flex items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 ${
                          isJoined
                            ? 'border-indigo-400/45 bg-indigo-500/15'
                            : 'border-white/10 bg-black/35'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">
                            {channel.channelName}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-slate-300/75">
                            {channel.serverName} · {memberList.join(', ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onJoinLeaveDiscordVoice(channel.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            isJoined
                              ? 'border border-rose-400/40 text-rose-200 hover:bg-rose-500/20'
                              : 'bg-white/15 text-white hover:bg-white/25'
                          }`}
                        >
                          {isJoined ? 'Disconnect' : 'Join Voice'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Online Friends */}
              <div className="mt-4">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                  <Users className="h-3.5 w-3.5" />
                  <span>Friends Online</span>
                </div>
                <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {DISCORD_FRIENDS.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-white/8 bg-black/25 px-3.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            friend.status === 'in-game'
                              ? 'bg-indigo-400'
                              : friend.status === 'online'
                                ? 'bg-emerald-400'
                                : 'bg-amber-400'
                          }`}
                        />
                        <span className="text-xs font-medium text-white">{friend.name}</span>
                      </div>
                      <span className="truncate text-xs text-slate-300/75">{friend.activity}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onLaunchDiscordApp}
                  className="flex items-center gap-2 rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Launch Discord Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Done
                </button>
              </div>
            </div>
          );
        })()}

        {/* First-Launch Default Web Browser Picker */}
        {overlay.type === 'browserSetup' && (
          <div>
            <div className="flex items-center gap-2.5">
              <Globe className="h-5 w-5 text-white/90" />
              <div>
                <h3 className="font-display text-xl font-semibold">Choose Your Default Browser</h3>
                <p className="text-xs text-slate-300/80">
                  {defaultBrowser
                    ? 'Select which browser pcXMB should launch for web browsing and web apps.'
                    : 'First time opening Web Browser — pick your default browser and pcXMB will save it for future launches.'}
                </p>
              </div>
            </div>

            <div className="mt-5 max-h-72 space-y-2 overflow-y-auto pr-1">
              {browserOptions.map((browser) => {
                const isSelected = defaultBrowser === browser.id;
                return (
                  <button
                    key={browser.id}
                    type="button"
                    onClick={() =>
                      onSelectDefaultBrowser(
                        browser.id,
                        overlay.launchAfterSelect,
                        overlay.pendingUrl
                      )
                    }
                    className={`flex w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'border-white/40 bg-white/14'
                        : 'border-white/10 bg-black/30 hover:bg-white/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white">
                          {browser.name}
                        </span>
                        <span className="text-[11px] text-slate-300/70">
                          · {browser.installed ? 'Detected' : 'Manual path'}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-300/70">
                        {browser.subtitle}
                      </div>
                    </div>

                    {isSelected && <Check className="h-4 w-4 shrink-0 text-emerald-300" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Quick Open Custom URL Modal */}
        {overlay.type === 'browserUrl' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = urlDraft.trim();
              if (!clean) return;
              const normalized = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
              onLaunchBrowserUrl(normalized);
            }}
          >
            <div className="flex items-center gap-2.5">
              <Globe className="h-5 w-5 text-white/90" />
              <h3 className="font-display text-xl font-semibold">Open Website</h3>
            </div>
            <p className="mt-1.5 text-xs text-slate-300/80">
              Launches directly in your selected default browser.
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-200">URL</label>
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                placeholder="https://store.steampowered.com"
                autoFocus
                required
                className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white focus:border-white/50 focus:outline-none"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {[
                { label: 'Google', url: 'https://www.google.com' },
                { label: 'Steam Store', url: 'https://store.steampowered.com' },
                { label: 'Xbox Cloud', url: 'https://www.xbox.com/play' },
                { label: 'YouTube', url: 'https://www.youtube.com/tv' },
              ].map((bm) => (
                <button
                  key={bm.label}
                  type="button"
                  onClick={() => onLaunchBrowserUrl(bm.url)}
                  className="rounded-md border border-white/15 bg-black/30 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/12"
                >
                  {bm.label}
                </button>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-200"
              >
                Open in Browser
              </button>
            </div>
          </form>
        )}

        {/* Windows Wi-Fi & Internet Manager */}
        {overlay.type === 'wifiManager' && (
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Wifi className="h-5 w-5 text-white/90" />
                <div>
                  <h3 className="font-display text-xl font-semibold">Wi-Fi & Internet</h3>
                  <p className="text-xs text-slate-300/75">
                    {OS_LABELS.osName} Wireless Adapter · Scan and connect without leaving pcXMB
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={wifiScanning}
                onClick={onScanWifi}
                className="flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${wifiScanning ? 'animate-spin' : ''}`} />
                <span>{wifiScanning ? 'Scanning…' : 'Rescan'}</span>
              </button>
            </div>

            <div className="mt-5 max-h-72 space-y-2 overflow-y-auto pr-1">
              {wifiNetworks.map((net) => {
                const isSelected = selectedWifiSsid === net.ssid;
                const isConnecting = wifiConnectingSsid === net.ssid;

                return (
                  <div
                    key={net.ssid}
                    className={`rounded-md border transition-colors ${
                      net.connected
                        ? 'border-white/35 bg-white/10'
                        : isSelected
                          ? 'border-white/25 bg-black/45'
                          : 'border-white/10 bg-black/30 hover:bg-white/8'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (net.connected) {
                          setSelectedWifiSsid(isSelected ? null : net.ssid);
                        } else if (!net.secured) {
                          onConnectWifi(net.ssid, '');
                        } else {
                          setSelectedWifiSsid(isSelected ? null : net.ssid);
                          setWifiPassword('');
                        }
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-white">
                            {net.ssid}
                          </span>
                          {net.secured && (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-slate-300/70" />
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-300/70">
                          {net.connected ? 'Connected' : net.securityType} · {net.band} ·{' '}
                          <span className="font-mono-tabular">{net.signalStrength}%</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isConnecting ? (
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                        ) : net.connected ? (
                          <Check className="h-4 w-4 text-emerald-300" />
                        ) : (
                          <Wifi className="h-4 w-4 text-slate-300/70" />
                        )}
                      </div>
                    </button>

                    {net.connected && isSelected && (
                      <div className="flex items-center justify-end border-t border-white/10 px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDisconnectWifi();
                            setSelectedWifiSsid(null);
                          }}
                          className="flex items-center gap-1.5 rounded-md border border-rose-400/35 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                        >
                          <WifiOff className="h-3.5 w-3.5" />
                          <span>Disconnect</span>
                        </button>
                      </div>
                    )}

                    {!net.connected && net.secured && isSelected && (
                      <form
                        className="flex items-center gap-2 border-t border-white/10 px-4 py-3"
                        onSubmit={(e) => {
                          e.preventDefault();
                          onConnectWifi(net.ssid, wifiPassword);
                          setSelectedWifiSsid(null);
                          setWifiPassword('');
                        }}
                      >
                        <input
                          type="password"
                          value={wifiPassword}
                          onChange={(e) => setWifiPassword(e.target.value)}
                          placeholder="Enter Wi-Fi network password"
                          required
                          autoFocus
                          className="font-mono-tabular flex-1 rounded-md border border-white/15 bg-black/55 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={Boolean(wifiConnectingSsid)}
                          className="rounded-md bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          Connect
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Windows Bluetooth & Wireless Controllers Manager */}
        {overlay.type === 'bluetoothManager' && (
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Bluetooth className="h-5 w-5 text-white/90" />
                <div>
                  <h3 className="font-display text-xl font-semibold">Bluetooth & Controllers</h3>
                  <p className="text-xs text-slate-300/75">
                    PlayStation, Xbox, and 8BitDo controllers work out of the box
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleBluetooth}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  bluetoothEnabled
                    ? 'bg-white text-slate-950 hover:bg-slate-200'
                    : 'border border-white/20 text-slate-200 hover:bg-white/10'
                }`}
              >
                {bluetoothEnabled ? 'Bluetooth On' : 'Bluetooth Off'}
              </button>
            </div>

            <div className="mt-5 space-y-2">
              {!bluetoothEnabled ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Turn on Bluetooth to manage paired wireless controllers and audio devices.
                </p>
              ) : (
                bluetoothDevices.map((dev) => (
                  <div
                    key={dev.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-black/35 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {dev.kind === 'audio' ? (
                        <Headphones className="h-4 w-4 shrink-0 text-slate-300" />
                      ) : (
                        <ControllerAssetIcon
                          icon={resolveControllerAssetFromName(dev.name, glyphFamily)}
                          style={controllerIconStyle}
                          className="h-5 w-6 text-slate-200"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-white">{dev.name}</div>
                        <div className="text-xs text-slate-300/70">
                          {dev.connected ? 'Connected' : 'Paired'}
                          {dev.batteryPercent !== undefined && (
                            <>
                              {' '}
                              · <span className="font-mono-tabular">{dev.batteryPercent}%</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBluetoothDevice(dev.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        dev.connected
                          ? 'border border-white/20 text-slate-200 hover:bg-white/10'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {dev.connected ? 'Disconnect' : 'Connect'}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onOpenNativeBluetooth}
                className="text-xs text-slate-300 underline-offset-4 hover:text-white hover:underline"
              >
                Pair New Device in {OS_LABELS.osName} Settings
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Power Confirmation Modal */}
        {overlay.type === 'powerConfirm' && (
          <>
            <div className="flex items-center gap-3 text-slate-200">
              <Power className="h-5 w-5" />
              <h3 className="font-display text-xl font-semibold">
                {POWER_COPY[overlay.action].title}
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {POWER_COPY[overlay.action].message}
            </p>
            <div className="mt-7 flex items-center justify-end gap-3">
              <button
                type="button"
                onMouseEnter={() => onUpdatePowerFocus('cancel')}
                onClick={onClose}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  overlay.focusedButton === 'cancel'
                    ? 'bg-white text-slate-950'
                    : 'border border-white/15 text-slate-200 hover:bg-white/10'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onMouseEnter={() => onUpdatePowerFocus('confirm')}
                onClick={() => onConfirmPower(overlay.action)}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  overlay.focusedButton === 'confirm'
                    ? 'bg-rose-500 text-white'
                    : 'border border-rose-400/40 text-rose-200 hover:bg-rose-500/20'
                }`}
              >
                {POWER_COPY[overlay.action].confirmLabel}
              </button>
            </div>
          </>
        )}

        {/* Edit Executable Path & Launch Arguments Modal */}
        {overlay.type === 'editPath' && targetGame && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveGamePath(
                targetGame.id,
                execPath.trim(),
                launchUri.trim(),
                launchArgs.trim()
              );
            }}
          >
            <h3 className="font-display text-xl font-semibold">Edit Launch Target</h3>
            <p className="mt-1 text-xs text-slate-300/80">{targetGame.title}</p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Executable / ROM File Path
                </label>
                <input
                  type="text"
                  value={execPath}
                  onChange={(e) => setExecPath(e.target.value)}
                  required
                  className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white focus:border-white/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Protocol URI (Optional — e.g. steam://rungameid/...)
                </label>
                <input
                  type="text"
                  value={launchUri}
                  onChange={(e) => setLaunchUri(e.target.value)}
                  placeholder="Leave blank to launch executable directly"
                  className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-200">
                  Launch Arguments (Optional — e.g. -fullscreen -dx12 -skipintro)
                </label>
                <input
                  type="text"
                  value={launchArgs}
                  onChange={(e) => setLaunchArgs(e.target.value)}
                  placeholder="-fullscreen -skipintro"
                  className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-200"
              >
                Save Target
              </button>
            </div>
          </form>
        )}

        {/* SteamGridDB API Key Modal */}
        {overlay.type === 'apiKey' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveApiKey(apiKeyDraft.trim());
            }}
          >
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-slate-200" />
              <h3 className="font-display text-xl font-semibold">SteamGridDB API Key</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300/85">
              Stored locally in your pcXMB settings and passed via{' '}
              <span className="font-mono-tabular text-slate-100">Authorization: Bearer</span> by the
              Rust metadata scraper to cache heroes, logos, grids, and icons.
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-slate-200">API Key</label>
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="Paste your SteamGridDB v2 API key"
                className="font-mono-tabular w-full rounded-md border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
              />
            </div>

            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onSaveApiKey('')}
                className="text-xs text-slate-400 hover:text-rose-300"
              >
                Clear Saved Key
              </button>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-200"
                >
                  Save Key
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Custom Theme JSON Import / Export Modal */}
        {overlay.type === 'themeImport' && (
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-xl font-semibold">Custom Theme JSON</h3>
                <p className="mt-1 text-xs text-slate-300/80">
                  Matches files stored in <span className="font-mono-tabular">/themes/*.json</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(themeJsonDraft).catch(() => {});
                  setCopiedJson(true);
                  window.setTimeout(() => setCopiedJson(false), 1800);
                }}
                className="flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                {copiedJson ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
              </button>
            </div>

            <textarea
              value={themeJsonDraft}
              onChange={(e) => {
                setThemeJsonDraft(e.target.value);
                setThemeError('');
              }}
              rows={11}
              spellCheck={false}
              className="font-mono-tabular mt-4 w-full rounded-md border border-white/15 bg-black/55 p-3 text-[11px] leading-relaxed text-slate-100 focus:border-white/45 focus:outline-none"
            />

            {themeError && <p className="mt-2 text-xs text-rose-300">{themeError}</p>}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = validateThemeJson(themeJsonDraft);
                  if (res.error || !res.theme) {
                    setThemeError(res.error || 'Unable to parse theme JSON.');
                    return;
                  }
                  onImportTheme(res.theme);
                }}
                className="rounded-md bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-200"
              >
                Apply & Save Theme
              </button>
            </div>
          </div>
        )}

        {/* Custom Folders Manager Modal */}
        {overlay.type === 'customFolders' && (
          <div>
            <h3 className="font-display text-xl font-semibold">Custom Scan Folders</h3>
            <p className="mt-1 text-xs text-slate-300/80">
              Directories scanned for <span className="font-mono-tabular">.exe</span>,{' '}
              <span className="font-mono-tabular">.lnk</span>, and{' '}
              <span className="font-mono-tabular">.url</span> shortcuts alongside Steam & Epic.
            </p>

            <div className="mt-4 max-h-44 space-y-2 overflow-y-auto pr-1">
              {customFolders.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  No custom folders configured yet.
                </p>
              ) : (
                customFolders.map((folder) => (
                  <div
                    key={folder}
                    className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-black/35 px-3 py-2"
                  >
                    <span className="font-mono-tabular truncate text-xs text-slate-200">
                      {folder}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCustomFolders(customFolders.filter((f) => f !== folder))
                      }
                      aria-label={`Remove ${folder}`}
                      className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = folderDraft.trim();
                if (!trimmed || customFolders.includes(trimmed)) return;
                onUpdateCustomFolders([...customFolders, trimmed]);
                setFolderDraft('');
              }}
            >
              <input
                type="text"
                value={folderDraft}
                onChange={(e) => setFolderDraft(e.target.value)}
                placeholder="e.g. D:\Games\GOG"
                className="font-mono-tabular flex-1 rounded-md border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-white/50 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 whitespace-nowrap shrink-0"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-white/15 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
