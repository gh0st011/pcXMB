import {
  Activity,
  Cpu,
  Disc3,
  ExternalLink,
  Gauge,
  Headphones,
  HeadphoneOff,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  Moon,
  Pause,
  Play,
  Power,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Sliders,
  Speaker,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DISCORD_VOICE_CHANNELS, DISPLAY_OUTPUT_PROFILES } from '../data/mockLibrary';
import {
  AudioOutputDevice,
  DiscordState,
  DisplayOutputMode,
  LocalMediaFile,
  PerformanceOverlayMode,
  ResolvedGlyphFamily,
  SuspendedTarget,
  SystemPerformanceMetrics,
  ThemeConfig,
} from '../types/xmb';
import { getOsLabels } from '../lib/platform';
import { ControllerButtonGlyph } from './Glyphs';

export type QuickMenuActionId =
  | 'exitGame'
  | 'perfToggle'
  | 'perfMode'
  | 'musicToggle'
  | 'musicNext'
  | 'musicPrev'
  | 'volume'
  | 'audioOutput'
  | 'displayMode'
  | 'discordHub'
  | 'discordMic'
  | 'discordDeafen'
  | 'discordApp'
  | 'sleep'
  | 'restart'
  | 'shutdown'
  | 'exitPcxmb';

export function getQuickMenuActionIds(hasActiveTarget: boolean): QuickMenuActionId[] {
  const list: QuickMenuActionId[] = [];
  if (hasActiveTarget) {
    list.push('exitGame');
  }
  list.push(
    'perfToggle',
    'perfMode',
    'musicToggle',
    'musicNext',
    'musicPrev',
    'volume',
    'audioOutput',
    'displayMode',
    'discordHub',
    'discordMic',
    'discordDeafen',
    'discordApp',
    'sleep',
    'restart',
    'shutdown',
    'exitPcxmb'
  );
  return list;
}

const PERF_MODE_LABELS: Record<PerformanceOverlayMode, string> = {
  fps: 'FPS Only',
  compact: 'Compact Bar',
  detailed: 'Detailed HUD',
};

interface ConsoleQuickMenuProps {
  open: boolean;
  selectedIndex: number;
  theme: ThemeConfig;
  glyphFamily: ResolvedGlyphFamily;
  activeTarget: SuspendedTarget | null;
  currentTrack: LocalMediaFile | null;
  isMusicPlaying: boolean;
  systemVolume: number;
  audioOutputs: AudioOutputDevice[];
  activeAudioOutputId: string;
  displayOutputMode: DisplayOutputMode;
  discordState: DiscordState;
  performanceEnabled: boolean;
  performanceMode: PerformanceOverlayMode;
  performanceMetrics: SystemPerformanceMetrics;
  onSelectIndex: (index: number) => void;
  onExecuteAction: (action: QuickMenuActionId) => void;
  onSetPerformanceMode: (mode: PerformanceOverlayMode) => void;
  onAdjustVolume: (delta: number) => void;
  onSelectAudioOutput: (deviceId: string) => void;
  onSelectDisplayMode: (mode: DisplayOutputMode) => void;
  onClose: () => void;
}

export function ConsoleQuickMenu({
  open,
  selectedIndex,
  theme,
  glyphFamily,
  activeTarget,
  currentTrack,
  isMusicPlaying,
  systemVolume,
  audioOutputs,
  activeAudioOutputId,
  displayOutputMode,
  discordState,
  performanceEnabled,
  performanceMode,
  performanceMetrics,
  onSelectIndex,
  onExecuteAction,
  onSetPerformanceMode,
  onAdjustVolume,
  onSelectAudioOutput,
  onSelectDisplayMode,
  onClose,
}: ConsoleQuickMenuProps) {
  if (!open) return null;

  const actionIds = getQuickMenuActionIds(Boolean(activeTarget));
  const connectedChannel =
    DISCORD_VOICE_CHANNELS.find((c) => c.id === discordState.connectedChannelId) ?? null;

  const indexOfAction = (id: QuickMenuActionId) => actionIds.indexOf(id);

  const renderRow = (
    id: QuickMenuActionId,
    label: string,
    icon: React.ReactNode,
    valueText?: string,
    tone: 'default' | 'danger' | 'accent' = 'default'
  ) => {
    const idx = indexOfAction(id);
    if (idx < 0) return null;
    const isFocused = idx === selectedIndex;

    const toneClass =
      tone === 'danger'
        ? isFocused
          ? 'bg-rose-500/25 text-white'
          : 'text-rose-200/85 hover:bg-rose-500/15'
        : tone === 'accent'
          ? isFocused
            ? 'bg-indigo-500/30 text-white'
            : 'text-indigo-200/90 hover:bg-indigo-500/15'
          : isFocused
            ? 'bg-white/18 text-white'
            : 'text-slate-200/80 hover:bg-white/8';

    return (
      <button
        key={id}
        type="button"
        onMouseEnter={() => onSelectIndex(idx)}
        onClick={() => onExecuteAction(id)}
        className={`flex w-full items-center justify-between gap-3 rounded-md px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none ${toneClass}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="shrink-0 opacity-90">{icon}</span>
          <span className="truncate text-sm font-medium">{label}</span>
        </div>
        {valueText && (
          <span className="font-mono-tabular shrink-0 text-xs text-slate-300/85">{valueText}</span>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-start bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Console Quick Menu"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[390px] flex-col border-r border-white/15 text-white shadow-2xl"
        style={{ backgroundColor: theme.panelBg }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-center gap-3">
            <ControllerButtonGlyph button="guide" family={glyphFamily} size={24} />
            <div>
              <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                Quick Menu
              </h2>
              <p className="text-[11px] text-slate-300/75">
                Performance, Audio/Display, Discord & Power
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Menu"
            className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Active Game / App Section */}
          {activeTarget && (
            <section>
              <div className="mb-2 px-1 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                Active Session
              </div>
              <div className="space-y-1">
                {renderRow(
                  'exitGame',
                  `Exit ${activeTarget.title}`,
                  <RotateCcw className="h-4 w-4" />,
                  'Close',
                  'danger'
                )}
              </div>
            </section>
          )}

          {/* Performance Overlay & Live Vitals Section */}
          <section>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                Performance Monitor
              </span>
              <span className="font-mono-tabular text-[11px] text-sky-300/90">
                {performanceEnabled ? PERF_MODE_LABELS[performanceMode] : 'Off'}
              </span>
            </div>

            {/* Live Hardware Vitals Readout */}
            <div className="mb-2.5 grid grid-cols-4 gap-1.5 rounded-md border border-white/10 bg-black/35 px-2.5 py-2.5 text-center">
              <div>
                <div className="text-[10px] text-slate-400 uppercase">FPS</div>
                <div className="font-mono-tabular mt-0.5 text-xs font-semibold text-emerald-300">
                  {performanceMetrics.fps}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-0.5 text-[10px] text-slate-400 uppercase">
                  <Cpu className="h-2.5 w-2.5" />
                  <span>CPU</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-medium text-white">
                  {Math.round(performanceMetrics.cpuTempC)}°C
                </div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-0.5 text-[10px] text-slate-400 uppercase">
                  <Gauge className="h-2.5 w-2.5" />
                  <span>GPU</span>
                </div>
                <div className="font-mono-tabular mt-0.5 text-xs font-medium text-white">
                  {Math.round(performanceMetrics.gpuTempC)}°C
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase">RAM</div>
                <div className="font-mono-tabular mt-0.5 text-xs font-medium text-slate-100">
                  {performanceMetrics.ramUsedGb.toFixed(1)}G
                </div>
              </div>
            </div>

            <div className="space-y-1">
              {renderRow(
                'perfToggle',
                'Performance Overlay',
                <Activity className={`h-4 w-4 ${performanceEnabled ? 'text-sky-300' : ''}`} />,
                performanceEnabled ? 'On' : 'Off'
              )}

              {/* Overlay Detail Level Selector */}
              <div
                onMouseEnter={() => onSelectIndex(indexOfAction('perfMode'))}
                className={`rounded-md px-3.5 py-2 transition-colors ${
                  indexOfAction('perfMode') === selectedIndex
                    ? 'bg-white/18 text-white'
                    : 'text-slate-200/80 hover:bg-white/8'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onExecuteAction('perfMode')}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <Sliders className="h-4 w-4 shrink-0 opacity-90" />
                    <span className="truncate text-sm font-medium">Overlay Detail</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    {(['fps', 'compact', 'detailed'] as PerformanceOverlayMode[]).map((m) => {
                      const active = performanceEnabled && performanceMode === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onSetPerformanceMode(m)}
                          className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                            active
                              ? 'bg-white text-slate-950'
                              : 'border border-white/15 text-slate-300 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          {m === 'fps' ? 'FPS' : m === 'compact' ? 'Bar' : 'Full'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Music Playback, Audio Output & Display Switcher Section */}
          <section>
            <div className="mb-2 px-1 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Music, Audio & Display
            </div>

            {/* Now Playing Card */}
            <div className="mb-2.5 rounded-md border border-white/10 bg-black/35 p-3.5">
              <div className="flex items-center gap-3">
                <Disc3
                  className={`h-8 w-8 shrink-0 ${
                    isMusicPlaying ? 'text-sky-300' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-white">
                    {currentTrack ? currentTrack.title : 'No Local Track Selected'}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-slate-300/75">
                    {currentTrack
                      ? `${isMusicPlaying ? 'Playing' : 'Paused'} · ${currentTrack.formatLabel} · ${currentTrack.duration}`
                      : 'Open Music to scan local audio'}
                  </div>
                </div>
              </div>

              {/* Direct Transport Buttons */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => onExecuteAction('musicPrev')}
                  aria-label="Previous track"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExecuteAction('musicToggle')}
                  aria-label={isMusicPlaying ? 'Pause music' : 'Play music'}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded bg-white/15 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                >
                  {isMusicPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onExecuteAction('musicNext')}
                  aria-label="Next track"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  <span>Next</span>
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              {renderRow(
                'musicToggle',
                isMusicPlaying ? 'Pause Music' : 'Play Music',
                isMusicPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />,
                isMusicPlaying ? 'Playing' : 'Paused'
              )}
              {renderRow('musicNext', 'Next Track', <SkipForward className="h-4 w-4" />)}
              {renderRow('musicPrev', 'Previous Track', <SkipBack className="h-4 w-4" />)}

              {/* Volume row with inline +/- step */}
              <div
                onMouseEnter={() => onSelectIndex(indexOfAction('volume'))}
                className={`flex items-center justify-between gap-2 rounded-md px-3.5 py-2 transition-colors ${
                  indexOfAction('volume') === selectedIndex
                    ? 'bg-white/18 text-white'
                    : 'text-slate-200/80 hover:bg-white/8'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onExecuteAction('volume')}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  {systemVolume === 0 ? (
                    <VolumeX className="h-4 w-4 shrink-0" />
                  ) : (
                    <Volume2 className="h-4 w-4 shrink-0" />
                  )}
                  <span className="truncate text-sm font-medium">Master Volume</span>
                </button>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdjustVolume(-10)}
                    aria-label="Decrease volume"
                    className="rounded border border-white/15 px-2 py-0.5 text-xs hover:bg-white/15"
                  >
                    −
                  </button>
                  <span className="font-mono-tabular w-9 text-center text-xs font-medium">
                    {systemVolume}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onAdjustVolume(10)}
                    aria-label="Increase volume"
                    className="rounded border border-white/15 px-2 py-0.5 text-xs hover:bg-white/15"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Quick Audio Output Device Switcher */}
              {(() => {
                const activeAudio =
                  audioOutputs.find((d) => d.id === activeAudioOutputId) ?? audioOutputs[0];
                const audioIdx = indexOfAction('audioOutput');
                return (
                  <div
                    onMouseEnter={() => onSelectIndex(audioIdx)}
                    className={`rounded-md px-3.5 py-2.5 transition-colors ${
                      audioIdx === selectedIndex
                        ? 'bg-white/18 text-white'
                        : 'text-slate-200/80 hover:bg-white/8'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onExecuteAction('audioOutput')}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {activeAudio?.kind === 'headset' ? (
                          <Headphones className="h-4 w-4 shrink-0 text-sky-300" />
                        ) : activeAudio?.kind === 'hdmi-tv' ? (
                          <Tv className="h-4 w-4 shrink-0 text-sky-300" />
                        ) : (
                          <Speaker className="h-4 w-4 shrink-0 text-sky-300" />
                        )}
                        <span className="truncate text-sm font-medium">Audio Output</span>
                      </div>
                      <span className="max-w-[140px] truncate text-xs text-sky-200">
                        {activeAudio?.name ?? 'Default'}
                      </span>
                    </button>
                    <div className="mt-2 flex flex-wrap gap-1.5 pl-7">
                      {audioOutputs.map((dev) => {
                        const isSelected = dev.id === activeAudioOutputId;
                        const shortLabel =
                          dev.kind === 'headset'
                            ? 'Headset'
                            : dev.kind === 'hdmi-tv'
                              ? 'TV HDMI'
                              : dev.kind === 'usb-dac'
                                ? 'USB DAC'
                                : 'Speakers';
                        return (
                          <button
                            key={dev.id}
                            type="button"
                            onClick={() => onSelectAudioOutput(dev.id)}
                            className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              isSelected
                                ? 'bg-white text-slate-950'
                                : 'border border-white/15 text-slate-300 hover:bg-white/15 hover:text-white'
                            }`}
                          >
                            {shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Quick Display Projection Switcher */}
              {(() => {
                const activeDisplay =
                  DISPLAY_OUTPUT_PROFILES.find((p) => p.id === displayOutputMode) ??
                  DISPLAY_OUTPUT_PROFILES[0];
                const dispIdx = indexOfAction('displayMode');
                return (
                  <div
                    onMouseEnter={() => onSelectIndex(dispIdx)}
                    className={`rounded-md px-3.5 py-2.5 transition-colors ${
                      dispIdx === selectedIndex
                        ? 'bg-white/18 text-white'
                        : 'text-slate-200/80 hover:bg-white/8'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onExecuteAction('displayMode')}
                      className="flex w-full items-center justify-between gap-2 text-left"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Monitor className="h-4 w-4 shrink-0 opacity-90" />
                        <span className="truncate text-sm font-medium">Display Output</span>
                      </div>
                      <span className="truncate text-xs text-slate-300/90">
                        {activeDisplay.label}
                      </span>
                    </button>
                    <div className="mt-2 flex flex-wrap gap-1.5 pl-7">
                      {DISPLAY_OUTPUT_PROFILES.map((profile) => {
                        const isSelected = profile.id === displayOutputMode;
                        return (
                          <button
                            key={profile.id}
                            type="button"
                            onClick={() => onSelectDisplayMode(profile.id)}
                            className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                              isSelected
                                ? 'bg-white text-slate-950'
                                : 'border border-white/15 text-slate-300 hover:bg-white/15 hover:text-white'
                            }`}
                          >
                            {profile.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>

          {/* Discord Section */}
          <section>
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
                Discord
              </span>
              <span className="text-[11px] text-indigo-300/90">
                {connectedChannel ? `In ${connectedChannel.channelName}` : 'Ready'}
              </span>
            </div>
            <div className="space-y-1">
              {renderRow(
                'discordHub',
                'Voice Channels & Friends',
                <MessageSquare className="h-4 w-4" />,
                connectedChannel ? connectedChannel.channelName : 'Open',
                'accent'
              )}
              {renderRow(
                'discordMic',
                discordState.micMuted ? 'Unmute Microphone' : 'Mute Microphone',
                discordState.micMuted ? (
                  <MicOff className="h-4 w-4 text-rose-300" />
                ) : (
                  <Mic className="h-4 w-4" />
                ),
                discordState.micMuted ? 'Muted' : 'Live'
              )}
              {renderRow(
                'discordDeafen',
                discordState.deafened ? 'Undeafen Audio' : 'Deafen Audio',
                discordState.deafened ? (
                  <HeadphoneOff className="h-4 w-4 text-rose-300" />
                ) : (
                  <Headphones className="h-4 w-4" />
                ),
                discordState.deafened ? 'Deafened' : 'On'
              )}
              {renderRow(
                'discordApp',
                'Launch Discord Desktop',
                <ExternalLink className="h-4 w-4" />,
                'App'
              )}
            </div>
          </section>

          {/* System & Power Section */}
          <section>
            <div className="mb-2 px-1 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              Power & System
            </div>
            <div className="space-y-1">
              {renderRow('sleep', 'Put PC to Sleep', <Moon className="h-4 w-4" />)}
              {renderRow('restart', 'Restart System', <RotateCw className="h-4 w-4" />)}
              {renderRow(
                'shutdown',
                'Shut Down System',
                <Power className="h-4 w-4" />,
                undefined,
                'danger'
              )}
              {renderRow(
                'exitPcxmb',
                getOsLabels().exitDesktopLabel,
                <LogOut className="h-4 w-4" />
              )}
            </div>
          </section>
        </div>

        {/* Footer Legend */}
        <div className="flex items-center justify-between border-t border-white/10 px-6 py-3.5 text-xs text-slate-300/80">
          <div className="flex items-center gap-2">
            <ControllerButtonGlyph button="confirm" family={glyphFamily} size={18} />
            <span>Select</span>
          </div>
          <div className="flex items-center gap-2">
            <ControllerButtonGlyph button="back" family={glyphFamily} size={18} />
            <span>Close</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
