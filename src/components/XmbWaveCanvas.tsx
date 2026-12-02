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
    let lastTimestamp = performance.now();
    let contextLost = false;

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

    const initPipeline = () => {
      const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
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
      if (!reducedMotion && !pausedRef.current) {
        elapsed += dt * currentTheme.ribbonSpeed;
      }

      gl.useProgram(program);

      const uRes = gl.getUniformLocation(program, 'u_resolution');
      const uTime = gl.getUniformLocation(program, 'u_time');
      const uSparkleDensity = gl.getUniformLocation(program, 'u_sparkleDensity');
      const uBgDeep = gl.getUniformLocation(program, 'u_bgDeep');
      const uBgMid = gl.getUniformLocation(program, 'u_bgMid');
      const uBgHorizon = gl.getUniformLocation(program, 'u_bgHorizon');
      const uRibbonPrimary = gl.getUniformLocation(program, 'u_ribbonPrimary');
      const uRibbonSecondary = gl.getUniformLocation(program, 'u_ribbonSecondary');
      const uSparkleTint = gl.getUniformLocation(program, 'u_sparkleTint');

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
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
  }, [theme.id, isPaused]);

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
