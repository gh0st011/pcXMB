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
import { AudioOutputDevice, GamepadConnectionState, ResolvedGlyphFamily } from '../types/xmb';

interface TopStatusBarProps {
  gamepad: GamepadConnectionState;
  resolvedGlyph: ResolvedGlyphFamily;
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
}: {
  family: ResolvedGlyphFamily;
  connected: boolean;
}) {
  const opacityClass = connected ? 'text-white/95' : 'text-white/75';

  if (family === 'xbox') {
    // Xbox Wireless Controller silhouette (asymmetric sticks + center guide orb)
    return (
      <svg
        width="26"
        height="18"
        viewBox="0 0 32 22"
        fill="none"
        className={`shrink-0 ${opacityClass}`}
        aria-hidden="true"
      >
        <path
          d="M9.5 4.2C7.2 4.2 5.4 5.9 4.5 8.4L2.6 14.5C2 16.5 3.1 18.6 5 19C6.6 19.3 8 18.2 9.1 16.4L10.8 13.8H21.2L22.9 16.4C24 18.2 25.4 19.3 27 19C28.9 18.6 30 16.5 29.4 14.5L27.5 8.4C26.6 5.9 24.8 4.2 22.5 4.2C20.5 4.2 19.2 5 16 5C12.8 5 11.5 4.2 9.5 4.2Z"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
          fill="currentColor"
          fillOpacity="0.14"
        />
        {/* Center Xbox Guide Orb */}
        <circle cx="16" cy="8" r="1.65" fill="currentColor" />
        {/* Upper-left thumbstick */}
        <circle cx="9.6" cy="9.2" r="1.8" stroke="currentColor" strokeWidth="1.35" />
        {/* Lower-left D-pad */}
        <path d="M12.4 11.5V13.9M11.2 12.7H13.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        {/* Lower-right thumbstick */}
        <circle cx="19.6" cy="12.4" r="1.6" stroke="currentColor" strokeWidth="1.3" />
        {/* Right ABXY cluster */}
        <circle cx="23.2" cy="7.6" r="0.85" fill="currentColor" />
        <circle cx="24.9" cy="9.2" r="0.85" fill="currentColor" />
        <circle cx="23.2" cy="10.8" r="0.85" fill="currentColor" />
        <circle cx="21.5" cy="9.2" r="0.85" fill="currentColor" />
      </svg>
    );
  }

  if (family === '8bit') {
    // 8BitDo / Retro dogbone controller silhouette (cross D-pad + diagonal Select/Start + 4 face buttons)
    return (
      <svg
        width="26"
        height="18"
        viewBox="0 0 32 22"
        fill="none"
        className={`shrink-0 ${opacityClass}`}
        aria-hidden="true"
      >
        <path
          d="M9.5 5H22.5C26.1 5 29 7.9 29 11.5C29 15.1 26.1 18 22.5 18C20.4 18 18.8 16.9 17.8 15.8H14.2C13.2 16.9 11.6 18 9.5 18C5.9 18 3 15.1 3 11.5C3 7.9 5.9 5 9.5 5Z"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinejoin="round"
          fill="currentColor"
          fillOpacity="0.14"
        />
        {/* Classic Cross D-Pad */}
        <path
          d="M9.2 8.7V14.3M6.4 11.5H12"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
        {/* Diagonal Select / Start pills */}
        <path
          d="M14.1 12.9L15.3 11.4M16.9 12.9L18.1 11.4"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
        {/* Right 4-button diamond */}
        <circle cx="23.2" cy="8.9" r="1.05" fill="currentColor" />
        <circle cx="25.6" cy="11.3" r="1.05" fill="currentColor" />
        <circle cx="23.2" cy="13.7" r="1.05" fill="currentColor" />
        <circle cx="20.8" cy="11.3" r="1.05" fill="currentColor" />
      </svg>
    );
  }

  // PlayStation DualSense / DualShock silhouette (touchpad + symmetrical twin bottom sticks + tapered handles)
  return (
    <svg
      width="26"
      height="18"
      viewBox="0 0 32 22"
      fill="none"
      className={`shrink-0 ${opacityClass}`}
      aria-hidden="true"
    >
      <path
        d="M9.6 4.4H22.4C24.5 4.4 26.2 5.9 27 8.2L29.1 14.9C29.7 16.9 28.4 18.9 26.4 19C24.7 19.1 23.4 17.8 22.3 15.6L21.3 13.7H10.7L9.7 15.6C8.6 17.8 7.3 19.1 5.6 19C3.6 18.9 2.3 16.9 2.9 14.9L5 8.2C5.8 5.9 7.5 4.4 9.6 4.4Z"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.14"
      />
      {/* DualSense / DualShock Center Touchpad */}
      <rect
        x="12.6"
        y="4.8"
        width="6.8"
        height="4.2"
        rx="0.9"
        stroke="currentColor"
        strokeWidth="1.1"
        fill="currentColor"
        fillOpacity="0.18"
      />
      {/* Symmetrical Twin Analog Sticks */}
      <circle cx="12.5" cy="12" r="1.65" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="19.5" cy="12" r="1.65" stroke="currentColor" strokeWidth="1.3" />
      {/* Left D-pad */}
      <path d="M8.3 7.5V10.5M6.8 9H9.8" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      {/* Right PlayStation Shape Cluster */}
      <circle cx="23.7" cy="7.4" r="0.8" fill="currentColor" />
      <circle cx="25.3" cy="9" r="0.8" fill="currentColor" />
      <circle cx="23.7" cy="10.6" r="0.8" fill="currentColor" />
      <circle cx="22.1" cy="9" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function TopStatusBar({
  gamepad,
  resolvedGlyph,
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
            <DetectedControllerIcon family={resolvedGlyph} connected={gamepad.connected} />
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
