import { seeded } from "@/lib/math";
import { createPen, createPuffs, play } from "@/lib/pen";
import type { Point } from "@/lib/plate";
import { along, curve, type Route, type Spot } from "@/lib/route";
import { createRock, drawAstronaut, drawRock, drawShip } from "./cast";
import { createFlight } from "./flight";

export type StatusKind = "loading" | "missing" | "broken";

/** The drawing on the loading, not found and error pages, with the same people as the sky on the home page. */
export function createStatusScene(canvas: HTMLCanvasElement, kind: StatusKind) {
  const pen = createPen(canvas), puffs = createPuffs(pen), random = seeded(29);
  const stars = Array.from({ length: 90 }, () => [random(), random(), 0.45 + random() * 0.6, 0.25 + random() * 0.6] as const);
  const rock = createRock(24, random);
  let size = 1, path: Route, fly = createFlight(pen, size, puffs), stop = () => {}, smoke = 0;

  const scenes: Record<StatusKind, (now: number, seconds: number) => void> = {
    // The ship looks everywhere, in a figure of eight.
    loading(now, seconds) {
      const t = ((now / 1000) * 230) / path.length, target: Point = [pen.width / 2, pen.height / 2];
      fly(along(path, t % 1), target, now, seconds);
    },
    // An astronaut with nothing on the other end of the line.
    missing(now) {
      pen.at(pen.width * 0.5 + Math.sin(now / 3100) * 26, pen.height * 0.47 + Math.sin(now / 2300) * 12, Math.sin(now / 4700) * 0.28 - 0.1, size * 1.35, size * 1.35, () => drawAstronaut(pen, now));
    },
    // The ship after it met a meteorite.
    broken(now, seconds) {
      const x = pen.width * 0.5 - 70 * size + Math.sin(now / 2900) * 10, y = pen.height * 0.52 + Math.sin(now / 1900) * 8;
      smoke += seconds;
      if (smoke > 0.45) {
        smoke = 0;
        puffs.add(x - 66 * size, y + 14 * size, 5 * size, 2.6, -14, -34);
      }
      pen.at(x, y, 0.32 + Math.sin(now / 2600) * 0.07, size * 1.25, size * 1.25, () => drawShip(pen, { thrust: -0.35, look: [0.9, -0.3], blink: now % 3100 > 2950 }));
      pen.at(x + 185 * size + Math.sin(now / 2100) * 8, y - 48 * size, 0, 1, 1, () => drawRock(pen, { ...rock, tail: [] }, 0, now / 2400));
    },
  };

  function frame(now: number, seconds: number) {
    pen.begin(now);
    for (const [x, y, radius, strength] of stars) pen.faded(strength, () => pen.dot(x * pen.width, y * pen.height, radius));
    puffs.draw(seconds);
    scenes[kind](now, seconds);
  }

  return {
    fit() {
      pen.fit();
      const { width, height } = pen, a = Math.min(width * 0.36, 380), b = height * 0.27;
      size = width < 640 ? 0.7 : 1;
      path = curve(Array.from({ length: 25 }, (_, i): Spot => {
        const q = (i / 24) * Math.PI * 2;
        return [width / 2 + Math.sin(q) * a, height / 2 + Math.sin(q * 2) * b];
      }));
      fly = createFlight(pen, size, puffs);
      stop();
      stop = play(canvas, frame);
    },
    dispose: () => stop(),
  };
}
