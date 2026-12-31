import { expect, test } from "bun:test";
import { seeded } from "../src/lib/math";
import { along, curve, plan, type Box } from "../src/lib/route";

const width = 1440, height = 900, room = 60;
const words: Box[] = [
  { left: 160, top: 480, right: 990, bottom: 720, weight: 1 },
  { left: 200, top: 150, right: 400, bottom: 230, weight: 1 },
  { left: 540, top: 140, right: 770, bottom: 210, weight: 1 },
];
const random = seeded(7);
const routes = Array.from({ length: 60 }, (_, i) => plan({ width, height, boxes: words, room, bends: 1 + (i % 3), loop: i % 4 === 0 }, random));
const outside = ([x, y]: [number, number]) => x < 0 || x > width || y < 0;

test("every path comes in from outside and leaves again, never over the bottom", () => {
  for (const { points } of routes) {
    expect(outside(points[0])).toBe(true);
    expect(outside(points.at(-1)!)).toBe(true);
    expect(Math.max(...points.map(([, y]) => y))).toBeLessThan(height);
  }
});

test("paths keep off the words almost all of the time", () => {
  const over = routes.map(({ points }) => points.filter(([x, y]) => words.some((b) => x > b.left && x < b.right && y > b.top && y < b.bottom)).length / points.length);
  expect(over.filter((share) => share === 0).length).toBeGreaterThanOrEqual(54);
  expect(Math.max(...over)).toBeLessThan(0.2);
});

test("paths cross the sky instead of cutting a corner", () => {
  for (const { points } of routes) expect(points.filter((point) => !outside(point)).length * 12).toBeGreaterThan(width * 0.5);
});

test("paths go every way, not only left and right", () => {
  const ways = new Set(routes.flatMap((route) => [0.2, 0.4, 0.6, 0.8].map((t) => Math.round((along(route, t).angle / Math.PI) * 4 + 8) % 8)));
  expect(ways.size).toBe(8);
});

test("a path starts with the places it was given", () => {
  const { points } = plan({ width, height, boxes: words, room, bends: 1, from: [[-80, 420], [600, 400]] }, random);
  expect(points[0]).toEqual([-80, 420]);
  expect(Math.min(...points.map(([x, y]) => Math.hypot(x - 600, y - 400)))).toBeLessThan(12);
});

test("points along a path are evenly spaced, so speed stays even", () => {
  const { points } = curve([[0, 0], [300, 200], [700, 40]]);
  for (let i = 1; i < points.length; i++) expect(Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])).toBeCloseTo(12, 0);
});
