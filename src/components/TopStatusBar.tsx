import { useEffect, useState } from 'react';
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Bluetooth,
  Headphones,
  Speaker,
  Tv,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  AudioOutputDevice,
  ControllerIconStyle,
  GamepadConnectionState,
  ResolvedGlyphFamily,
} from '../types/xmb';
import { ControllerAssetIcon, resolveControllerAssetFromName } from './Glyphs';

interface TopStatusBarProps {
  gamepad: GamepadConnectionState;
  resolvedGlyph: ResolvedGlyphFamily;
  controllerIconStyle: ControllerIconStyle;
  audioMuted: boolean;
  connectedWifiSsid: string | null;
  bluetoothEnabled: boolean;
  controllerBatteryPercent: number | null;
  activeAudioOutput?: AudioOutputDevice | null;
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function DetectedControllerIcon({
  family,
  connected,
  gamepadName,
  iconStyle,
}: {
  family: ResolvedGlyphFamily;
  connected: boolean;
  gamepadName: string;
  iconStyle: ControllerIconStyle;
}) {
  const opacityClass = connected ? 'text-white/95' : 'text-white/75';
  const icon = resolveControllerAssetFromName(connected ? gamepadName : '', family);

  return (
    <ControllerAssetIcon
      icon={icon}
      style={iconStyle}
      className={`h-[20px] w-[26px] ${opacityClass}`}
    />
  );
}

export function TopStatusBar({
  gamepad,
  resolvedGlyph,
  controllerIconStyle,
  audioMuted,
  connectedWifiSsid,
  bluetoothEnabled,
  controllerBatteryPercent,
  activeAudioOutput,
}: TopStatusBarProps) {
  const [now, setNow] = useState(() => new Date());
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [batteryCharging, setBatteryCharging] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let batteryObj: BatteryManagerLike | null = null;
    const updateBattery = () => {
      if (batteryObj) {
        setBatteryLevel(Math.round(batteryObj.level * 100));
        setBatteryCharging(Boolean(batteryObj.charging));
      }
    };

    const navWithBattery = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (navWithBattery.getBattery) {
      navWithBattery
        .getBattery()
        .then((b) => {
          batteryObj = b;
          updateBattery();
          b.addEventListener?.('levelchange', updateBattery);
          b.addEventListener?.('chargingchange', updateBattery);
        })
        .catch(() => {});
    }

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      batteryObj?.removeEventListener?.('levelchange', updateBattery);
      batteryObj?.removeEventListener?.('chargingchange', updateBattery);
    };
  }, []);

  const dateText = now.toLocaleDateString(undefined, {
    month: 'numeric',
    day: 'numeric',
  });
  const timeText = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const controllerTooltip = gamepad.connected
    ? `${gamepad.name}${controllerBatteryPercent !== null ? ` (${controllerBatteryPercent}%)` : ''}`
    : `${
        resolvedGlyph === 'playstation'
          ? 'PlayStation'
          : resolvedGlyph === '8bit'
            ? '8Bit / Retro'
            : 'Xbox'
      } Controller${controllerBatteryPercent !== null ? ` (${controllerBatteryPercent}%)` : ''}`;

  const wifiConnected = online && Boolean(connectedWifiSsid);

  const renderAudioOutputIcon = () => {
    if (audioMuted) {
      return <VolumeX className="h-3.5 w-3.5 text-slate-300/80" aria-label="Muted" />;
    }
    if (!activeAudioOutput) return null;
    if (activeAudioOutput.kind === 'headset') {
      return <Headphones className="h-3.5 w-3.5 text-white/85" aria-label={activeAudioOutput.name} />;
    }
    if (activeAudioOutput.kind === 'hdmi-tv') {
      return <Tv className="h-3.5 w-3.5 text-white/85" aria-label={activeAudioOutput.name} />;
    }
    return <Speaker className="h-3.5 w-3.5 text-white/85" aria-label={activeAudioOutput.name} />;
  };

  const renderSystemBatteryIcon = () => {
    if (batteryCharging) return <BatteryCharging className="h-4 w-4 text-emerald-300" />;
    if (batteryLevel !== null && batteryLevel < 25) return <BatteryLow className="h-4 w-4 text-amber-300" />;
    if (batteryLevel !== null && batteryLevel < 65) return <BatteryMedium className="h-4 w-4" />;
    return <BatteryFull className="h-4 w-4" />;
  };

  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex items-start justify-between px-10 pt-7 lg:px-14">
      <div className="font-display text-sm font-medium tracking-wider text-white/70 xmb-text-shadow">
        pcXMB
      </div>

      <div className="flex flex-col items-end">
        <div className="flex items-center gap-3.5 text-sm text-white/90 xmb-text-shadow">
          {/* Detected Controller Icon + Battery Level */}
          <div
            className="flex items-center gap-1.5 text-xs text-slate-200/90"
            title={controllerTooltip}
            aria-label={controllerTooltip}
          >
            <DetectedControllerIcon
              family={resolvedGlyph}
              connected={gamepad.connected}
              gamepadName={gamepad.name}
              iconStyle={controllerIconStyle}
            />
            {controllerBatteryPercent !== null && (
              <span className="font-mono-tabular text-[11px] text-emerald-300/90">
                {controllerBatteryPercent}%
              </span>
            )}
          </div>

          <span className="text-white/25" aria-hidden="true">
            |
          </span>

          {/* Audio Output / Mute Cue */}
          {renderAudioOutputIcon()}

          {/* Bluetooth indicator */}
          {bluetoothEnabled && (
            <Bluetooth className="h-3.5 w-3.5 text-white/80" aria-label="Bluetooth Enabled" />
          )}

          {/* Wi-Fi / Network indicator */}
          <div className="flex items-center gap-1.5 text-xs text-white/85">
            {wifiConnected ? (
              <Wifi className="h-4 w-4 text-white/90" aria-label="Wi-Fi Connected" />
            ) : (
              <WifiOff className="h-4 w-4 text-amber-300/90" aria-label="Wi-Fi Disconnected" />
            )}
            {connectedWifiSsid && (
              <span className="hidden max-w-[110px] truncate text-[11px] text-white/75 sm:inline">
                {connectedWifiSsid}
              </span>
            )}
          </div>

          {/* System Battery indicator (Laptop / Handheld / Desktop AC) */}
          <div
            className="flex items-center gap-1 text-xs text-white/85"
            title={
              batteryLevel !== null
                ? `System Battery: ${batteryLevel}%${batteryCharging ? ' (Charging)' : ''}`
                : 'System Power: AC Connected'
            }
          >
            {renderSystemBatteryIcon()}
            <span className="font-mono-tabular text-[11px]">
              {batteryLevel !== null ? `${batteryLevel}%` : 'AC'}
            </span>
          </div>

          <span className="text-white/25" aria-hidden="true">
            |
          </span>

          {/* System Clock */}
          <div className="font-mono-tabular flex items-center gap-2.5 text-sm font-medium tracking-tight text-white">
            <span className="text-white/75">{dateText}</span>
            <span>{timeText}</span>
          </div>
        </div>

        <div className="mt-2.5 h-px w-[460px] max-w-[84vw] bg-gradient-to-l from-white/55 via-white/25 to-transparent" />
      </div>
    </header>
  );
}
