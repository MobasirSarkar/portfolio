import { clamp, seeded } from "./math";

export interface Crater { x: number; y: number; r: number }
export interface Place { x: number; y: number; roads: [to: number, length: number][] }
export interface Town { craters: Crater[]; places: Place[]; reachable: number[]; cars: number[]; rider: number }
export interface Choice { car: number; drive: number; path: number[] }
export type Rule = "line" | "road";

/** The best free car for the rider, by straight line or by the real length of the drive. */
export function dispatch({ places, cars, rider }: Pick<Town, "places" | "cars" | "rider">, rule: Rule, refused: ReadonlySet<number> = new Set()): Choice | null {
  const drive = new Map([[rider, 0]]), towards = new Map<number, number>(), open = new Set([rider]);
  while (open.size) {
    let here = -1, best = Infinity;
    for (const place of open) if (drive.get(place)! < best) best = drive.get((here = place))!;
    open.delete(here);
    for (const [to, length] of places[here].roads)
      if (best + length < (drive.get(to) ?? Infinity)) {
        drive.set(to, best + length);
        towards.set(to, here);
        open.add(to);
      }
  }
  const from = places[rider];
  const cost = (car: number) => (rule === "road" ? drive.get(car)! : Math.hypot(places[car].x - from.x, places[car].y - from.y));
  const [car] = cars.filter((c) => !refused.has(c) && drive.has(c)).sort((a, b) => cost(a) - cost(b));
  if (car === undefined) return null;
  const path = [car];
  while (path.at(-1) !== rider) path.push(towards.get(path.at(-1)!)!);
  return { car, drive: drive.get(car)!, path };
}

/** Lays craters, then roads that go around them, then cars and a rider where the two rules disagree most. */
export function buildTown(width: number, height: number): Town {
  const random = seeded(91), small = width < 600;
  const craters: Crater[] = [];
  for (let i = 0; i < 400 && craters.length < (small ? 9 : 22); i++) {
    const r = craters.length < (small ? 2 : 5) ? 46 + random() * 34 : 14 + random() * 22;
    const x = random() * width, y = random() * height;
    if (craters.every((c) => Math.hypot(c.x - x, c.y - y) > c.r + r + 22)) craters.push({ x, y, r });
  }

  const columns = Math.max(5, Math.round(width / 84)), rows = Math.round(height / 76);
  const places: (Place & { clear: boolean })[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const x = ((i + 0.5) * width) / columns + (random() - 0.5) * 34, y = ((j + 0.5) * height) / rows + (random() - 0.5) * 30;
      places.push({
        x: clamp(x, 18, width - 18), y: clamp(y, 40, height - 24), roads: [],
        clear: craters.every((c) => Math.hypot(c.x - x, c.y - y) > c.r * 1.12 + 6),
      });
    }

  const blocked = (a: Place, b: Place) => craters.some((c) => {
    const t = clamp(((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2));
    return Math.hypot(a.x + (b.x - a.x) * t - c.x, a.y + (b.y - a.y) * t - c.y) < c.r * 1.1 + 4;
  });
  const join = (i: number, j: number) => {
    const a = places[i], b = places[j];
    if (!a.clear || !b.clear || blocked(a, b) || random() <= 0.2) return;
    const length = Math.hypot(a.x - b.x, a.y - b.y);
    a.roads.push([j, length]);
    b.roads.push([i, length]);
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < columns; i++) {
      const here = j * columns + i;
      if (i < columns - 1) join(here, here + 1);
      if (j < rows - 1) join(here, here + columns);
      if (i < columns - 1 && j < rows - 1 && random() < 0.16) join(here, here + columns + 1);
    }

  let reachable: number[] = [];
  const seen = new Set<number>();
  places.forEach((_, start) => {
    if (seen.has(start)) return;
    const group = [start];
    seen.add(start);
    for (const place of group) for (const [to] of places[place].roads) if (!seen.has(to)) seen.add(to), group.push(to);
    if (group.length > reachable.length) reachable = group;
  });

  let cars = reachable.slice(1, 8), rider = reachable[0], widest = 0;
  for (let i = 0; i < 500; i++) {
    const [r, ...c] = reachable.map((p) => [random(), p]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, p]) => p);
    const town = { places, cars: c, rider: r }, near = dispatch(town, "line"), quick = dispatch(town, "road");
    if (!near || !quick || near.car === quick.car || places[r].x < width * 0.25 || places[r].x > width * 0.75) continue;
    const gap = Math.min(near.drive / quick.drive, 2.6);
    if (gap > widest) (widest = gap), (cars = c), (rider = r);
  }
  return { craters, places, reachable, cars, rider };
}
