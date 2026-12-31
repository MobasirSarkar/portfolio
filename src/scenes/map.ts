import { seeded } from "@/lib/math";
import { oval, type Pen } from "@/lib/pen";
import { colour, noise, type Point } from "@/lib/plate";
import type { Town } from "@/lib/roads";

/** The Moon from above: stones, craters lit from the upper left, and the roads between them. */
export function drawMap(pen: Pen, { craters, places, reachable }: Town) {
  const { line, dot, width, height, paper } = pen, random = seeded(12), edge = colour("shade");
  for (const { x, y, r } of craters) {
    const big = r > 30;
    line(oval(x, y, r, r * 0.97, big ? 16 : 9, r), { closed: true, width: big ? 1.9 : 1.6, strength: 0.72, shake: big ? 2 : 1.2 });
    if (big) line(oval(x + 1, y - 1, r * 1.05, r, 15, r + 1), { closed: true, width: 1, strength: 0.4, shake: 3 });
    // The wall nearest the light is in shade.
    const strokes = Math.round(r / 5.5);
    for (let i = 0; i < strokes; i++) {
      const v = -0.84 + (1.5 * (i + 0.5)) / strokes, half = Math.sqrt(1 - v * v) * 0.93, to = -half + half * (0.62 + 0.5 * noise(i * 0.7 + x, y)) * (1 - 0.35 * Math.abs(v));
      line([[x - half * r, y + v * r + 2], [x + to * r, y + v * r - 2]], { width: 1.15, strength: i % 3 ? 0.4 : 0.55, shake: 1.4 });
    }
    if (big) line(Array.from({ length: 6 }, (_, i): Point => { const a = -0.5 + i * 0.32; return [x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78]; }), { width: 1.1, strength: 0.5 });
  }
  for (let i = 0; i < (width * height) / 5200; i++) {
    const x = 8 + random() * (width - 16), y = 8 + random() * (height - 16), kind = random(), r = 1.6 + random() * 2.6;
    if (craters.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + 9)) continue;
    if (kind < 0.4) pen.faded(0.5, () => dot(x, y, 0.9));
    else if (kind < 0.7) line(oval(x, y, r, r * 0.8, 6), { closed: true, width: 1.1, strength: 0.5, shake: 0.6 });
    else line([[x, y], [x + 7 + r, y - 2], [x + 15 + r * 3, y]], { width: 1.1, strength: 0.35 });
  }

  const roads = reachable.flatMap((a) => places[a].roads.filter(([b]) => a < b).map(([b]): Point[] => {
    const p = places[a], q = places[b], bend = (noise(p.x, q.y) - 0.5) * 5;
    return [[p.x, p.y], [(p.x + q.x) / 2 + bend, (p.y + q.y) / 2 - bend], [q.x, q.y]];
  }));
  // Both sides of every road first, then clear paper between them, so crossings stay open.
  const first = craters.length * 14;
  for (const [wide, tone] of [[10.8, edge], [8, paper]] as const) roads.forEach((road, i) => line(road, { width: wide, colour: tone, shake: 0.6, seed: 900 + i, step: first + i }));
}

export interface Car { number: number; x: number; y: number; angle: number; chosen: boolean; refused: boolean }

/** A rover from above, with its number. */
export function drawCar(pen: Pen, { number, x, y, angle, chosen, refused }: Car) {
  const { line, text, ink, paper } = pen, tone = chosen ? ink : text;
  pen.faded(refused ? 0.55 : 1, () => {
    pen.at(x, y, angle, 1, 1, () => {
      for (const wheel of [-9, 0, 9]) for (const side of [-9, 9]) line([[wheel - 2.5, side], [wheel + 2.5, side]], { width: 4, colour: tone, shake: 0.4 });
      line([[-14, -6], [0, -6.5], [14, -5.5], [15, 0], [14, 5.5], [0, 6.5], [-14, 6]], { closed: true, width: 1.9, colour: tone, fill: chosen ? ink : paper, shake: 0.5 });
      line([[6, -4], [7.5, 0], [6, 4]], { width: 1.7, colour: chosen ? paper : tone, shake: 0.3 });
    });
    pen.write(String(number), x, y - 16, { size: 17, face: "font", colour: tone, align: "center" });
    if (refused) line([[x - 14, y - 11], [x + 14, y + 11]], { width: 2.4 });
  });
}
