import React, { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

// Smooth isotropic 2D Simplex + layered winter-fog shader with zero banding
const FRAGMENT_SHADER = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_scroll;

  // Blended crimson-burgundy & frosted winter-mist palette
  const vec3 COL_ABYSS     = vec3(0.110, 0.004, 0.028); // #1C0107
  const vec3 COL_DEEP      = vec3(0.176, 0.000, 0.039); // #2D000A
  const vec3 COL_BURGUNDY  = vec3(0.314, 0.004, 0.078); // #500114
  const vec3 COL_WINE      = vec3(0.451, 0.008, 0.129); // #730221
  const vec3 COL_CRIMSON   = vec3(0.639, 0.047, 0.212); // #A30C36
  const vec3 COL_ROSE      = vec3(0.831, 0.235, 0.392); // #D43C64
  const vec3 COL_FROST     = vec3(0.950, 0.740, 0.810); // Soft winter-mist highlight

  // Classic 2D Simplex noise for isotropic, grid-free smooth fog
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,  // (3.0 - sqrt(3.0)) / 6.0
      0.366025403784439,  // 0.5 * (sqrt(3.0) - 1.0)
     -0.577350269189626,  // -1.0 + 2.0 * C.x
      0.024390243902439   // 1.0 / 41.0
    );
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;

    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));

    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;

    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;

    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);

    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 0.5 + 0.5 * (130.0 * dot(m, g));
  }

  // Soft 4-octave fBm tuned for velvety, low-frequency winter mist
  float fogFbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.52;
    mat2 rot = mat2(0.866, 0.500, -0.500, 0.866);
    for (int i = 0; i < 4; i++) {
      sum += amp * snoise(p);
      p = rot * p * 1.68 + vec2(3.1, 1.7);
      amp *= 0.48;
    }
    return sum;
  }

  // Subtle static screen-space dither to prevent 8-bit color banding
  float dither(vec2 coord) {
    return fract(sin(dot(coord, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / max(u_resolution, vec2(1.0));
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    p.y -= u_scroll * 0.14;

    float t = u_time;

    // Gentle cross-flow curl so the fog drifts visibly and smoothly
    vec2 curl = vec2(
      fogFbm(p * 0.75 + vec2(t * 0.045, -t * 0.025)),
      fogFbm(p * 0.75 + vec2(-t * 0.035, t * 0.040) + vec2(4.7, 2.3))
    );
    vec2 warped = p + (curl - 0.5) * 0.55;

    // Three overlapping drifting winter-fog banks at different depths & speeds
    float fogBack = fogFbm(warped * 0.85 + vec2(-t * 0.055, t * 0.018));
    float fogMid  = fogFbm(warped * 1.20 + vec2(t * 0.075, -t * 0.024) + vec2(7.1, 3.4));
    float fogWisp = fogFbm(warped * 1.65 + vec2(-t * 0.095, -t * 0.030) + vec2(2.4, 8.9));

    // Smooth, wide-curve blending with no harsh edges
    float b1 = smoothstep(0.18, 0.88, fogBack);
    float b2 = smoothstep(0.24, 0.86, fogMid);
    float b3 = smoothstep(0.36, 0.92, fogWisp);

    // Rich dark base -> blended burgundy -> crimson -> soft frosted rose mist
    vec3 col = mix(COL_ABYSS, COL_DEEP, smoothstep(0.05, 0.75, b1));
    col = mix(col, COL_BURGUNDY, b1 * 0.85);
    col = mix(col, COL_WINE, smoothstep(0.15, 0.85, mix(b1, b2, 0.65)) * 0.90);
    col = mix(col, COL_CRIMSON, pow(b2, 1.15) * 0.78);

    // Translucent winter-fog veils drifting smoothly across the scene
    float mistMask = pow(b2 * 0.55 + b3 * 0.55, 1.35);
    vec3 mistColor = mix(COL_ROSE, COL_FROST, smoothstep(0.45, 0.95, b3) * 0.34);
    col = mix(col, mistColor, clamp(mistMask * 0.58, 0.0, 0.62));

    // Soft atmospheric vignette keeping glass cards crisp & readable
    float edgeDist = length((uv - 0.5) * vec2(1.15, 1.0));
    float vignette = smoothstep(0.95, 0.22, edgeDist);
    col *= mix(0.66, 1.04, vignette);

    // Invisible 1-LSB dither to eliminate 8-bit gradient banding
    col += dither(gl_FragCoord.xy) / 255.0;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Full-viewport custom WebGL smooth winter-fog gradient background.
 */
export const DashboardBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    const resLoc = gl.getUniformLocation(program, 'u_resolution');
    const timeLoc = gl.getUniformLocation(program, 'u_time');
    const scrollLoc = gl.getUniformLocation(program, 'u_scroll');

    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const renderScale = 0.75;
    let width = 1;
    let height = 1;

    const updateSize = () => {
      const cssW = window.innerWidth || 1;
      const cssH = window.innerHeight || 1;
      width = Math.max(1, Math.round(cssW * renderScale));
      height = Math.max(1, Math.round(cssH * renderScale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    updateSize();

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    const startTime = performance.now();
    let targetScroll = window.scrollY / Math.max(window.innerHeight, 1);
    let currentScroll = targetScroll;

    const renderFrame = (now: number) => {
      currentScroll += (targetScroll - currentScroll) * 0.08;
      const elapsedSec = (now - startTime) * 0.001;

      gl.uniform2f(resLoc, width, height);
      gl.uniform1f(timeLoc, prefersReducedMotion ? 3.0 : elapsedSec);
      gl.uniform1f(scrollLoc, currentScroll);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion && !document.hidden) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleScroll = () => {
      targetScroll = window.scrollY / Math.max(window.innerHeight, 1);
    };

    const handleVisibility = () => {
      if (!document.hidden && !prefersReducedMotion) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(renderFrame);
      } else {
        cancelAnimationFrame(rafId);
      }
    };

    window.addEventListener('resize', updateSize, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 w-screen h-screen block pointer-events-none select-none will-change-transform bg-[#1C0209]"
      style={{ transform: 'translateZ(0)' }}
    />
  );
};
