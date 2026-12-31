import starData from "@/data/stars.json";
import { clamp, seeded } from "@/lib/math";
import { colour, decode, plate, values } from "@/lib/plate";
import type { Box } from "@/lib/route";
import { skyWords } from "@/lib/words";

// Real stars around Orion, in hundredths of a degree from its middle, with their brightness.
const catalogue = new Int16Array(decode(starData.stars).buffer);
const faintest = 5.3, plain = 0, cool = 1, warm = 2;
/** Passing stars with a seed above this are drawn as small crosses. */
export const crossed = 0.945;

export interface SkyParts {
  sky: HTMLElement;
  /** Sits in Orion's middle and is one degree wide, so the sky is laid out in CSS alone. */
  origin: HTMLElement;
}

// Kept out of the graphics card, so they are still there after it restarts, such as when a laptop wakes up.
export const inMemory: CanvasRenderingContext2DSettings = { willReadFrequently: true };

/** The place, size, brightness, colour and speed of every star. Standing stars keep clear of the words. */
export function layStars({ sky, origin }: SkyParts, width: number, height: number, words: Box[]) {
  const page = sky.getBoundingClientRect(), middle = origin.getBoundingClientRect(), fade = height - page.height, phone = width <= 820;
  const clear = (x: number, y: number, room: number) => !words.some((box) => x > box.left - room && x < box.right + room && y > box.top - room && y < box.bottom + room);
  const position: number[] = [], radius: number[] = [], light: number[] = [], tint: number[] = [], speed: number[] = [], seed: number[] = [];
  const add = (x: number, y: number, r: number, l: number, t: number, v: number, s: number) => {
    position.push(x, y, 0);
    radius.push(r);
    light.push(l);
    tint.push(t);
    speed.push(v);
    seed.push(s);
  };
  // Stars thin out under the sky, where the page begins.
  const thinning = (y: number) => clamp((height - y) / fade);

  const named = [...sky.querySelectorAll("[data-star]")].map((mark) => mark.getBoundingClientRect());
  for (let i = 0; i < catalogue.length; i += 3) {
    const x = middle.left + (catalogue[i] / 100) * middle.width, y = middle.top - page.top + (catalogue[i + 1] / 100) * middle.width, magnitude = catalogue[i + 2] / 100;
    if (magnitude > faintest || x < 0 || y < 0 || x > width || y > height) continue;
    const flux = 10 ** (-0.288 * (magnitude - 1)), s = values[(i / 3) & 4095];
    const isNamed = named.some((mark) => Math.hypot(mark.left - x, mark.top - page.top - y) < 3);
    if (!isNamed && (s > thinning(y) || !clear(x, y, magnitude < 1 ? 26 : 10))) continue;
    add(x, y, clamp(0.55 + 0.7 * flux ** 0.6, 0.55, 1.75), clamp(flux * 2.1, isNamed ? 0.8 : 0.09, 3.4), s < 0.45 ? cool : s < 0.88 ? plain : warm, 0, s);
  }

  const random = seeded(17);
  for (let i = (width * height) / 5200; i > 0; i--) {
    const x = random() * width, y = random() * height, m = random(), s = random();
    if (s < thinning(y) && clear(x, y, 6)) add(x, y, 0.55, 0.07 + 0.26 * m ** 4, m < 0.5 ? cool : plain, 0, s);
  }
  // Nearer stars pass faster, so the page seems to travel.
  for (let i = (width * height) / (phone ? 5200 : 9000); i > 0; i--) {
    const x = random() * (width + 20), y = random() * height, near = random() ** 2.4, l = 0.28 + random() * 0.6, s = random(), t = random() < 0.3 ? cool : plain;
    if (s < thinning(y)) add(x, y, 0.4 + near * 0.5, l, t, 2.5 + near * 15, s);
  }
  return { position, radius, light, tint, speed, seed };
}

/** The same stars, standing still. They take over when the graphics card fails, so the sky is never empty. */
export function paintStars(canvas: HTMLCanvasElement, parts: SkyParts) {
  const { context, width, height } = plate(canvas, inMemory), words = skyWords(parts.sky);
  const { position, radius, light, tint, speed, seed } = layStars(parts, width, height, words);
  const colours = [colour("text"), colour("ink")];
  radius.forEach((r, i) => {
    const x = position[i * 3], y = position[i * 3 + 1];
    if (speed[i] && words.some((box) => x > box.left - 7 && x < box.right + 7 && y > box.top - 7 && y < box.bottom + 7)) return;
    context.fillStyle = colours[tint[i] === cool ? 1 : 0];
    context.globalAlpha = 1 - Math.exp(-light[i] * 1.25);
    if (speed[i] && seed[i] > crossed) {
      context.fillRect(x - 5, y - 0.5, 10, 1);
      context.fillRect(x - 0.5, y - 6, 1, 12);
      return;
    }
    context.beginPath();
    context.arc(x, y, r * 1.3, 0, 7);
    context.fill();
  });
}
