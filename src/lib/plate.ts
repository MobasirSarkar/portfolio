import grainData from "@/data/grain.json";
import { seeded } from "./math";

/** Everything drawn on the site goes through here: one hand, one set of colours. */

export const decode = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Reads a variable from `tokens.css`, so sizes and colours are written down once. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
export const colour = (name: "bg" | "text" | "muted" | "ink" | "shade") => token(name);
export const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export const values = Float32Array.from({ length: 4096 }, seeded(5));

/** Smooth noise from 0 to 1. */
export function noise(x: number, y: number) {
  const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b;
  const s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g);
  const at = (i: number, j: number) => values[(i & 63) + (j & 63) * 64];
  return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t;
}

export interface Plate {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  scale: number;
}

/** Sizes a canvas for the screen. Its height comes from CSS, so the page keeps its shape before anything is drawn. */
export function plate(canvas: HTMLCanvasElement, settings?: CanvasRenderingContext2DSettings): Plate {
  const scale = Math.max(1, Math.round(devicePixelRatio || 1));
  const { clientWidth: width, clientHeight: height } = canvas;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d", settings)!;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  return { context, width, height, scale };
}

export const blueNoise = decode(grainData.grain);

export type Point = [number, number];

/** A line drawn by hand through the given points. */
export function stroke(points: Point[]) {
  let d = `M${points[0].map((v) => v.toFixed(1))}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [c, e] = points[i];
    const x = (a + c) / 2 + (noise(a, b) - 0.5) * 5, y = (b + e) / 2 + (noise(c, e) - 0.5) * 5;
    d += `Q${x.toFixed(1)} ${y.toFixed(1)} ${c.toFixed(1)} ${e.toFixed(1)}`;
  }
  return d;
}

/** A circle drawn by hand that overlaps its own start. */
export function ring(x: number, y: number, radius: number, turn = 0) {
  let d = "";
  for (let i = 0; i <= 26; i++) {
    const a = -2.2 + turn + (i / 24) * 6.283;
    const r = radius * (1 + (noise(turn * 9 + i * 0.33, turn + 3) - 0.5) * 0.22 + i * 0.004);
    d += `${i ? "L" : "M"}${(x + Math.cos(a) * r * 1.06).toFixed(1)} ${(y + Math.sin(a) * r * 0.95).toFixed(1)}`;
  }
  return d;
}
