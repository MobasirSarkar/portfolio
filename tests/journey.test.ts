import { expect, test } from "bun:test";
import { journey, pace, shipSize, type Page } from "@/lib/journey";
import { along } from "@/lib/route";

const bands = [0, 1500, 2900, 4300, 5000, 7000, 7900], gap = 128;
const page = (width: number, left: number): Page => ({ width, left, right: width - left, gaps: bands.map((top) => ({ top, bottom: top + gap })), hover: [width * 0.74, 8500] });
const inBand = (y: number) => bands.some((top) => y > top && y < top + gap);
/** The corners of the ship around its middle, for size 1. */
const outline = [[64, 0], [10, 24], [10, -24], [-46, 42], [-44, -45], [-57, 13], [-57, -13]];

for (const [name, width, left] of [["wide", 1900, 390], ["laptop", 1425, 152], ["small laptop", 1351, 115], ["narrow margins", 1265, 72], ["tablet", 1024, 24], ["phone", 390, 20]] as const)
  test(`the ship never flies over the text: ${name}`, () => {
    const trip = page(width, left), size = shipSize(trip), way = journey(trip), over: string[] = [];
    for (let i = 0; i <= way.points.length * 2; i++) {
      const { x, y, angle } = along(way, i / way.points.length / 2), c = Math.cos(angle) * size, n = Math.sin(angle) * size;
      for (const [a, b] of outline) {
        const px = x + a * c - b * n, py = y + a * n + b * c;
        if (py > 0 && py < 8250 && px > left && px < width - left && !inBand(py)) over.push(`${Math.round(px)},${Math.round(py)}`);
      }
    }
    expect(over).toEqual([]);
    const [x, y] = way.points.at(-1)!;
    expect(Math.hypot(x - trip.hover[0], y - trip.hover[1])).toBeLessThan(13);
  });

test("the ship keeps an even pace, and has arrived at the end of the page", () => {
  for (const [width, left, height] of [[1425, 152, 900], [390, 20, 844], [1900, 390, 1300]] as const) {
    const trip = page(width, left), way = journey(trip), top = height + 400, end = top + 8650 - height, goal = pace(way, trip.gaps, { top, height, end });
    let before = 0, most = 0;
    for (let y = 0; y <= end - 100; y += 20) {
      const now = goal(y);
      expect(now).toBeGreaterThanOrEqual(before);
      most = Math.max(most, (now - before) / 20);
      before = now;
    }
    expect(most).toBeLessThan(4.1);
    expect(goal(end)).toBe(way.length);
  }
});
