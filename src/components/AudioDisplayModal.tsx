import { Check, Headphones, Monitor, Speaker, Tv, Volume2, X } from 'lucide-react';
import { DISPLAY_OUTPUT_PROFILES } from '../data/mockLibrary';
import { getOsLabels } from '../lib/platform';
import { AudioOutputDevice, DisplayOutputMode, ThemeConfig } from '../types/xmb';

interface AudioDisplayModalProps {
  open: boolean;
  theme: ThemeConfig;
  systemVolume: number;
  audioOutputs: AudioOutputDevice[];
  activeAudioOutputId: string;
  displayOutputMode: DisplayOutputMode;
  onAdjustVolume: (delta: number) => void;
  onSelectAudioOutput: (deviceId: string) => void;
  onSelectDisplayMode: (mode: DisplayOutputMode) => void;
  onClose: () => void;
}

export function AudioDisplayModal({
  open,
  theme,
  systemVolume,
  audioOutputs,
  activeAudioOutputId,
  displayOutputMode,
  onAdjustVolume,
  onSelectAudioOutput,
  onSelectDisplayMode,
  onClose,
}: AudioDisplayModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Audio & Display Output Switcher"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-lg border border-white/15 p-7 text-white shadow-2xl"
        style={{ backgroundColor: theme.panelBg }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-5 w-5 text-sky-300" />
            <div>
              <h3 className="font-display text-xl font-semibold">Audio & Display Switcher</h3>
              <p className="text-xs text-slate-300/75">
                Switch {getOsLabels().osName} sound outputs and TV/monitor projection without alt-tabbing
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

        {/* Master Volume */}
        <div className="mt-5 rounded-md border border-white/12 bg-black/35 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-wider text-slate-300 uppercase">
              Master Volume
            </span>
            <span className="font-mono-tabular text-sm font-semibold text-white">
              {systemVolume}%
            </span>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onAdjustVolume(-10)}
              className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              −10%
            </button>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full bg-white transition-all duration-150"
                style={{ width: `${systemVolume}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => onAdjustVolume(10)}
              className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
            >
              +10%
            </button>
          </div>
        </div>

        {/* System Audio Outputs */}
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            {getOsLabels().osName} Audio Output Device
          </div>
          <div className="space-y-2">
            {audioOutputs.map((dev) => {
              const selected = dev.id === activeAudioOutputId;
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => onSelectAudioOutput(dev.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'border-white/40 bg-white/14'
                      : 'border-white/10 bg-black/30 hover:bg-white/10'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {dev.kind === 'headset' ? (
                      <Headphones className="h-4 w-4 shrink-0 text-sky-300" />
                    ) : dev.kind === 'hdmi-tv' ? (
                      <Tv className="h-4 w-4 shrink-0 text-sky-300" />
                    ) : (
                      <Speaker className="h-4 w-4 shrink-0 text-sky-300" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{dev.name}</div>
                      <div className="truncate text-xs text-slate-300/70">{dev.subtitle}</div>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 shrink-0 text-emerald-300" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Display Output Projection */}
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            <Monitor className="h-3.5 w-3.5" />
            <span>Display Projection Mode</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DISPLAY_OUTPUT_PROFILES.map((profile) => {
              const selected = profile.id === displayOutputMode;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => onSelectDisplayMode(profile.id)}
                  className={`rounded-md border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'border-white/40 bg-white/14 text-white'
                      : 'border-white/10 bg-black/30 text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-semibold">{profile.label}</div>
                  <div className="mt-0.5 text-[11px] text-slate-300/70">{profile.subtitle}</div>
                </button>
              );
            })}
          </div>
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
    </div>
  );
}
