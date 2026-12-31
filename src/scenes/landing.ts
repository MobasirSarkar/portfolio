import { clamp, seeded } from "@/lib/math";
import { between, createPuffs, ease, mix, oval, type Pen } from "@/lib/pen";
import { still, type Point } from "@/lib/plate";
import { drawCreature, drawShip } from "./cast";

/** How far the ship's middle is above the ground when it stands, for a ship of size 1. */
export const standing = 67;

/** The least size of the ship when it stands here, so it is no smaller than the one who meets it. */
export const landedSize = 0.66;

const ground = (x: number, width: number, height: number) => {
  const q = (x / width - 0.62) * 2;
  return height * 0.52 + q * q * Math.min(74, width * 0.05) + 3 * Math.sin(x / 47);
};

/** Where the ship comes down, on a canvas of this size. */
export function pad(width: number, height: number): Point {
  const x = width < 820 ? width * 0.7 : width * 0.74;
  return [x, ground(x, width, height)];
}

/** The Moon at the end of every page. Someone comes out from behind it when the ship has landed. */
export function createLanding() {
  let out = 0, before = false, puffs: ReturnType<typeof createPuffs> | undefined;

  /** `parked` is the size of a ship to draw standing here, when none flies in. */
  return (pen: Pen, now: number, seconds: number, landed: boolean, parked?: number) => {
    const { line, dot, width, height, ink, paper } = pen, random = seeded(71), [x, y] = pad(width, height), small = width < 820, size = small ? 0.62 : 0.92;
    puffs ??= createPuffs(pen);
    if (landed && !before && seconds) for (let i = 0; i < 12; i++) puffs.add(x + between(-14, 14), y - 4, between(3, 7), between(0.9, 1.7), (i % 2 ? 1 : -1) * between(30, 120), between(-26, -4));
    before = landed;
    out = still() ? 1 : clamp(out + (landed ? seconds / 0.9 : -seconds / 0.4));

    // It comes first, so the Moon hides the rest of it.
    const gx = x - (small ? 92 : 178), gy = ground(gx, width, height), up = ease(out);
    if (out) pen.at(gx, gy + mix(46, -28, up) * size, -0.06, size, size, () => drawCreature(pen, [0.95, -0.15], now % 2700 > 2540));

    const horizon: Point[] = Array.from({ length: 33 }, (_, i): Point => { const at = -10 + ((width + 20) * i) / 32; return [at, ground(at, width, height)]; });
    line([...horizon, [width + 10, height + 10], [-10, height + 10]], { fill: paper, width: 0.01, strength: 0, straight: true, seed: 1 });
    line(horizon, { width: 2.4, seed: 2 });
    if (out > 0.5) for (const hand of [-37, 37]) for (let i = -1; i < 2; i++) pen.faded((out - 0.5) * 3, () => line(oval(gx + (hand + i * 6.5) * size, ground(gx + hand * size, width, height) + 2, 3.6 * size, 7 * size, 7), { closed: true, fill: paper, width: 1.5, shake: 0.4, seed: 5 + i }));
    // Pencil strokes that follow the ground, and craters seen from the side.
    for (let i = 0; i < width / 16; i++) {
      const at = random() * width, down = 9 + random() ** 1.5 * height * 0.4, long = 24 + random() * 80;
      line([0, 0.5, 1].map((q): Point => [at + long * q, ground(at + long * q, width, height) + down]), { width: 1.1, strength: 0.5 - down / (height * 1.1), seed: 20 + i });
    }
    for (let i = 0; i < width / 110; i++) {
      const at = ((i + 0.2 + random() * 0.6) * width) / Math.floor(width / 110), a = 13 + random() * 24, down = 20 + random() * height * 0.24, cy = ground(at, width, height) + down;
      if (Math.abs(at - x) < 70 + a && down < 40) continue;
      line(oval(at, cy, a, a * 0.26, 12), { closed: true, fill: paper, width: 1.7, strength: 0.85, seed: 200 + i * 2 });
      line([[at - a * 0.62, cy - a * 0.03], [at, cy - a * 0.13], [at + a * 0.62, cy - a * 0.03]], { width: 1.1, strength: 0.5, seed: 201 + i * 2 });
    }
    // Two lights show where to come down.
    for (const side of [-1, 1]) {
      const at = x + side * (small ? 44 : 66), base = ground(at, width, height);
      line([[at, base + 3], [at, base - 9]], { width: 1.6, seed: 300 + side });
      dot(at, base - 12, 2.8, ink);
    }
    if (parked) pen.at(x, y - standing * parked, -Math.PI / 2, parked, parked, () => drawShip(pen, { thrust: 0, look: [0, -0.6], blink: false, legs: 1, lit: false }));
    puffs.draw(seconds);
  };
}
