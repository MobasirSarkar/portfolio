import gsap from "gsap";
import { clamp } from "@/lib/math";
import { between, createPen, createPuffs, ease, play } from "@/lib/pen";
import { still, type Point } from "@/lib/plate";
import { along, plan, type Route, type Spot } from "@/lib/route";
import { skyWords } from "@/lib/words";
import { createRock, drawAstronaut, drawRock, drawSatellite, drawShip } from "./cast";
import { createFlight } from "./flight";
import { createMoon } from "./moon";

/** How often each one comes, compared with the others. */
const chances = { ship: 5, rock: 3, shooting: 3, satellite: 2, astronaut: 2, stone: 2, creature: 2 };
type Kind = keyof typeof chances;
const kinds = Object.keys(chances) as Kind[];

/** The longest anyone drifts about, in seconds, before it is someone else's turn. */
const longest = 16;

interface Parts {
  sky: HTMLElement;
  name: HTMLElement;
  /** An empty element that CSS puts where the Moon goes. */
  moon: HTMLElement;
  /** Told when the ship is out, so the stars can pass faster. */
  onShip: (out: boolean) => void;
}

/**
 * Everything drawn on the sky. One visitor comes at a time, after a pause, on a path of its own.
 * GSAP moves them, and the pen draws where they are.
 */
export function createVisitors(canvas: HTMLCanvasElement, { sky, name, moon: place, onShip }: Parts) {
  const pen = createPen(canvas), moon = createMoon(pen), puffs = createPuffs(pen);
  let turn: gsap.core.Timeline | undefined, recent: Kind[] = [], drawActor: ((now: number, seconds: number) => void) | undefined;
  let pointer: Point | undefined, small = false, waited = 0, words: ReturnType<typeof skyWords> = [];

  const box = (element: Element) => {
    const top = sky.getBoundingClientRect().top, { left, right, width, height, top: y } = element.getBoundingClientRect();
    return { left, right, width, height, top: y - top };
  };
  const target = (): Point => {
    const { left, top, width } = box(name);
    return pointer ? [pointer[0], pointer[1] - sky.getBoundingClientRect().top] : [left + width / 2, top];
  };
  const shipSize = () => (small ? 0.62 : clamp(box(name).height / 150, 0.8, 1.05));
  const above = (size: number) => box(name).top - 14 * size;

  function route(room: number, bends: number, more: { from?: Spot[]; loop?: boolean } = {}) {
    const { x, y, radius } = moon, moonBox = { left: x - radius, right: x + radius, top: y - radius, bottom: y + radius, weight: 0.12 };
    return plan({ width: pen.width, height: sky.clientHeight, boxes: [...words, moonBox], room, bends, ...more });
  }

  function flyShip(path: Route, size: number, at: { t: number }, onMove?: (x: number) => void) {
    const fly = createFlight(pen, size, puffs);
    onShip(true);
    drawActor = (now, seconds) => {
      const here = along(path, at.t);
      onMove?.(here.x);
      fly(here, target(), now, seconds);
    };
  }

  const leave = () => {
    drawActor = undefined;
    canvas.dataset.visitor = "";
    onShip(false);
  };

  const visits: Record<Kind, (time: gsap.core.Timeline) => void> = {
    ship(time) {
      // Sometimes it is further away, which also gets it through smaller gaps.
      const size = shipSize() * between(0.55, 1), path = route(48 * size, 3, { loop: Math.random() < 0.35 }), at = { t: 0 }, seconds = path.length / between(190, 260);
      time.call(flyShip, [path, size, at]);
      if (Math.random() < 0.5) return time.to(at, { t: 1, duration: seconds, ease: "none" });
      // It stops somewhere on the way to look around.
      const stop = between(0.35, 0.65);
      time.to(at, { t: stop, duration: seconds * stop * 1.4, ease: "sine.out" }).to(at, { t: 1, duration: seconds * (1 - stop) * 1.4, ease: "sine.in" }, `+=${between(1.2, 3)}`);
    },
    rock(time) {
      const rock = createRock(small ? between(12, 19) : between(16, 38)), path = route(rock.radius * 1.3, 1), at = { t: 0 }, spin = between(-0.9, 0.9);
      time.call(() => {
        let turned = between(0, 6);
        drawActor = (_, seconds) => {
          const { x, y, angle } = along(path, at.t);
          turned += spin * seconds;
          pen.at(x, y, 0, 1, 1, () => drawRock(pen, rock, angle, turned));
        };
      }).to(at, { t: 1, duration: path.length / between(170, 330), ease: "none" });
    },
    shooting(time) {
      const angle = between(0.15, 0.85), way = Math.random() < 0.5 ? -1 : 1, [dx, dy] = [Math.cos(angle) * way, Math.sin(angle)];
      const x = between(pen.width * 0.1, pen.width * 0.8), y = between(15, sky.clientHeight * 0.3), far = between(220, 480), tail = between(130, 340), at = { t: 0 };
      time.call(() => {
        drawActor = () => {
          const { context } = pen, long = tail * ease(at.t * 3), hx = x + dx * far * at.t, hy = y + dy * far * at.t, parts = 26;
          context.strokeStyle = pen.text;
          for (let i = 0; i < parts; i++) {
            const q = i / parts;
            context.globalAlpha = Math.sin(at.t * Math.PI) * (1 - q) ** 2.1;
            context.lineWidth = 2.3 * (1 - q) + 0.35;
            context.beginPath();
            context.moveTo(hx - dx * long * q, hy - dy * long * q);
            context.lineTo(hx - dx * long * (q + 1 / parts), hy - dy * long * (q + 1 / parts));
            context.stroke();
          }
          context.globalAlpha = 1;
        };
      }).to(at, { t: 1, duration: between(0.55, 1), ease: "none" });
    },
    satellite: (time) => float(time, small ? 0.5 : between(0.55, 1), between(85, 120), () => drawSatellite(pen)),
    astronaut: (time) => float(time, small ? 0.55 : between(0.6, 1.05), between(75, 105), (now) => drawAstronaut(pen, now)),
    stone(time) {
      const a = between(2.2, 4.3), far = Math.sqrt(Math.random()) * 0.62, stone = { x: Math.cos(a) * far, y: Math.sin(a) * far, from: between(2.5, 4.1), size: between(0.045, 0.075), t: 0 };
      time.call(() => { moon.stone = stone; }).to(stone, { t: 1, duration: 0.95, ease: "none" }).call(moon.land).fromTo(moon, { shake: 1 }, { shake: 0, duration: 1, ease: "power2.out", immediateRender: false });
    },
    creature(time) {
      const guest = { angle: small ? between(2.3, 3.1) : between(2.5, 4.6), up: 0 };
      time.call(() => { moon.guest = guest; })
        .to(guest, { up: 1, duration: 0.7, ease: "power2.out" })
        .to(guest, { up: 0, duration: 0.45, ease: "power2.in" }, `+=${between(2, 4)}`)
        .call(() => { moon.guest = undefined; });
    },
  };

  function float(time: gsap.core.Timeline, size: number, speed: number, draw: (now: number) => void) {
    const path = route(66 * size, 2), at = { t: 0 }, from = between(-0.6, 0.6), spin = between(-0.12, 0.12);
    time.call(() => {
      let turned = from;
      drawActor = (now, seconds) => {
        const { x, y } = along(path, at.t);
        turned += spin * seconds;
        pen.at(x, y, turned, size, size, () => draw(now));
      };
    }).to(at, { t: 1, duration: Math.min(longest, path.length / speed), ease: "none" });
  }

  function choose() {
    const open = kinds.filter((kind) => !recent.includes(kind));
    let pick = Math.random() * open.reduce((sum, kind) => sum + chances[kind], 0);
    const kind = open.find((each) => (pick -= chances[each]) < 0) ?? open[0];
    recent = [kind, ...recent].slice(0, 2);
    return kind;
  }

  /** One visitor, from the pause before it to the moment it has gone. */
  function next(pause = between(1.5, 5), kind = choose()) {
    turn = gsap.timeline({ onComplete: next, delay: pause });
    turn.to(moon, { rate: between(0.018, 0.06) * (Math.random() < 0.5 ? -1 : 1), duration: 4 }, 0);
    const time = gsap.timeline();
    time.call(() => { canvas.dataset.visitor = kind; });
    visits[kind](time);
    turn.add(time.call(leave), 0);
  }

  /** The first visit: the name is written in the ship's wake, and the ship flies on. */
  function write() {
    const size = shipSize(), { left, right, width, height } = box(name), y = above(size), at = { t: 0 };
    const path = route(62 * size, 1, { from: [[-150 * size, y - 6], [left + width * 0.3, y - 10], [left + width * 0.7, y + 4], [right + 60 * size, y - 8]] });
    let written = false;
    const start = () => {
      name.style.clipPath = "inset(0 100% 0 0)";
      delete document.documentElement.dataset.opening;
      flyShip(path, size, at, (x) => {
        if (written) return;
        written = x > right + 45 * size;
        // The edge leans like the writing.
        const edge = x - left - 14 * size, lean = height * 0.32;
        name.style.clipPath = written ? "" : `polygon(-5% -30%, ${edge + lean}px -30%, ${edge - lean}px 130%, -5% 130%)`;
      });
    };
    recent = ["ship"];
    canvas.dataset.visitor = "ship";
    turn = gsap.timeline({ onComplete: next }).call(start).to(at, { t: 1, duration: (1.4 * path.length) / (width / 1.5 + 60), ease: "power1.out" }).call(leave);
  }

  let stop = () => {};
  const follow = (event: PointerEvent) => { pointer = [event.clientX, event.clientY]; };

  return {
    /** Measures the page. Call it again when the size or the light changes. */
    fit() {
      const { width, height } = pen;
      pen.fit();
      words = skyWords(sky);
      small = pen.width <= 820;
      const { left, top, width: size } = box(place);
      Object.assign(moon, { x: left + size / 2, y: top + size / 2, radius: size / 2 });
      if (still()) stop = play(canvas, frame);
      else if (width && (width !== pen.width || height !== pen.height) && turn) {
        // The old path no longer fits the page.
        turn.kill();
        leave();
        moon.stone = moon.guest = undefined;
        name.style.clipPath = "";
        next(1);
      }
    },
    start(opening: boolean) {
      if (still()) return;
      if (opening) write();
      else next(0.8, "ship");
      stop = play(canvas, frame, (visible) => turn?.paused(!visible));
      addEventListener("pointermove", follow, { passive: true });
    },
    dispose() {
      stop();
      turn?.kill();
      name.style.clipPath = "";
      removeEventListener("pointermove", follow);
    },
  };

  function frame(now: number, passed: number) {
    // The Moon alone needs only half the frames.
    waited += passed;
    if (passed && !canvas.dataset.visitor && waited < 0.03) return;
    const seconds = waited;
    waited = 0;
    pen.begin(now);
    moon.draw(now, seconds, target());
    puffs.draw(seconds);
    if (!still()) return drawActor?.(now, seconds);
    // With motion off the ship is parked above the name.
    const size = shipSize(), { left, width } = box(name);
    pen.at(left + width * 0.62, above(size) - 20 * size, 0, size, size, () => drawShip(pen, { thrust: 0, look: [0.7, 0.1], blink: false }));
  }
}
export type Visitors = ReturnType<typeof createVisitors>;
