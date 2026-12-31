import { oval, type Pen } from "@/lib/pen";
import type { Point } from "@/lib/plate";

/** Everyone who flies past, drawn around 0,0. The ship is about 120 pixels long and points right. */

export interface Ship {
  thrust: number;
  look: Point;
  blink: boolean;
  /** How far the legs are out, from 0 to 1. */
  legs?: number;
  /** Whether the engine burns. */
  lit?: boolean;
}

export function drawShip(pen: Pen, { thrust, look, blink, legs = 0, lit = true }: Ship) {
  const { line, dot, jitter, ink, paper } = pen, solid = { closed: true, fill: paper };
  const flame = 16 + thrust * 30 + jitter(3, 5) * 12;
  if (lit) {
    line([[-54, -7], [-62 - flame * 0.4, -6 + jitter(1, 6) * 4], [-60 - flame, jitter(2, 7) * 6], [-62 - flame * 0.4, 6 + jitter(4, 6) * 4], [-54, 7]], { colour: ink });
    line([[-56, -2], [-60 - flame * 0.45, jitter(5, 5) * 3], [-56, 3]], { colour: ink, width: 1.6 });
  }
  if (legs) for (const side of [-1, 1]) {
    const foot = -38 - 29 * legs;
    line([[-30, side * 14], [foot, side * (18 + 16 * legs)]], { width: 2 });
    line([[foot, side * (11 + 16 * legs)], [foot, side * (25 + 16 * legs)]], { width: 2.2 });
  }
  // Fins, engine, body
  line([[-10, -20], [-24, -38], [-44, -45], [-42, -30], [-38, -14]], solid);
  line([[-22, -25], [-32, -36], [-40, -40]], { width: 1.2, strength: 0.6 });
  line([[-8, 19], [-24, 36], [-46, 42], [-43, 28], [-38, 13]], solid);
  line([[-46, -9], [-55, -13], [-57, 0], [-55, 13], [-46, 9]], solid);
  line([[64, 1], [50, -11], [26, -20.5], [-5, -23.5], [-34, -18], [-47, -9], [-48, 1], [-46, 10], [-33, 18], [-4, 22.5], [26, 19], [50, 11]], { ...solid, width: 2.3 });
  line([[41, -14.5], [45, 0], [41, 14]], { width: 1.7 });
  line([[-29, -19.5], [-25, 0], [-29, 18.5]], { width: 1.7 });
  line([[-34, -17], [-30.5, 0], [-34, 17]], { width: 1.2, strength: 0.7 });
  line([[-22, 1], [-40, -1], [-62, 4]], { width: 2.4 });
  for (let i = 0; i < 5; i++) line([[-16 + i * 8, 20.5 - i * 0.2], [-11 + i * 8, 14 + i * 0.3]], { width: 1.1, strength: 0.55, shake: 0.6 });
  line([[26, -20], [24, -30], [27, -37]], { width: 1.5 });
  dot(27.5, -39, 2.3, ink);
  for (const x of [-14, -7]) dot(x, -13, 0.9);
  // The window and the pilot, who watches the visitor's pointer
  line(oval(12, -2, 15), { ...solid, tone: 0 });
  line(oval(12, -2, 11.6), { closed: true, width: 1.4 });
  line([[4, 6], [6, -1], [12, -6], [18, -1], [20, 6]], { width: 1.6, shake: 0.5 });
  const x = 12 + look[0] * 2.6, y = 0.6 + look[1] * 2;
  for (const side of [-1, 1]) {
    if (blink) line([[x + side * 1.8, y + 0.4], [x + side * 4.6, y]], { width: 1.4, shake: 0.2 });
    else dot(x + side * 3, y, 1.5);
  }
  line([[x - 2, y + 4.6], [x, y + 5.5], [x + 2.2, y + 4.4]], { width: 1.1, shake: 0.3 });
}

export interface Rock { radius: number; shape: Point[]; pits: [x: number, y: number, a: number, b: number, turn: number][]; tail: [offset: number, start: number, length: number][] }

/** No two meteorites are the same. */
export function createRock(radius: number, random: () => number = Math.random): Rock {
  const between = (a: number, b: number) => a + random() * (b - a);
  return {
    radius,
    shape: Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2, r = radius * between(0.8, 1.16);
      return [Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.92];
    }),
    pits: Array.from({ length: radius > 26 ? 4 : 3 }, (_, i) => {
      const a = i * 2.3 + random(), r = radius * between(0.28, 0.55), size = radius * between(0.13, 0.27);
      return [Math.cos(a) * r, Math.sin(a) * r * 0.85, size, size * 0.75, random() * 3];
    }),
    tail: Array.from({ length: 7 }, (_, i) => {
      const side = ((i % 2 ? 1 : -1) * Math.ceil(i / 2)) / 3.6;
      return [side * radius, Math.sqrt(1 - side * side) * 1.12 + 0.12, between(1.1, 3.4) * radius * (1.25 - Math.abs(side) * 0.7)];
    }),
  };
}

export function drawRock(pen: Pen, { radius, shape, pits, tail }: Rock, heading: number, turn: number) {
  const { line, jitter, ink, text, paper } = pen;
  pen.at(0, 0, heading, 1, 1, () => tail.forEach(([offset, start, length], i) =>
    line([[-radius * start, offset], [-radius * start - length * 0.5, offset + jitter(i, 9) * 2], [-radius * start - length + jitter(i, 8) * 10, offset * 0.86]],
      { width: i % 3 ? 1.3 : 2, strength: 0.35 + 0.5 * (1 - i / tail.length), colour: i % 3 === 1 ? ink : text })));
  pen.at(0, 0, turn, 1, 1, () => {
    line(shape, { closed: true, fill: paper, width: 2.2 });
    for (const [x, y, a, b, t] of pits) {
      line(oval(x, y, a, b, 7, t), { closed: true, width: 1.5, shake: 0.6 });
      line([[x - a * 0.5, y + b * 0.25], [x, y + b * 0.55], [x + a * 0.5, y + b * 0.2]], { width: 1, strength: 0.6, shake: 0.4 });
    }
  });
}

export function drawSatellite({ line, dot, ink, paper }: Pen) {
  const solid = { closed: true, fill: paper };
  for (const side of [-1, 1]) {
    const x = side > 0 ? 24 : -68;
    line([[side * 13, 0], [side * 24, 0]]);
    line([[x, -13], [x + 22, -13.5], [x + 44, -13], [x + 44, 0], [x + 44, 13], [x + 22, 13.5], [x, 13], [x, 0]], { ...solid, shake: 0.7 });
    for (let i = 1; i < 4; i++) line([[x + i * 11, -13], [x + i * 11, 13]], { width: 1.1, strength: 0.7, colour: ink });
    line([[x, 0], [x + 44, 0]], { width: 1.1, strength: 0.7, colour: ink });
  }
  line([[-13, -16], [0, -17], [13, -16], [13.5, 0], [13, 16], [0, 17], [-13, 16], [-13.5, 0]], solid);
  for (const y of [-10, -4]) line([[-9, y], [9, y]], { width: 1.1, strength: 0.7 });
  line([[0, 17], [0, 23]]);
  line([[-12, 23], [-7, 30], [0, 32], [7, 30], [12, 23]], { fill: paper });
  line([[-12, 23], [0, 25], [12, 23]], { width: 1.4 });
  line([[0, 31], [0, 39]], { width: 1.4 });
  dot(0, 40, 1.8, ink);
  line([[5, -17], [9, -30]], { width: 1.3 });
}

export function drawAstronaut({ line, dot, ink, paper }: Pen, now: number) {
  const wave = Math.sin((now / 1000) * 3.4) * 7, solid = { closed: true, fill: paper }, open = { fill: paper };
  line([[-13, 10], [-34, 24], [-40, 48], [-62, 44], [-66, 24], [-88, 30], [-104, 56]], { width: 1.4, strength: 0.7, colour: ink });
  line([[-19, -6], [-21, 10], [-18, 23], [-10, 24], [-9, -7]], solid);
  line([[-9, 20], [-15, 34], [-13, 48], [-20, 51], [-19, 55], [-6, 54], [-4, 38], [0, 26]], open);
  line([[1, 26], [7, 37], [15, 46], [12, 52], [16, 54], [25, 47], [17, 34], [10, 20]], open);
  line([[-12, -6], [-14, 8], [-11, 24], [0, 28], [11, 24], [13, 8], [11, -6]], solid);
  line([[-11, -3], [-20, 10], [-26, 17], [-22, 22], [-14, 16], [-9, 8]], open);
  line([[10, -4], [21, -12], [26 + wave * 0.4, -27], [32 + wave * 0.5, -29], [34 + wave * 0.4, -23], [29, -7], [13, 5]], open);
  line(oval(0, -20, 17, 16.5, 10), { ...solid, width: 2.2 });
  line(oval(3, -19.5, 11.5, 9.5, 9), { closed: true, width: 1.6 });
  line([[-2, -24], [2, -26], [6, -25.5]], { width: 1.4, strength: 0.8, colour: ink });
  line([[-6, 6], [6, 6], [6, 14], [-6, 14]], { closed: true, width: 1.3, shake: 0.5 });
  dot(-2, 10, 1.1, ink);
  dot(2.5, 10, 1.1);
}

/** Lives behind the Moon. Its feet are at 0,34. */
export function drawCreature({ line, dot, ink, paper }: Pen, look: Point, blink: boolean) {
  line([[-13, -14], [-19, -31], [-25, -35]], { width: 1.7 });
  line([[12, -15], [16, -33], [23, -38]], { width: 1.7 });
  dot(-26, -36, 3, ink);
  dot(24, -39, 3, ink);
  line([[-31, 34], [-30, 6], [-20, -13], [0, -18], [20, -13], [30, 6], [31, 34]], { fill: paper, width: 2.2 });
  for (const x of [-11, 11]) {
    if (blink) line([[x - 6, 1], [x, 2.5], [x + 6, 1]], { width: 1.6, shake: 0.4 });
    else {
      line(oval(x, 0, 7.5, 8, 8), { closed: true, width: 1.6, shake: 0.6 });
      dot(x + look[0] * 3, look[1] * 3, 2.7);
    }
  }
  line([[-5, 13], [0, 15], [6, 12.5]], { width: 1.5, shake: 0.5 });
}
