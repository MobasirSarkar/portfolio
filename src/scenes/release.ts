import gsap from "gsap";
import { createPen, createPuffs, oval, play, type Pen } from "@/lib/pen";
import { still, type Point } from "@/lib/plate";
import { createReveal } from "@/lib/sketch";
import { along, curve, type Route, type Spot } from "@/lib/route";
import { createFlight } from "./flight";

/** What is drawn on each planet, in the order of `words.release.stops`. `u` is a 24th of its radius. */
const signs: ((pen: Pen, u: number) => void)[] = [
  // Code: two brackets
  ({ line }, u) => { for (const s of [-1, 1]) line([[s * 5 * u, -7 * u], [s * 12 * u, 0], [s * 5 * u, 7 * u]], { width: 1.8, shake: 0.5 }); },
  // Checks: a tick
  ({ line }, u) => line([[-9 * u, 1 * u], [-3 * u, 8 * u], [10 * u, -8 * u]], { width: 2, shake: 0.5 }),
  // Dev: a flag
  ({ line }, u) => {
    line([[-6 * u, 12 * u], [-6 * u, -12 * u]], { width: 1.8, shake: 0.5 });
    line([[-6 * u, -12 * u], [9 * u, -8 * u], [-6 * u, -2 * u]], { width: 1.8, shake: 0.5 });
  },
  // Backup: a stack of discs
  ({ line, paper }, u) => { for (const y of [8, 1, -6]) line(oval(0, y * u, 11 * u, 4.5 * u, 9), { closed: true, fill: paper, width: 1.6, shake: 0.5 }); },
  // Trial: an open eye
  ({ line, dot }, u) => {
    line([[-14 * u, 0], [-6 * u, -8 * u], [6 * u, -8 * u], [14 * u, 0], [6 * u, 8 * u], [-6 * u, 8 * u]], { closed: true, width: 1.7, shake: 0.5 });
    dot(0, 0, 3.6 * u);
  },
  // Users: three people
  ({ line }, u) => {
    for (const [x, y] of [[-9, -1], [9, -1], [0, -5]]) {
      line(oval(x * u, y * u, 3.6 * u, 3.8 * u, 7), { closed: true, width: 1.5, shake: 0.4 });
      line([[(x - 5) * u, (y + 13) * u], [(x - 4) * u, (y + 7) * u], [(x + 4) * u, (y + 7) * u], [(x + 5) * u, (y + 13) * u]], { width: 1.5, shake: 0.4 });
    }
  },
];
/** The stop where a bad release is caught. */
const trial = 4;
const speed = 250, rest = 0.5;

/** The ship carries a change past each stop. CSS places the stops: each has a `data-stop` for the ship and a `data-planet`. `drawn` hears when the way is there and the ship can go. */
export function createRelease(canvas: HTMLCanvasElement, list: HTMLElement, drawn: () => void) {
  const pen = createPen(canvas), reveal = createReveal(canvas), puffs = createPuffs(pen), at = { t: 0 }, hit = { force: 0 };
  let stops: Spot[] = [], planets: { x: number; y: number; radius: number }[] = [], marks: number[] = [];
  let out: Route, path: Route, fly: ReturnType<typeof createFlight>, size = 1, reached = 0, smoke = 0, part = 0;
  let turn: gsap.core.Timeline | undefined, stop = () => {};

  function places(name: string) {
    const page = canvas.getBoundingClientRect();
    return [...list.querySelectorAll(`[data-${name}]`)].map((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return { x: left + width / 2 - page.left, y: top + height / 2 - page.top, radius: width / 2 };
    });
  }

  function frame(now: number, seconds: number) {
    const before = part;
    part = reveal(seconds);
    if (part === 1 && before < 1) drawn();
    pen.begin(now, part);
    out.points.forEach(([x, y], i) => {
      if (i % 2 || !i) return;
      const [a, b] = out.points[i - 1], done = i / out.points.length < marks[reached];
      pen.line([[a, b], [x, y]], { width: 1.6, colour: done ? pen.ink : pen.text, strength: done ? 0.9 : 0.35, shake: 0.6, seed: i });
    });
    planets.forEach(({ x, y, radius }, i) => pen.at(x, y, 0, 1, 1, () => {
      const passed = i <= reached;
      pen.line(oval(0, 0, radius, radius, 16), { closed: true, fill: pen.paper, width: passed ? 2.4 : 1.8, colour: passed ? pen.ink : pen.text, strength: passed ? 1 : 0.6, shake: 1.2 });
      pen.faded(passed ? 1 : 0.6, () => signs[i](pen, radius / 24));
    }));
    puffs.draw(seconds);
    const here = along(path, at.t), next = stops[Math.min(stops.length - 1, reached + 1)] as Point;
    smoke += seconds * hit.force;
    if (smoke > 0.07) {
      smoke = 0;
      puffs.add(here.x, here.y - 6 * size, 7 * size, 1.4, (Math.random() - 0.5) * 60, -45);
    }
    fly({ ...here, x: here.x + Math.sin(now / 28) * hit.force * 5, y: here.y + Math.cos(now / 23) * hit.force * 4 }, next, now, seconds);
  }

  function reset() {
    turn?.kill();
    path = out;
    at.t = reached = hit.force = 0;
    fly = createFlight(pen, size, puffs);
  }

  return {
    fit() {
      pen.fit();
      const before = reached;
      stops = places("stop").map(({ x, y }): Spot => [x, y]);
      planets = places("planet");
      out = curve(stops);
      marks = stops.map(([x, y]) => {
        const far = out.points.map(([a, b]) => Math.hypot(a - x, b - y));
        return far.indexOf(Math.min(...far)) / (out.points.length - 1);
      });
      size = planets[0].radius / 58;
      const flying = turn?.isActive();
      reset();
      // A finished trip stays finished when the size or the light changes.
      if (!flying) at.t = marks[(reached = before)];
      stop();
      stop = play(canvas, frame, (visible) => turn?.paused(!visible));
    },
    send(fails: boolean) {
      reset();
      const last = fails ? trial : stops.length - 1;
      if (still()) {
        // Nothing moves, so the end is shown at once.
        reached = fails ? 0 : last;
        at.t = marks[reached];
        return frame(0, 0);
      }
      turn = gsap.timeline();
      for (let i = 1; i <= last; i++) {
        turn.to(at, { t: marks[i], duration: ((marks[i] - marks[i - 1]) * out.length) / speed, ease: "sine.inOut" })
          .call(() => { reached = i; }).to({}, { duration: rest });
      }
      if (!fails) return;
      const home = curve(stops.slice(0, trial + 1).reverse());
      turn.to(hit, { force: 1, duration: 0.25 }).to(hit, { force: 0, duration: 0.9 })
        .call(() => { path = home; at.t = 0; })
        .to(at, { t: 1, duration: home.length / speed / 1.3, ease: "sine.inOut", onUpdate: () => { reached = Math.min(reached, marks.findLastIndex((mark) => mark <= marks[trial] * (1 - at.t) + 0.01)); } });
    },
    dispose() {
      turn?.kill();
      stop();
    },
  };
}
