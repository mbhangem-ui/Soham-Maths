// Procedural textures for planets and moons. Everything is generated on the
// client with tileable value-noise fBm, so there are no external assets.
//
// The colour map is sRGB; bump / roughness maps are linear data textures.

import * as THREE from "three";
import type { PlanetConfig } from "./types";

type RGB = [number, number, number];

export interface PlanetTextures {
  map: THREE.Texture;
  bumpMap?: THREE.Texture;
  roughnessMap?: THREE.Texture;
  clouds?: THREE.Texture;
}

export interface MoonTextures {
  map: THREE.Texture;
  bumpMap: THREE.Texture;
}

// ---------------------------------------------------------------------------
// Small math helpers
// ---------------------------------------------------------------------------

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp01((value - edge0) / (edge1 - edge0 || 1e-6));
  return t * t * (3 - 2 * t);
}

function mix(a: RGB, b: RGB, t: number): RGB {
  const k = clamp01(t);
  return [
    lerp(a[0], b[0], k),
    lerp(a[1], b[1], k),
    lerp(a[2], b[2], k),
  ];
}

function scaleColor(c: RGB, f: number): RGB {
  return [
    Math.max(0, Math.min(255, c[0] * f)),
    Math.max(0, Math.min(255, c[1] * f)),
    Math.max(0, Math.min(255, c[2] * f)),
  ];
}

function hex(value: string): RGB {
  const cleaned = value.replace("#", "");
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function paletteAt(colors: RGB[], t: number): RGB {
  if (colors.length === 1) return colors[0];
  const x = clamp01(t) * (colors.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  return mix(colors[i], colors[Math.min(colors.length - 1, i + 1)], f);
}

// ---------------------------------------------------------------------------
// Tileable value noise (cached lattices keep it fast)
// ---------------------------------------------------------------------------

function hash2(x: number, y: number, seed: number): number {
  let h =
    Math.imul(x, 374761393) ^
    Math.imul(y, 668265263) ^
    Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

const latticeCache = new Map<string, Float32Array>();

function getLattice(period: number, seed: number): Float32Array {
  const key = `${period}:${seed}`;
  const cached = latticeCache.get(key);
  if (cached) return cached;
  const values = new Float32Array(period * period);
  for (let y = 0; y < period; y++) {
    for (let x = 0; x < period; x++) {
      values[y * period + x] = hash2(x, y, seed);
    }
  }
  latticeCache.set(key, values);
  return values;
}

function sampleLattice(
  values: Float32Array,
  period: number,
  x: number,
  y: number,
): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const y0 = ((yi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const a = values[y0 * period + x0];
  const b = values[y0 * period + x1];
  const c = values[y1 * period + x0];
  const d = values[y1 * period + x1];
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

/** fBm sampled in units where x wraps every `period` cells. */
function fbm(
  x: number,
  y: number,
  period: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = 1;
  for (let o = 0; o < octaves; o++) {
    const p = period * freq;
    sum +=
      amp *
      sampleLattice(getLattice(p, seed + o * 101), p, x * freq, y * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

/** Ridged multifractal, good for mountain chains and glowing veins. */
function ridged(
  x: number,
  y: number,
  period: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = 1;
  for (let o = 0; o < octaves; o++) {
    const p = period * freq;
    const n =
      1 -
      Math.abs(
        sampleLattice(getLattice(p, seed + o * 37), p, x * freq, y * freq) *
          2 -
          1,
      );
    sum += n * n * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

// ---------------------------------------------------------------------------
// Canvas helpers
// ---------------------------------------------------------------------------

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return { canvas, ctx };
}

function toColorTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function toDataTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function putPixel(
  data: Uint8ClampedArray,
  index: number,
  r: number,
  g: number,
  b: number,
  a = 255,
): void {
  const i = index * 4;
  data[i] = r;
  data[i + 1] = g;
  data[i + 2] = b;
  data[i + 3] = a;
}

// ---------------------------------------------------------------------------
// Earth
// ---------------------------------------------------------------------------

function generateEarth(): PlanetTextures {
  const W = 1024;
  const H = 512;
  const color = makeCanvas(W, H);
  const bump = makeCanvas(W, H);
  const rough = makeCanvas(W, H);
  const cloud = makeCanvas(W, H);

  const colorImg = color.ctx.createImageData(W, H);
  const bumpImg = bump.ctx.createImageData(W, H);
  const roughImg = rough.ctx.createImageData(W, H);
  const cloudImg = cloud.ctx.createImageData(W, H);

  const deepOcean = hex("#061120");
  const midOcean = hex("#0d2f4d");
  const shallowOcean = hex("#1d5f76");
  const lowLand = hex("#2f5a35");
  const midLand = hex("#6d7a42");
  const highLand = hex("#9a8a5e");
  const snow = hex("#e8eef2");

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const polar = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const index = y * W + x;

      const warp =
        fbm(u * 4, v * 8, 4, 4, 101) - 0.5;
      const base = fbm(
        u * 3 + warp * 0.9,
        v * 6 + warp * 0.6,
        3,
        6,
        7,
      );
      const detail = fbm(u * 14, v * 26, 14, 4, 33);
      const h = base * 0.7 + detail * 0.3;
      const seaLevel = 0.52;
      let c: RGB;
      let roughness: number;
      let ice = 0;

      if (h < seaLevel) {
        const depth = smoothstep(0.26, seaLevel, h);
        c = mix(deepOcean, midOcean, smoothstep(0, 0.7, depth));
        c = mix(c, shallowOcean, smoothstep(0.55, 1, depth));
        roughness = 0.18 + depth * 0.1;
        ice = smoothstep(0.76, 0.9, polar + (detail - 0.5) * 0.16);
        c = mix(c, snow, ice * 0.95);
        if (ice > 0.4) roughness = 0.55;
      } else {
        const elevation = (h - seaLevel) / (1 - seaLevel);
        const dryness = smoothstep(
          0.3,
          0.7,
          fbm(u * 8, v * 15, 8, 3, 55),
        );
        let land = mix(lowLand, midLand, dryness);
        land = mix(land, highLand, smoothstep(0.35, 0.8, elevation));
        land = mix(land, snow, smoothstep(0.75, 0.95, elevation));
        c = land;
        roughness = 0.88;
        ice = smoothstep(0.8, 0.92, polar + (detail - 0.5) * 0.14);
        c = mix(c, snow, ice);
        if (ice > 0.4) roughness = 0.6;
      }

      // Slight atmospheric desaturation towards the limb.
      const atmosphere = smoothstep(0.62, 1, polar) * 0.12;
      c = mix(c, hex("#9cb8d8"), atmosphere);

      putPixel(colorImg.data, index, c[0], c[1], c[2]);
      const bumpValue = h * 255;
      putPixel(bumpImg.data, index, bumpValue, bumpValue, bumpValue);
      const roughValue = roughness * 255;
      putPixel(roughImg.data, index, roughValue, roughValue, roughValue);

      // Clouds: broad swirls plus fine wisps.
      const broad = fbm(u * 6 + 0.4, v * 12, 6, 5, 77);
      const wisp = fbm(u * 18, v * 30, 18, 3, 91);
      const cloudAmount =
        smoothstep(0.5, 0.72, broad * 0.8 + wisp * 0.2) *
        (0.35 + 0.65 * Math.sin(Math.PI * v));
      putPixel(
        cloudImg.data,
        index,
        255,
        255,
        255,
        Math.round(cloudAmount * 235),
      );
    }
  }

  color.ctx.putImageData(colorImg, 0, 0);
  bump.ctx.putImageData(bumpImg, 0, 0);
  rough.ctx.putImageData(roughImg, 0, 0);
  cloud.ctx.putImageData(cloudImg, 0, 0);

  return {
    map: toColorTexture(color.canvas),
    bumpMap: toDataTexture(bump.canvas),
    roughnessMap: toDataTexture(rough.canvas),
    clouds: toColorTexture(cloud.canvas),
  };
}

// ---------------------------------------------------------------------------
// Gas giants
// ---------------------------------------------------------------------------

function generateBanded(
  paletteHex: string[],
  turbulence: number,
  stripes: number,
  spot: boolean,
  spotColor: string,
  polarColor: string,
): PlanetTextures {
  const W = 1024;
  const H = 512;
  const color = makeCanvas(W, H);
  const bump = makeCanvas(W, H);
  const colorImg = color.ctx.createImageData(W, H);
  const bumpImg = bump.ctx.createImageData(W, H);
  const palette = paletteHex.map(hex);
  const spotRGB = hex(spotColor);
  const polarRGB = hex(polarColor);

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    const polar = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const index = y * W + x;

      const warp = fbm(u * 6, v * 22, 6, 4, 5) - 0.5;
      const warp2 = fbm(u * 3, v * 12, 3, 3, 17) - 0.5;
      let band = (v * stripes + warp * turbulence + warp2 * turbulence * 0.5) % 1;
      if (band < 0) band += 1;
      const fine = fbm(u * 24, v * 64, 24, 3, 19) - 0.5;

      let c = paletteAt(palette, band);
      c = scaleColor(c, 1 + fine * 0.22);
      c = mix(c, polarRGB, smoothstep(0.68, 1, polar) * 0.6);

      if (spot) {
        const dx = (u - 0.7) * 2.4;
        const dy = (v - 0.63) * 5.2;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.42) {
          const swirl =
            fbm(u * 30 + dy * 4, v * 60 - dx * 3, 30, 3, 43) - 0.5;
          const core = 1 - smoothstep(0.1, 0.42, dist + swirl * 0.08);
          c = mix(c, spotRGB, core * 0.9);
          c = mix(c, hex("#f0dcc0"), core * (0.25 + swirl * 0.4));
        }
      }

      putPixel(colorImg.data, index, c[0], c[1], c[2]);
      const b = clamp01(0.5 + (band - 0.5) * 0.3 + fine * 0.35) * 255;
      putPixel(bumpImg.data, index, b, b, b);
    }
  }

  color.ctx.putImageData(colorImg, 0, 0);
  bump.ctx.putImageData(bumpImg, 0, 0);
  return {
    map: toColorTexture(color.canvas),
    bumpMap: toDataTexture(bump.canvas),
  };
}

// ---------------------------------------------------------------------------
// Rocky / fictional worlds
// ---------------------------------------------------------------------------

function generateRocky(
  baseHex: string,
  accentHex: string,
  darkHex: string,
  cratered: boolean,
  glowVeins: boolean,
): PlanetTextures {
  const W = 1024;
  const H = 512;
  const color = makeCanvas(W, H);
  const bump = makeCanvas(W, H);
  const colorImg = color.ctx.createImageData(W, H);
  const bumpImg = bump.ctx.createImageData(W, H);
  const base = hex(baseHex);
  const accent = hex(accentHex);
  const dark = hex(darkHex);

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const index = y * W + x;

      const maria = fbm(u * 5, v * 11, 5, 5, 23);
      const detail = fbm(u * 16, v * 32, 16, 4, 61);
      const mountain = ridged(u * 6, v * 13, 6, 4, 41);
      let c = mix(base, dark, smoothstep(0.35, 0.7, maria) * 0.65);
      c = mix(c, accent, smoothstep(0.6, 0.95, mountain) * (glowVeins ? 0.85 : 0.4));
      c = scaleColor(c, 0.82 + detail * 0.36);

      if (glowVeins) {
        const vein = Math.pow(ridged(u * 4, v * 9, 4, 5, 71), 4);
        c = mix(c, accent, vein * 0.75);
      }

      // Polar frost.
      const polar = Math.abs(v - 0.5) * 2;
      c = mix(c, hex("#e8e4ee"), smoothstep(0.86, 0.97, polar) * 0.5);

      putPixel(colorImg.data, index, c[0], c[1], c[2]);

      let b = 0.4 + mountain * 0.5 + detail * 0.1;
      if (cratered) {
        // A few large, soft impact basins.
        const basin = fbm(u * 9, v * 18, 9, 4, 13);
        b -= smoothstep(0.55, 0.75, basin) * 0.2;
      }
      putPixel(bumpImg.data, index, b * 255, b * 255, b * 255);
    }
  }

  color.ctx.putImageData(colorImg, 0, 0);
  bump.ctx.putImageData(bumpImg, 0, 0);
  return {
    map: toColorTexture(color.canvas),
    bumpMap: toDataTexture(bump.canvas),
  };
}

// ---------------------------------------------------------------------------
// Public planet texture factory
// ---------------------------------------------------------------------------

const planetCache = new Map<string, PlanetTextures>();

export function planetTextures(planet: PlanetConfig): PlanetTextures {
  const key = `${planet.texture}:${planet.color}:${planet.accent}`;
  const cached = planetCache.get(key);
  if (cached) return cached;

  let result: PlanetTextures;
  switch (planet.texture) {
    case "earth":
      result = generateEarth();
      break;
    case "jupiter":
      result = generateBanded(
        ["#f0e3c8", "#d9b48a", "#b98a62", "#e8d5b5", "#a97e57", "#c9a27a", "#8a5f40", "#e0c39a"],
        0.55,
        9,
        true,
        "#b45a3c",
        "#8a7058",
      );
      break;
    case "saturn":
      result = generateBanded(
        ["#f0dfb8", "#e4d0a4", "#d9c39a", "#c4ab7f", "#e8d7ae", "#cdb68c"],
        0.28,
        11,
        false,
        "#c9a27a",
        "#a89070",
      );
      break;
    case "mars":
      result = generateRocky("#a85a3c", "#d98a5c", "#5e2d22", true, false);
      break;
    default:
      result = generateRocky(
        planet.color,
        planet.accent,
        "#120a24",
        true,
        true,
      );
  }
  planetCache.set(key, result);
  return result;
}

// ---------------------------------------------------------------------------
// Moons
// ---------------------------------------------------------------------------

const moonCache = new Map<string, MoonTextures>();

interface Crater {
  x: number;
  y: number;
  radius: number;
  depth: number;
}

export function moonTextures(color: string, seed: number): MoonTextures {
  const key = `${color}:${seed}`;
  const cached = moonCache.get(key);
  if (cached) return cached;

  const W = 512;
  const H = 256;
  const colorCanvas = makeCanvas(W, H);
  const bumpCanvas = makeCanvas(W, H);
  const colorImg = colorCanvas.ctx.createImageData(W, H);
  const bumpImg = bumpCanvas.ctx.createImageData(W, H);
  const base = hex(color);

  const rand = (() => {
    let state = (seed * 9973 + 17) % 2147483647;
    if (state <= 0) state += 2147483646;
    return () => {
      state = (state * 16807) % 2147483647;
      return (state - 1) / 2147483646;
    };
  })();

  const craters: Crater[] = [];
  for (let i = 0; i < 26; i++) {
    craters.push({
      x: rand(),
      y: 0.08 + rand() * 0.84,
      radius: 3 + rand() * Math.min(38, 8 + rand() * 30),
      depth: 0.25 + rand() * 0.6,
    });
  }

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const index = y * W + x;

      const maria = fbm(u * 4, v * 8, 4, 4, seed);
      const speckle = fbm(u * 20, v * 40, 20, 3, seed + 5);
      let shade = 0.62 + maria * 0.4 + (speckle - 0.5) * 0.18;
      let height = 0.5 + maria * 0.25 + (speckle - 0.5) * 0.15;

      for (const crater of craters) {
        let dx = (u - crater.x) * W;
        // Wrap around the seam.
        if (dx > W / 2) dx -= W;
        if (dx < -W / 2) dx += W;
        const dy = (v - crater.y) * H;
        const dist = Math.hypot(dx, dy);
        const r = crater.radius;
        if (dist < r * 1.35) {
          if (dist < r * 0.82) {
            const floor = 1 - dist / (r * 0.82);
            shade -= floor * 0.35 * crater.depth;
            height -= floor * 0.35 * crater.depth;
          }
          const rim = 1 - Math.abs(dist - r) / (r * 0.28);
          if (rim > 0) {
            shade += rim * 0.18 * crater.depth;
            height += rim * 0.22 * crater.depth;
          }
        }
      }

      const c = scaleColor(base, shade);
      putPixel(colorImg.data, index, c[0], c[1], c[2]);
      const b = clamp01(height) * 255;
      putPixel(bumpImg.data, index, b, b, b);
    }
  }

  colorCanvas.ctx.putImageData(colorImg, 0, 0);
  bumpCanvas.ctx.putImageData(bumpImg, 0, 0);

  const result: MoonTextures = {
    map: toColorTexture(colorCanvas.canvas),
    bumpMap: toDataTexture(bumpCanvas.canvas),
  };
  moonCache.set(key, result);
  return result;
}

// ---------------------------------------------------------------------------
// Soft glow sprite (nebulae, dust)
// ---------------------------------------------------------------------------

const glowCache = new Map<string, THREE.Texture>();

export function glowTexture(color = "#ffffff"): THREE.Texture {
  const key = `glow-${color}`;
  const cached = glowCache.get(key);
  if (cached) return cached;
  const { canvas, ctx } = makeCanvas(256, 256);
  const [r, g, b] = hex(color);
  const gradient = ctx.createRadialGradient(128, 128, 2, 128, 128, 128);
  gradient.addColorStop(0, `rgba(${r},${g},${b},1)`);
  gradient.addColorStop(0.35, `rgba(${r},${g},${b},0.35)`);
  gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = toColorTexture(canvas);
  glowCache.set(key, texture);
  return texture;
}
