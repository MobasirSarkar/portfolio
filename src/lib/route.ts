import { clamp } from "./math";

export type Spot = [x: number, y: number];
/** Something to fly around. A low `weight` may be crossed now and then. */
export interface Box { left: number; top: number; right: number; bottom: number; weight: number }
export interface Route { points: Spot[]; length: number }

interface Trip {
  width: number;
  height: number;
  boxes: Box[];
  /** Half the size of whatever flies, kept free on both sides. */
  room: number;
  /** How many times the path changes direction, where there is room for it. */
  bends: number;
  /** Places the path has to start with, instead of coming in over an edge. */
  from?: Spot[];
  /** Fly once round in a circle on the way. */
  loop?: boolean;
}

const step = 12, tries = 240, sharpest = 0.15;
/** How much of the sky's height a path should use, so nobody only goes left and right. */
const steepest = 0.36;

/** A smooth curve through every place, as points `step` pixels apart. */
export function curve(places: Spot[]): Route {
  const all = [places[0], ...places, places.at(-1)!], fine: Spot[] = [];
  for (let i = 1; i < all.length - 2; i++) {
    const [a, b, c, d] = [all[i - 1], all[i], all[i + 1], all[i + 2]];
    for (let j = 0; j < 40; j++) {
      const t = j / 40, u = t * t, v = u * t;
      const at = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v);
      fine.push([at(0), at(1)]);
    }
  }
  fine.push(places.at(-1)!);
  const points = [fine[0]];
  let left = step;
  for (let i = 1; i < fine.length; i++) {
    let [x, y] = fine[i - 1];
    const [ex, ey] = fine[i];
    for (let far = Math.hypot(ex - x, ey - y); far >= left; far = Math.hypot(ex - x, ey - y)) {
      x += ((ex - x) / far) * left;
      y += ((ey - y) / far) * left;
      points.push([x, y]);
      left = step;
    }
    left -= Math.hypot(ex - x, ey - y);
  }
  return { points, length: (points.length - 1) * step };
}

/** Where a route has got to, from 0 to 1, and which way it is heading. */
export function along({ points }: Route, t: number) {
  const at = clamp(t) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(at)), f = at - i;
  const [a, b] = [points[i], points[i + 1]], [c, d] = [points[Math.max(0, i - 2)], points[Math.min(points.length - 1, i + 3)]];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, angle: Math.atan2(d[1] - c[1], d[0] - c[0]) };
}

/** Lower is better: words crossed, corners too sharp to fly, long detours, only cutting a corner of the sky, and flying level. */
function cost({ points, length }: Route, { width, height, boxes, room }: Trip) {
  let total = (Math.max(0, length - 2.6 * width) / width) * 20, last: number | undefined, seen = 0, top = height, bottom = 0;
  points.forEach(([x, y], i) => {
    if (x > 0 && x < width && y > 0) {
      seen += step;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    for (const box of boxes) if (inside(box, x, y, room)) total += box.weight;
    if (y > height - room) total += 4;
    if (!i) return;
    const angle = Math.atan2(y - points[i - 1][1], x - points[i - 1][0]);
    if (last !== undefined && Math.abs(Math.atan2(Math.sin(angle - last), Math.cos(angle - last))) > sharpest) total += 12;
    last = angle;
  });
  return total + Math.max(0, 1 - seen / (0.8 * Math.max(width, height))) * 60 + Math.max(0, steepest - (bottom - top) / height) * 60;
}

const inside = (box: Box, x: number, y: number, gap: number) => x > box.left - gap && x < box.right + gap && y > box.top - gap && y < box.bottom + gap;

/**
 * A different path every time: in over one edge, round a few random places, out over another.
 * Many are tried, and the one that stays clearest of the words is flown. Nothing leaves over the
 * bottom, because the page goes on there.
 */
export function plan(trip: Trip, random: () => number = Math.random): Route {
  const { width, height, boxes, room, bends, from, loop } = trip, out = room * 2.5;
  const between = (a: number, b: number) => a + random() * (b - a);
  const words = boxes.filter((box) => box.weight === 1);
  const edges = [
    (): Spot => [-out, between(0, height * 0.75)],
    (): Spot => [width + out, between(0, height * 0.75)],
    (): Spot => [between(width * 0.06, width * 0.94), -out],
  ];
  const place = (): Spot => [between(room, width - room), between(room, height * 0.88)];
  const isFree = (x: number, y: number, gap: number) => !words.some((box) => inside(box, x, y, gap));

  /** A place that can be reached in a straight line without crossing words, and without turning back sharply. */
  function reach(places: Spot[], make: () => Spot) {
    const [x, y] = places.at(-1)!, before = places.at(-2);
    let spot = make();
    for (let i = 0; i < 24; i++, spot = make()) {
      const dx = spot[0] - x, dy = spot[1] - y, far = Math.hypot(dx, dy), steps = Math.ceil(far / 40);
      if (far < width * 0.22 || (before && dx * (x - before[0]) + dy * (y - before[1]) < -0.2 * far * Math.hypot(x - before[0], y - before[1]))) continue;
      if (Array.from({ length: steps }, (_, j) => (j + 1) / steps).every((t) => isFree(x + dx * t, y + dy * t, room))) break;
    }
    return spot;
  }

  // The path should visit one spot anywhere in the open sky, so all of the sky gets its turn. Later tries give up on it.
  const r = loop ? between(45, 85) : 0;
  let goal = place();
  for (let i = 0; i < 90 && !isFree(...goal, room + r); i++) goal = place();
  let best: Route | undefined, least = Infinity;
  for (let i = 0; i < tries && least > 0.5; i++) {
    const enter = Math.floor(random() * edges.length), leave = (enter + 1 + Math.floor(random() * (edges.length - 1))) % edges.length;
    const places = from ? [...from] : [edges[enter]()], turns = Math.max(1, bends - Math.floor((i / tries) * bends)), visit = i < tries * 0.6 ? Math.floor(random() * turns) : -1;
    for (let j = 0; j < turns; j++) {
      const [x, y] = j === visit ? goal : reach(places, place);
      if (!loop || j !== visit) {
        places.push([x, y]);
        continue;
      }
      // Once round the place, setting off the way it came in.
      const [px, py] = places.at(-1)!, way = random() < 0.5 ? -1 : 1, a = Math.atan2(y - py, x - px) - (way * Math.PI) / 2;
      for (let k = 0; k < 7; k++) places.push([x + Math.cos(a + (way * k * Math.PI) / 3) * r, y + Math.sin(a + (way * k * Math.PI) / 3) * r]);
    }
    const route = curve([...places, reach(places, edges[leave])]), price = cost(route, trip);
    if (price < least) [best, least] = [route, price];
  }
  return best!;
}
