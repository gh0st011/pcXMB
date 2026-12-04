import { useEffect, useRef, useState } from 'react';
import { ThemeConfig } from '../types/xmb';

interface XmbWaveCanvasProps {
  theme: ThemeConfig;
  isPaused: boolean;
}

function hexToRgbVec(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERTEX_SHADER = `#version 300 es
precision highp float;
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// Authentic PlayStation 3 XMB silk-ribbon wave shader with subtle drifting sparkles
const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_sparkleDensity;
uniform vec3 u_bgDeep;
uniform vec3 u_bgMid;
uniform vec3 u_bgHorizon;
uniform vec3 u_ribbonPrimary;
uniform vec3 u_ribbonSecondary;
uniform vec3 u_sparkleTint;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

// Evaluates a single flowing PS3 translucent silk ribbon
vec2 silkRibbon(vec2 uv, float t, float freq, float phase, float yOffset, float amp, float width) {
  float waveA = sin(uv.x * freq + t * 0.55 + phase) * amp;
  float waveB = sin(uv.x * (freq * 0.58) - t * 0.34 + phase * 1.7) * (amp * 0.62);
  float waveC = cos(uv.x * (freq * 1.45) + t * 0.22 - phase) * (amp * 0.22);

  float centerY = yOffset + waveA + waveB + waveC;
  float dist = uv.y - centerY;

  // Dynamic ribbon twist thickness along horizontal span
  float twist = 0.65 + 0.35 * sin(uv.x * 2.1 - t * 0.4 + phase);
  float halfW = width * twist;

  // Soft translucent silk body
  float body = exp(-pow(dist / max(halfW, 0.001), 2.0) * 1.65);

  // Crisp bright PS3 silk fold edge (upper rim)
  float upperEdge = exp(-pow((dist - halfW * 0.38) / (halfW * 0.16), 2.0));
  float lowerEdge = exp(-pow((dist + halfW * 0.42) / (halfW * 0.22), 2.0)) * 0.45;

  return vec2(body, upperEdge + lowerEdge);
}

// Procedural subtle drifting sparkles (PS3 XMB ambient dust)
float sparkles(vec2 uv, float t, float density) {
  if (density <= 0.01) return 0.0;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  float acc = 0.0;
  // Two depth layers of subtle floating glints
  for (int layer = 0; layer < 2; layer++) {
    float scale = layer == 0 ? 11.0 : 18.0;
    float speed = layer == 0 ? 0.045 : 0.028;
    vec2 drift = vec2(-t * speed, -t * (speed * 0.35));
    vec2 gridUv = (p + drift) * scale;
    vec2 cell = floor(gridUv);
    vec2 local = fract(gridUv) - 0.5;

    float rnd = hash21(cell + float(layer) * 41.3);
    if (rnd > (1.0 - 0.24 * density)) {
      vec2 offset = vec2(hash21(cell + 13.7), hash21(cell + 79.1)) - 0.5;
      offset *= 0.62;
      float d = length(local - offset);

      // Gentle vertical band weighting so sparkles concentrate near the ribbon wake
      float band = exp(-pow((uv.y - 0.47) / 0.34, 2.0));
      float twinkle = 0.45 + 0.55 * sin(t * (1.4 + rnd * 2.6) + rnd * 18.0);
      float dotGlow = smoothstep(0.085, 0.0, d) * twinkle * band;
      acc += dotGlow * (layer == 0 ? 0.55 : 0.35);
    }
  }
  return acc;
}

void main() {
  vec2 uv = v_uv;
  float t = u_time;

  // Classic PS3 vertical studio backdrop gradient with gentle radial bloom
  float vGrad = smoothstep(0.0, 0.58, uv.y);
  float topGrad = smoothstep(0.42, 1.0, uv.y);
  vec3 bg = mix(u_bgDeep, u_bgMid, vGrad);
  bg = mix(bg, u_bgHorizon, sin(uv.y * 3.14159) * 0.45 * (1.0 - topGrad * 0.5));

  // Subtle horizontal luminance sweep
  float radialGlow = exp(-pow(length((uv - vec2(0.58, 0.46)) * vec2(0.85, 1.35)), 2.0) * 1.45);
  bg += u_bgHorizon * radialGlow * 0.24;

  // 4 overlapping translucent PS3 silk ribbons
  vec2 r1 = silkRibbon(uv, t * 0.92, 3.1, 0.4, 0.46, 0.085, 0.145);
  vec2 r2 = silkRibbon(uv, t * 0.78, 2.5, 2.1, 0.43, 0.105, 0.175);
  vec2 r3 = silkRibbon(uv, t * 1.08, 3.8, 4.3, 0.49, 0.068, 0.105);
  vec2 r4 = silkRibbon(uv, t * 0.66, 2.1, 5.5, 0.41, 0.115, 0.205);

  vec3 color = bg;

  // Soft silk translucency blending
  color += u_ribbonPrimary * r4.x * 0.16;
  color += u_ribbonSecondary * r4.y * 0.14;

  color += u_ribbonPrimary * r2.x * 0.22;
  color += u_ribbonSecondary * r2.y * 0.24;

  color += u_ribbonPrimary * r1.x * 0.26;
  color += u_ribbonSecondary * r1.y * 0.34;

  color += u_ribbonSecondary * r3.x * 0.14;
  color += u_ribbonSecondary * r3.y * 0.30;

  // Subtle ambient sparkles drifting through the silk wave
  float sp = sparkles(uv, t, u_sparkleDensity);
  color += u_sparkleTint * sp * 0.75;

  // Subtle cinematic edge vignette for high UI contrast
  float vignette = smoothstep(1.35, 0.28, length((uv - 0.5) * vec2(1.1, 1.0)));
  color *= mix(0.62, 1.0, vignette);

  outColor = vec4(color, 1.0);
}
`;

// Star Wars–inspired Hyperspace Jump & Lightspeed Starfield Tunnel shader
const HYPERSPACE_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_warpPhase;
uniform float u_jumpFactor;
uniform float u_sparkleDensity;
uniform vec3 u_bgDeep;
uniform vec3 u_bgMid;
uniform vec3 u_bgHorizon;
uniform vec3 u_ribbonPrimary;
uniform vec3 u_ribbonSecondary;
uniform vec3 u_sparkleTint;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float periodicValueNoise(vec2 p, float xPeriod) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, xPeriod);
  float x1 = mod(i.x + 1.0, xPeriod);
  float a = hash21(vec2(x0, i.y));
  float b = hash21(vec2(x1, i.y));
  float c = hash21(vec2(x0, i.y + 1.0));
  float d = hash21(vec2(x1, i.y + 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Radial layer of accelerating hyperspace starlight streaks
vec3 hyperspaceLayer(
  float angleNorm,
  float r,
  float t,
  float jumpFactor,
  float sectors,
  float speed,
  float layerSeed,
  float brightness
) {
  float sectorId = floor(angleNorm * sectors);
  float sectorLocal = fract(angleNorm * sectors) - 0.5;

  float rndA = hash11(sectorId * 1.37 + layerSeed * 19.13);
  float rndB = hash11(sectorId * 4.71 + layerSeed * 53.79);
  float rndC = hash11(sectorId * 9.19 + layerSeed * 97.31);

  if (rndA < 0.34) return vec3(0.0);

  float jitter = (rndB - 0.5) * 0.62;
  float angDist = abs(sectorLocal - jitter);

  // Subtle crisp points while floating in realspace, slim razor streaks in hyperspace
  float baseThickness = mix(0.028, 0.036, jumpFactor);
  float lineWidth = (baseThickness + 0.018 * rndC) / max(r * 2.5 + 0.22, 0.22);
  float coreMask = exp(-pow(angDist / max(lineWidth, 0.002), 2.0));
  float haloMask = exp(-pow(angDist / max(lineWidth * 3.0, 0.006), 2.0)) * mix(0.14, 0.30, jumpFactor);

  // Perspective radial travel driven by monotonic integrated warp phase (never reverses)
  float starSpeed = speed * (0.62 + 0.72 * rndC);
  float cycle = fract(t * starSpeed + rndB * 6.0);
  float headR = 0.02 + pow(max(cycle, 0.0001), 2.05) * 1.46;

  // Compact star pinpoints during realspace drift -> elongated lightspeed streaks in hyperspace
  float baseLen = mix(0.008, 0.19 + 0.32 * rndC, jumpFactor);
  float streakLen = baseLen * (0.24 + headR * 1.25);
  float tailR = max(0.005, headR - streakLen);

  float inRange = smoothstep(tailR - 0.014, tailR + max(streakLen * 0.35, 0.006), r)
                * smoothstep(headR + 0.014, headR - 0.006, r);
  float headBoost = exp(-pow((r - headR) / max(0.012 + 0.018 * headR, 0.006), 2.0)) * 0.85;

  // Avoid visual pinching at the exact center vanishing point
  float centerFade = smoothstep(0.02, 0.14, r);

  // Gentle twinkle when slowly drifting in realspace
  float twinkle = mix(0.72 + 0.28 * sin(u_time * (1.2 + rndC * 2.2) + rndB * 20.0), 1.0, jumpFactor);

  vec3 starCore = mix(vec3(0.95, 0.98, 1.0), u_sparkleTint, 0.28 * rndA);
  vec3 starHalo = mix(u_ribbonPrimary, vec3(0.32, 0.66, 1.0), 0.55);

  float intensity = (inRange + headBoost * inRange) * centerFade * brightness * twinkle;
  return (starCore * coreMask + starHalo * haloMask) * intensity;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  // Subtle right-of-center vanishing point so the left-side XMB cross-bar stays clean & legible
  vec2 center = vec2(0.56, 0.50);
  vec2 p = (uv - center) * vec2(aspect, 1.0);

  float r = length(p);
  float angle = atan(p.y, p.x + 1e-6);
  float angleNorm = (angle + 3.14159265) / 6.28318530;

  float t = u_time;
  float warpPhase = u_warpPhase;
  float jumpFactor = clamp(u_jumpFactor, 0.0, 1.0);

  // Deep space void base (extra calm and dark while floating in realspace)
  vec3 color = mix(u_bgDeep, u_bgMid * (0.28 + 0.34 * jumpFactor), exp(-r * 1.55));

  // Seamless 360-degree blue hyperspace tunnel clouds — only bloom during the hyperspace phase
  float logR = log(max(r, 0.02));
  vec2 tunnelUvA = vec2(angleNorm * 14.0, logR * 2.1 - warpPhase * 2.6);
  vec2 tunnelUvB = vec2(angleNorm * 24.0 + 3.0, logR * 2.9 - warpPhase * 3.8);
  float cloudA = periodicValueNoise(tunnelUvA, 14.0);
  float cloudB = periodicValueNoise(tunnelUvB, 24.0);
  float tunnelClouds = pow(max(cloudA * 0.6 + cloudB * 0.4, 0.0001), 2.2);

  float tunnelMask = smoothstep(0.05, 0.36, r) * smoothstep(1.32, 0.24, r);
  color += mix(u_bgMid, u_bgHorizon, cloudB) * tunnelClouds * tunnelMask * (0.44 * jumpFactor);

  // Soft central hyperspace aperture glow that breathes in during the jump
  float coreGlow = exp(-pow(r / 0.23, 2.0));
  color += u_ribbonPrimary * coreGlow * (0.04 + 0.16 * jumpFactor);

  // 4 measured depth layers of drifting stars that stretch into hyperspace streaks and settle back
  float densityScale = clamp(u_sparkleDensity, 0.4, 1.45);
  float layerBoost = mix(0.62, 0.84, jumpFactor);
  color += hyperspaceLayer(angleNorm, r, warpPhase, jumpFactor, 64.0, 0.78, 1.0, 0.72 * layerBoost * densityScale);
  color += hyperspaceLayer(angleNorm, r, warpPhase, jumpFactor, 110.0, 0.60, 2.0, 0.60 * layerBoost * densityScale);
  color += hyperspaceLayer(angleNorm, r, warpPhase, jumpFactor, 168.0, 0.44, 3.0, 0.46 * layerBoost * densityScale);
  color += hyperspaceLayer(angleNorm, r, warpPhase, jumpFactor, 232.0, 0.32, 4.0, 0.34 * layerBoost * densityScale);

  // Serene distant deep-space background stars (prominent during floating realspace, softer in warp)
  vec2 starGrid = floor((uv - 0.5) * vec2(aspect, 1.0) * 58.0);
  vec2 starLocal = fract((uv - 0.5) * vec2(aspect, 1.0) * 58.0) - 0.5;
  float starRnd = hash21(starGrid + 17.3);
  if (starRnd > 0.915) {
    float sd = length(starLocal);
    float twinkle = 0.55 + 0.45 * sin(t * (1.3 + starRnd * 2.8) + starRnd * 31.0);
    float starDot = smoothstep(0.11, 0.0, sd) * twinkle * mix(0.85, 0.25, jumpFactor);
    color += u_sparkleTint * starDot * 0.62;
  }

  // Gentle vignette for crisp XMB text & icon contrast
  float vignette = smoothstep(1.48, 0.22, length((uv - center) * vec2(0.95, 1.0)));
  color *= mix(0.55, 1.0, vignette);

  outColor = vec4(color, 1.0);
}
`;

export function XmbWaveCanvas({ theme, isPaused }: XmbWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  const pausedRef = useRef(isPaused);
  pausedRef.current = isPaused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'low-power',
    });

    if (!gl) {
      setWebglFallback(true);
      return;
    }

    let rafId = 0;
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let elapsed = 0;
    let warpPhase = 0;
    let lastTimestamp = performance.now();
    let contextLost = false;

    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const useHyperspaceShader =
      theme.backgroundEffect === 'hyperspace' || theme.id === 'galactic-hyperspace';

    const initPipeline = () => {
      const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(
        gl.FRAGMENT_SHADER,
        useHyperspaceShader ? HYPERSPACE_FRAGMENT_SHADER : FRAGMENT_SHADER
      );
      if (!vs || !fs) {
        setWebglFallback(true);
        return false;
      }

      program = gl.createProgram();
      if (!program) return false;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        setWebglFallback(true);
        return false;
      }

      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(program, 'a_position');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      setWebglFallback(false);
      return true;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const renderFrame = (now: number) => {
      if (contextLost || !program) return;

      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const currentTheme = themeRef.current;

      // 16-second breathing hyperspace cycle:
      // 0.0–5.5s: slow serene floating starfield
      // 5.5–7.5s: smooth jump to hyperspace
      // 7.5–11.5s: stately, measured hyperspace cruise
      // 11.5–14.0s: smooth drop back out of hyperspace
      // 14.0–16.0s: calm floating starfield before next jump
      const cycleT = elapsed % 16.0;
      const jumpIn = smoothstep(5.5, 7.5, cycleT);
      const jumpOut = 1.0 - smoothstep(11.5, 14.0, cycleT);
      const jumpFactor = reducedMotion ? 0.0 : Math.min(jumpIn, jumpOut);

      if (!reducedMotion && !pausedRef.current) {
        elapsed += dt * currentTheme.ribbonSpeed;
        const instantWarpSpeed = 0.045 + jumpFactor * 0.29;
        warpPhase += dt * currentTheme.ribbonSpeed * instantWarpSpeed;
      }

      gl.useProgram(program);

      const uRes = gl.getUniformLocation(program, 'u_resolution');
      const uTime = gl.getUniformLocation(program, 'u_time');
      const uWarpPhase = gl.getUniformLocation(program, 'u_warpPhase');
      const uJumpFactor = gl.getUniformLocation(program, 'u_jumpFactor');
      const uSparkleDensity = gl.getUniformLocation(program, 'u_sparkleDensity');
      const uBgDeep = gl.getUniformLocation(program, 'u_bgDeep');
      const uBgMid = gl.getUniformLocation(program, 'u_bgMid');
      const uBgHorizon = gl.getUniformLocation(program, 'u_bgHorizon');
      const uRibbonPrimary = gl.getUniformLocation(program, 'u_ribbonPrimary');
      const uRibbonSecondary = gl.getUniformLocation(program, 'u_ribbonSecondary');
      const uSparkleTint = gl.getUniformLocation(program, 'u_sparkleTint');

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      if (uWarpPhase) gl.uniform1f(uWarpPhase, warpPhase);
      if (uJumpFactor) gl.uniform1f(uJumpFactor, jumpFactor);
      gl.uniform1f(uSparkleDensity, reducedMotion ? 0.0 : currentTheme.sparkleDensity);
      gl.uniform3fv(uBgDeep, hexToRgbVec(currentTheme.waveColors.bgDeep));
      gl.uniform3fv(uBgMid, hexToRgbVec(currentTheme.waveColors.bgMid));
      gl.uniform3fv(uBgHorizon, hexToRgbVec(currentTheme.waveColors.bgHorizon));
      gl.uniform3fv(uRibbonPrimary, hexToRgbVec(currentTheme.waveColors.ribbonPrimary));
      gl.uniform3fv(uRibbonSecondary, hexToRgbVec(currentTheme.waveColors.ribbonSecondary));
      gl.uniform3fv(uSparkleTint, hexToRgbVec(currentTheme.waveColors.sparkleTint));

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!pausedRef.current && !reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(rafId);
      setWebglFallback(true);
    };

    const handleContextRestored = () => {
      contextLost = false;
      if (initPipeline()) {
        resize();
        lastTimestamp = performance.now();
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('resize', resize);

    if (initPipeline()) {
      resize();
      renderFrame(performance.now());
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
    };
  }, [theme.id, theme.backgroundEffect, isPaused]);

  const isVideoBg =
    Boolean(theme.backgroundMediaUrl) &&
    /\.(mp4|webm|ogg)(\?.*)?$/i.test(theme.backgroundMediaUrl || '');

  return (
    <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {webglFallback ? (
        <div
          className="h-full w-full transition-colors duration-700"
          style={{
            background: `radial-gradient(ellipse at 60% 45%, ${theme.waveColors.bgHorizon} 0%, ${theme.waveColors.bgMid} 45%, ${theme.waveColors.bgDeep} 100%)`,
          }}
        />
      ) : (
        <canvas ref={canvasRef} className="block h-full w-full" />
      )}

      {theme.backgroundMediaUrl && (
        isVideoBg ? (
          <video
            src={theme.backgroundMediaUrl}
            autoPlay={!isPaused}
            loop
            muted
            playsInline
            style={{ opacity: theme.wallpaperOpacity ?? 0.35 }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
          />
        ) : (
          <img
            src={theme.backgroundMediaUrl}
            alt=""
            referrerPolicy="no-referrer"
            style={{ opacity: theme.wallpaperOpacity ?? 0.35 }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover mix-blend-screen"
          />
        )
      )}
    </div>
  );
}
