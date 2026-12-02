import { Activity, Cpu, Flame, Gauge, MemoryStick, Zap } from 'lucide-react';
import { getOsLabels } from '../lib/platform';
import {
  PerformanceOverlayMode,
  SystemPerformanceMetrics,
  ThemeConfig,
} from '../types/xmb';

interface PerformanceHudProps {
  visible: boolean;
  mode: PerformanceOverlayMode;
  metrics: SystemPerformanceMetrics;
  theme: ThemeConfig;
}

function getTempColorClass(tempC: number): string {
  if (tempC >= 86) return 'text-rose-400';
  if (tempC >= 74) return 'text-amber-300';
  return 'text-emerald-300';
}

function getFpsColorClass(fps: number): string {
  if (fps < 30) return 'text-rose-400';
  if (fps < 52) return 'text-amber-300';
  return 'text-emerald-300';
}

function FrametimeSparkline({ history }: { history: number[] }) {
  if (history.length < 2) return null;
  const width = 160;
  const height = 28;
  const maxMs = Math.max(33.3, ...history);
  const minMs = 0;
  const range = Math.max(1, maxMs - minMs);

  const points = history
    .map((ms, idx) => {
      const x = (idx / (history.length - 1)) * width;
      const clamped = Math.min(maxMs, Math.max(minMs, ms));
      const y = height - ((clamped - minMs) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // 16.6ms (60 FPS) reference guideline
  const ref60Y = height - ((16.6 - minMs) / range) * (height - 4) - 2;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      aria-hidden="true"
    >
      <line
        x1={0}
        y1={ref60Y}
        x2={width}
        y2={ref60Y}
        stroke="rgba(255,255,255,0.16)"
        strokeDasharray="2 3"
        strokeWidth={1}
      />
      <polyline
        fill="none"
        stroke="#38BDF8"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export function PerformanceHud({ visible, mode, metrics, theme }: PerformanceHudProps) {
  if (!visible) return null;

  const cpuTempClass = getTempColorClass(metrics.cpuTempC);
  const gpuTempClass = getTempColorClass(metrics.gpuTempC);
  const fpsClass = getFpsColorClass(metrics.fps);

  // Mode 1: Minimalist FPS + Frametime Counter
  if (mode === 'fps') {
    return (
      <div
        role="status"
        aria-label="FPS Counter"
        className="pointer-events-none fixed top-5 left-6 z-[52] flex items-baseline gap-2.5 rounded-md border border-white/15 px-3.5 py-2 backdrop-blur-md select-none"
        style={{ backgroundColor: theme.panelBg }}
      >
        <span className={`font-mono-tabular text-lg font-semibold leading-none ${fpsClass}`}>
          {metrics.fps}
        </span>
        <span className="text-[11px] font-medium tracking-wider text-slate-300/80 uppercase">
          FPS
        </span>
        <span className="text-white/20">·</span>
        <span className="font-mono-tabular text-xs text-slate-200/85">
          {metrics.frameTimeMs.toFixed(1)} ms
        </span>
      </div>
    );
  }

  // Mode 2: Compact Horizontal Console Bar (FPS, CPU Temp/%, GPU Temp/%, RAM)
  if (mode === 'compact') {
    return (
      <div
        role="status"
        aria-label="System Performance Bar"
        className="pointer-events-none fixed top-5 left-6 z-[52] flex flex-wrap items-center gap-4 rounded-md border border-white/15 px-4 py-2 text-xs backdrop-blur-md select-none"
        style={{ backgroundColor: theme.panelBg }}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            FPS
          </span>
          <span className={`font-mono-tabular text-sm font-semibold ${fpsClass}`}>
            {metrics.fps}
          </span>
          <span className="font-mono-tabular text-[11px] text-slate-300/75">
            ({metrics.frameTimeMs.toFixed(1)}ms)
          </span>
        </div>

        <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            CPU
          </span>
          <span className="font-mono-tabular text-white">{Math.round(metrics.cpuUsagePercent)}%</span>
          <span className={`font-mono-tabular font-medium ${cpuTempClass}`}>
            {Math.round(metrics.cpuTempC)}°C
          </span>
        </div>

        <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            GPU
          </span>
          <span className="font-mono-tabular text-white">{Math.round(metrics.gpuUsagePercent)}%</span>
          <span className={`font-mono-tabular font-medium ${gpuTempClass}`}>
            {Math.round(metrics.gpuTempC)}°C
          </span>
        </div>

        <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            RAM
          </span>
          <span className="font-mono-tabular text-slate-100">
            {metrics.ramUsedGb.toFixed(1)}
            <span className="text-slate-400">/{Math.round(metrics.ramTotalGb)}G</span>
          </span>
        </div>
      </div>
    );
  }

  // Mode 3: Detailed SteamOS-style Console Telemetry HUD
  const ramPct = Math.min(100, (metrics.ramUsedGb / Math.max(1, metrics.ramTotalGb)) * 100);
  const vramPct = Math.min(100, (metrics.vramUsedGb / Math.max(1, metrics.vramTotalGb)) * 100);

  return (
    <div
      role="status"
      aria-label="Detailed System Performance Overlay"
      className="pointer-events-none fixed top-5 left-6 z-[52] w-[264px] rounded-md border border-white/15 p-3.5 text-white shadow-xl backdrop-blur-md select-none"
      style={{ backgroundColor: theme.panelBg }}
    >
      {/* Header: FPS + Frametime */}
      <div className="flex items-baseline justify-between border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-sky-300" />
          <span className={`font-mono-tabular text-xl font-semibold leading-none ${fpsClass}`}>
            {metrics.fps}
          </span>
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            FPS
          </span>
        </div>
        <div className="font-mono-tabular text-xs text-slate-200/85">
          {metrics.frameTimeMs.toFixed(1)} ms
        </div>
      </div>

      {/* Live Frametime Graph */}
      <div className="mt-2 border-b border-white/10 pb-2.5">
        <FrametimeSparkline history={metrics.frameHistory} />
      </div>

      {/* Hardware Rows */}
      <div className="mt-2.5 space-y-2.5 text-xs">
        {/* CPU */}
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Cpu className="h-3.5 w-3.5 text-sky-300/90" />
              <span className="text-[11px] font-medium">CPU</span>
              <span className="font-mono-tabular text-[10px] text-slate-400">
                {metrics.cpuClockGhz.toFixed(2)} GHz
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular">
              <span className="text-white">{Math.round(metrics.cpuUsagePercent)}%</span>
              <span className={`flex items-center gap-0.5 font-medium ${cpuTempClass}`}>
                <Flame className="h-3 w-3" />
                {Math.round(metrics.cpuTempC)}°C
              </span>
            </div>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-sky-400 transition-all duration-300"
              style={{ width: `${Math.min(100, metrics.cpuUsagePercent)}%` }}
            />
          </div>
        </div>

        {/* GPU */}
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Gauge className="h-3.5 w-3.5 text-indigo-300/90" />
              <span className="text-[11px] font-medium">GPU</span>
              <span className="font-mono-tabular text-[10px] text-slate-400">
                {metrics.vramUsedGb.toFixed(1)}/{Math.round(metrics.vramTotalGb)}G VRAM
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular">
              <span className="text-white">{Math.round(metrics.gpuUsagePercent)}%</span>
              <span className={`flex items-center gap-0.5 font-medium ${gpuTempClass}`}>
                <Flame className="h-3 w-3" />
                {Math.round(metrics.gpuTempC)}°C
              </span>
            </div>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-indigo-400 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(metrics.gpuUsagePercent, vramPct * 0.5))}%` }}
            />
          </div>
        </div>

        {/* RAM & System Power */}
        <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2">
          <div>
            <div className="flex items-center gap-1 text-[10px] text-slate-400 uppercase">
              <MemoryStick className="h-3 w-3" />
              <span>RAM</span>
            </div>
            <div className="font-mono-tabular mt-0.5 text-xs text-slate-100">
              {metrics.ramUsedGb.toFixed(1)} / {Math.round(metrics.ramTotalGb)} GB
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-emerald-400/90 transition-all duration-300"
                style={{ width: `${ramPct}%` }}
              />
            </div>
          </div>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-[10px] text-slate-400 uppercase">
              <Zap className="h-3 w-3 text-amber-300/90" />
              <span>Power</span>
            </div>
            <div className="font-mono-tabular mt-0.5 text-xs text-slate-100">
              {Math.round(metrics.powerWatts)} W
            </div>
            <div className="mt-1 text-[10px] text-slate-400">
              {metrics.source === 'native' ? getOsLabels().sensorsLabel : 'Live Telemetry'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
