import { useEffect, useRef, useState } from 'react';
import { desktopBridge } from '../lib/tauriBridge';
import { SystemPerformanceMetrics } from '../types/xmb';

const INITIAL_METRICS: SystemPerformanceMetrics = {
  fps: 60,
  frameTimeMs: 16.7,
  frameHistory: Array.from({ length: 32 }, () => 16.7),
  cpuUsagePercent: 12,
  cpuTempC: 45,
  cpuClockGhz: 3.6,
  gpuUsagePercent: 16,
  gpuTempC: 42,
  vramUsedGb: 1.8,
  vramTotalGb: 12.0,
  ramUsedGb: 8.5,
  ramTotalGb: 32.0,
  powerWatts: 56,
  source: 'simulated',
};

/**
 * Live FPS / frametime loop + periodic CPU/GPU/RAM/Temp sensor polling.
 * Only runs when `active` is true (either the HUD is enabled or Quick Menu is open)
 * so zero CPU/RAF overhead is incurred while disabled.
 */
export function useSystemPerformance(
  active: boolean,
  isGameActive: boolean
): SystemPerformanceMetrics {
  const [metrics, setMetrics] = useState<SystemPerformanceMetrics>(INITIAL_METRICS);
  const frameHistoryRef = useRef<number[]>(INITIAL_METRICS.frameHistory);

  // 1. Live requestAnimationFrame FPS + Frametime sampler
  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;
    let accumMs = 0;

    const tick = (now: number) => {
      const dt = Math.max(1, Math.min(100, now - lastTime));
      lastTime = now;
      frameCount += 1;
      accumMs += dt;

      if (accumMs >= 450) {
        const avgFrameMs = accumMs / frameCount;
        const measuredFps = Math.max(1, Math.round(1000 / avgFrameMs));
        const roundedMs = Math.round(avgFrameMs * 10) / 10;

        const nextHistory = [...frameHistoryRef.current.slice(1), roundedMs];
        frameHistoryRef.current = nextHistory;

        setMetrics((prev) => ({
          ...prev,
          fps: measuredFps,
          frameTimeMs: roundedMs,
          frameHistory: nextHistory,
        }));

        frameCount = 0;
        accumMs = 0;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  // 2. Periodic hardware sensor polling (CPU/GPU temp & usage, VRAM, RAM, power)
  useEffect(() => {
    if (!active) return;

    let cancelled = false;

    const sample = async () => {
      try {
        const snap = await desktopBridge.getSystemPerformance(isGameActive);
        if (cancelled) return;
        setMetrics((prev) => ({
          ...prev,
          ...snap,
        }));
      } catch {
        // Ignore transient sensor poll failures
      }
    };

    void sample();
    const timer = window.setInterval(() => {
      void sample();
    }, 1100);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active, isGameActive]);

  return metrics;
}
