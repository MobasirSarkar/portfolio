import { clamp } from "@/lib/math";
import { between, type createPuffs, type Pen } from "@/lib/pen";
import type { Point } from "@/lib/plate";
import type { along } from "@/lib/route";
import { drawShip, type Ship } from "./cast";

type Here = ReturnType<typeof along>;

/**
 * Flies the ship along a path: it leans into it, rolls over when it turns back, hovers when it stops, and leaves smoke if it is given any.
 * `level` is how level it has to fly before it rolls over. Returns whether it is still rolling.
 */
export function createFlight(pen: Pen, size: number, puffs?: ReturnType<typeof createPuffs>, level = 0.3) {
  let before: Here | undefined, trail = 0, thrust = 0, blink = 0, up = 1, roll = 1;
  return (here: Here, target: Point, now: number, seconds: number, more?: Pick<Ship, "legs" | "lit">) => {
    const { x, y, angle } = here, c = Math.cos(angle), n = Math.sin(angle);
    if (Math.abs(c) > level || !before) up = c < 0 ? -1 : 1;
    if (!before) roll = up;
    const moved = before ? Math.hypot(x - before.x, y - before.y) : 0;
    before = here;
    roll += (up - roll) * Math.min(1, seconds * 6);
    if (seconds) thrust += (clamp(moved / seconds / 230) - thrust) * Math.min(1, seconds * 5);
    trail += moved;
    if (trail > 34) {
      trail = 0;
      puffs?.add(x - c * 92 * size, y - n * 92 * size, between(2.5, 5.5));
    }
    if (Math.random() < seconds * 0.22) blink = now + 130;
    const dx = target[0] - x, dy = target[1] - y, far = Math.hypot(dx, dy) || 1, near = Math.min(1, far / 90) / far;
    pen.at(x, y + Math.sin(now / 420) * 5 * (1 - thrust) * (1 - (more?.legs ?? 0)), angle, size, size * (Math.abs(roll) < 0.12 ? 0.12 * up : roll),
      () => drawShip(pen, { thrust, look: [(dx * c + dy * n) * near, (dy * c - dx * n) * near * up], blink: now < blink, ...more }));
    return Math.abs(up - roll) > 0.02;
  };
}
