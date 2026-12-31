import { clamp, seeded } from "@/lib/math";
import { createPuffs, oval, type Pen } from "@/lib/pen";
import { noise, type Point } from "@/lib/plate";
import { drawCreature } from "./cast";

type Place = [x: number, y: number, z: number];
export interface Crater { at: Place; size: number; grown: number }

const drawnFor = 215, most = 78;

/** Craters all the way round the ball, so new ones come up as it turns. */
export function craters() {
  const random = seeded(88), all: Crater[] = [];
  for (let i = 0; all.length < 72 && i < 6000; i++) {
    const y = random() * 1.8 - 0.9, a = random() * Math.PI * 2, c = Math.sqrt(1 - y * y), at: Place = [c * Math.sin(a), y, c * Math.cos(a)];
    const size = all.length < 8 ? 0.14 + random() * 0.09 : all.length < 30 ? 0.065 + random() * 0.05 : 0.018 + random() * 0.02;
    if (all.every((other) => Math.hypot(...other.at.map((v, k) => v - at[k])) > (other.size + size) * 1.25)) all.push({ at, size, grown: 1 });
  }
  return all;
}

/** The Moon itself, turned by `spin`. `w` is how heavy the lines are. */
export function drawBall({ line, text, ink, paper }: Pen, R: number, w: number, spin: number, pits: Crater[]) {
  // The outline is gone over twice, like a real sketch.
  line(oval(0, 0, R, R, 26), { closed: true, fill: paper, width: 2.4, shake: 1.7, seed: 150 });
  line(oval(1.5 * w, -1, R * 0.992, R * 1.004, 24, 0.4), { closed: true, width: 1, strength: 0.45, shake: 3, seed: 180 });
  // The night side is pencil strokes that end at an uneven edge.
  const strokes = Math.round(R / (w < 0.7 ? 5.5 : 7));
  for (let i = 0; i < strokes; i++) {
    const v = -0.94 + (1.88 * (i + 0.5)) / strokes, half = Math.sqrt(1 - v * v), dark = i % 4 === 1;
    const from = half * (-0.12 + 0.26 * noise(i * 0.6, 3) + 0.07 * Math.sin(i * 1.7)) * R, to = half * 0.985 * R, lift = (to - from) * 0.16;
    if (to - from < 7) continue;
    line([[from, v * R + lift * 0.5], [(from + to) / 2, v * R + lift * 0.12], [to, v * R - lift * 0.5]],
      { width: dark ? 1.5 : 1.05, strength: dark ? 0.46 : 0.3, colour: i % 7 === 3 ? ink : text, shake: 1.6, seed: 200 + i });
  }
  const S = Math.sin(spin), C = Math.cos(spin);
  pits.forEach(({ at: [px, y, pz], size, grown }, i) => {
    const x = px * C + pz * S, z = pz * C - px * S, s = size * R * grown, seed = 300 + i * 4;
    if (z < 0.13 || s < 0.5) return;
    const turn = Math.atan2(y, x) + Math.PI / 2, strength = clamp((z - 0.13) * 4) * (x > 0.08 * Math.sqrt(1 - y * y) ? 0.5 : 1), big = size > 0.12;
    if (size < 0.04) return line(oval(x * R, y * R, Math.max(1.6, s), Math.max(1.2, s * z), 6, turn), { closed: true, width: 1.2 * w, strength: strength * 0.8, shake: 0.5, seed });
    line(oval(x * R, y * R, s, s * z, big ? 12 : 8, turn), { closed: true, width: (big ? 2.1 : 1.7) * w, strength, shake: big ? 1.3 : 0.8, seed });
    const wall = (far: number, a: number, b: number, width: number, faint: number, own: number) => line(Array.from({ length: 6 }, (_, j): Point => {
      const q = a + ((b - a) * j) / 5, ax = Math.cos(q) * s * far, ay = Math.sin(q) * s * far, c = Math.cos(turn), n = Math.sin(turn), u = ax * c + ay * n, v = (ay * c - ax * n) * z;
      return [x * R + u * c - v * n, y * R + u * n + v * c];
    }), { width: width * w, strength: strength * faint, shake: 0.7, seed: own });
    // The wall nearest the light is in shade.
    wall(0.74, 2.1, 4.1, 1.3, 0.7, seed + 1);
    if (big) {
      wall(0.52, 2.4, 3.8, 1.1, 0.5, seed + 2);
      wall(1.17, -0.7, 0.75, 1.1, 0.45, seed + 3);
    }
  });
}

export function createMoon(pen: Pen) {
  const pits = craters(), first = pits.length, dust = createPuffs(pen);

  const moon = {
    x: 0,
    y: 0,
    radius: 1,
    spin: 0,
    /** How fast it turns. The visitors change it. */
    rate: 0.035,
    shake: 0,
    /** A stone on its way: where it lands, in radii from the middle, where it comes from, and how far it has got. */
    stone: undefined as undefined | { x: number; y: number; from: number; size: number; t: number },
    /** The creature: which side it climbs up, and how far out it is. */
    guest: undefined as undefined | { angle: number; up: number },

    /** The stone lands: dust, a shake, and a crater that stays. */
    land() {
      const { x, y, size } = moon.stone!, { radius, spin } = moon, z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y));
      pits.push({ at: [x * Math.cos(spin) - z * Math.sin(spin), y, z * Math.cos(spin) + x * Math.sin(spin)], size: size * 1.25, grown: 0 });
      if (pits.length > most) pits.splice(first, 1);
      const w = clamp(radius / drawnFor, 0.62, 1);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + Math.random() * 0.5, v = (18 + Math.random() * 44) * w;
        dust.add(x * radius, y * radius, (3 + Math.random() * 4) * w, 1.3, Math.cos(a) * v, Math.sin(a) * v);
      }
      moon.stone = undefined;
    },

    draw(now: number, seconds: number, target: Point) {
      const { radius: R, stone, guest } = moon, w = clamp(R / drawnFor, 0.62, 1);
      moon.spin += moon.rate * seconds;
      const x = moon.x + Math.sin(now / 90) * moon.shake * 7 + Math.sin(now / 5200) * 4, y = moon.y + Math.cos(now / 70) * moon.shake * 5 + Math.cos(now / 4100) * 6;
      pen.at(x, y, 0, 1, 1, () => {
        // The creature comes first, so the Moon hides the rest of it.
        if (guest) {
          const turn = guest.angle + Math.PI / 2, ex = target[0] - x - Math.cos(guest.angle) * R, ey = target[1] - y - Math.sin(guest.angle) * R, e = Math.hypot(ex, ey) || 1;
          const look: Point = [(ex * Math.cos(turn) + ey * Math.sin(turn)) / e, (-ex * Math.sin(turn) + ey * Math.cos(turn)) / e];
          pen.at(0, 0, turn, 1, 1, () => pen.at(0, -R + (34 - 60 * guest.up) * w, 0, w, w, () => drawCreature(pen, look, now % 2300 > 2120)));
        }
        drawBall(pen, R, w, moon.spin, pits);
        if (guest) pen.at(0, 0, guest.angle + Math.PI / 2, 1, 1, () => pen.faded((guest.up - 0.25) * 3, () => pen.at(0, -R, 0, w, w, () => {
          for (const hand of [-37, 37]) for (let i = -1; i < 2; i++) pen.line(oval(hand + i * 6.5, 3 + Math.abs(i) * 1.5, 3.6, 7, 7), { closed: true, fill: pen.paper, width: 1.6, shake: 0.5 });
        })));
        if (stone) drawStone(stone, R);
        dust.draw(seconds);
      });
      for (const pit of pits) pit.grown = Math.min(1, pit.grown + seconds * 2.5);
    },
  };

  function drawStone({ x, y, from, size, t }: NonNullable<typeof moon.stone>, R: number) {
    const c = Math.cos(from), n = Math.sin(from), far = (1 - t) * 2.6, px = (x + c * far) * R, py = (y + n * far) * R, r = Math.max(5, size * R);
    for (const side of [-0.6, 0, 0.6]) {
      const end = 3.6 - Math.abs(side);
      pen.line([[px + c * r * 1.3 - n * side * r, py + n * r * 1.3 + c * side * r], [px + c * r * end - n * side * r, py + n * r * end + c * side * r]], { width: 1.4, strength: 0.7, colour: side ? pen.text : pen.ink });
    }
    pen.line(oval(px, py, r, r * 0.86, 7, t * 5), { closed: true, fill: pen.paper, width: 1.9 });
  }

  return moon;
}
