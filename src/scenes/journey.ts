import { journey, pace, shipSize } from "@/lib/journey";
import { clamp } from "@/lib/math";
import { createPen, ease, mix } from "@/lib/pen";
import type { Point } from "@/lib/plate";
import { along, type Route } from "@/lib/route";
import { createFlight } from "./flight";
import { landedSize, pad, standing } from "./landing";

/** One dash of the trail and the space after it, in pixels, and how many are drawn as one piece. */
const dash = 17, space = 15, together = 4;
/** How long the ship takes to come down, and to leave again, in seconds. */
const down = 1.7, away = 0.9;
/** The most the ship flies, in pixels a second, and how fast it gets there. */
const fastest = 440, push = 520;
/** How far above the ground it hovers first. On a phone the address is right above, so it stays lower. */
const above = (width: number) => (width < 820 ? 84 : 150);

interface Parts { ship: HTMLCanvasElement; trail: SVGSVGElement; page: HTMLElement; landing: HTMLElement }

/**
 * The ship that flies down the page with the reader. It only moves when the page does, and nothing runs
 * while it stands still. The trail is on the page itself, so scrolling costs nothing.
 */
export function createJourney({ ship, trail, page, landing }: Parts) {
  const pen = createPen(ship);
  let way: Route, goal: (scroll: number) => number, fly: ReturnType<typeof createFlight>, size = 1, ground: Point = [0, 0];
  let at = 0, speed = 0, land = 0, turned = 0, back = false, shown = 0, request = 0, last = 0, pointer: Point | undefined;

  /** Whether the ship would be out of the window, that far along. */
  function unseen(length: number) {
    const { x, y } = along(way, length / way.length), top = y + page.getBoundingClientRect().top, room = 110 * size;
    return top < -room || top > innerHeight + room || x < -room || x > innerWidth + room;
  }

  function show(length: number) {
    const count = Math.min(trail.children.length, Math.floor((length - 80 * size) / ((dash + space) * together)));
    for (; shown < count; shown++) trail.children[shown].setAttribute("data-on", "");
  }

  function frame(now: number) {
    const seconds = Math.min(0.05, last ? (now - last) / 1000 : 0.016), wanted = goal(scrollY);
    last = now;
    const arrived = wanted === way.length && at > way.length - 1;
    land = clamp(land + (arrived ? seconds / down : -seconds / away));
    if (!arrived && !land) {
      // Left far behind, it comes in from just outside the window.
      const ahead = Math.sign(wanted - at);
      if (Math.abs(wanted - at) > fastest && unseen(at)) {
        let near = wanted;
        while (!unseen(near) && (near - at) * ahead > 0) near -= ahead * 40;
        if ((near - at) * ahead > 0) at = near;
      }
      const left = wanted - at, best = Math.sign(left) * Math.min(fastest, 110 + Math.abs(left) * 1.4);
      speed += clamp(best - speed, -push * seconds * 2, push * seconds);
      if (Math.abs(left) <= Math.max(0.5, Math.abs(speed * seconds))) [at, speed] = [wanted, 0];
      else at += speed * seconds;
      if (Math.abs(left) > 40) back = left < 0;
    }
    if (arrived) back = false;
    turned += clamp(+back - turned, -seconds * 5, seconds * 5);

    // In narrow margins it is small, and it comes closer on the way in.
    const closer = mix(1, Math.max(1, landedSize / size), ease(1 - (way.length - at) / 260));
    const spot = along(way, at / way.length), y = mix(spot.y, ground[1] - standing * size * closer, ease(land)), legs = ease(land * 2 - 0.4);
    const here = { x: mix(spot.x, ground[0], ease(land * 3)), y, angle: mix(spot.angle + Math.PI * ease(turned), -Math.PI / 2, ease(land * 3)) };
    const half = pen.width / 2, box = page.getBoundingClientRect();
    ship.style.transform = `translate(${here.x - half}px, ${here.y - half}px)`;
    pen.begin(now);
    let rolling = false;
    pen.at(half - here.x * closer, half - here.y * closer, 0, closer, closer, () => { rolling = fly(here, pointer ? [pointer[0] - box.left, pointer[1] - box.top] : [pen.width, here.y], now, seconds, { legs, lit: land < 1 }); });
    show(at);
    landing.toggleAttribute("data-landed", land === 1);

    const resting = !rolling && at === wanted && land === +(wanted === way.length) && (turned === 0 || turned === 1);
    request = resting ? 0 : requestAnimationFrame(frame);
    if (resting) last = 0;
  }

  const wake = () => { if (way && !request) request = requestAnimationFrame(frame); };
  const follow = (event: PointerEvent) => { pointer = [event.clientX, event.clientY]; };

  /** Finds the empty bands again and lays the trail through them. The ship keeps its place on the page. */
  function fit() {
    const box = page.getBoundingClientRect(), text = page.querySelector(".wrap")!.getBoundingClientRect(), { top, width, height } = landing.getBoundingClientRect();
    const gaps = [...page.querySelectorAll(".entry, .section")].map((section) => {
      const start = section.getBoundingClientRect().top - box.top;
      return { top: start, bottom: start + parseFloat(getComputedStyle(section).paddingTop) };
    });
    const left = text.left - box.left, part = way && at / way.length, spot = pad(width, height);
    size = shipSize({ left });
    ground = [spot[0], spot[1] + top - box.top];
    way = journey({ width: box.width, left, right: text.right - box.left, gaps, hover: [ground[0], ground[1] - above(width)] });
    goal = pace(way, gaps, { top: box.top + scrollY, height: innerHeight, end: document.documentElement.scrollHeight - innerHeight - 2 });
    fly = createFlight(pen, size, undefined, 0.75);
    at = part === undefined ? goal(scrollY) : part * way.length;

    const parts: string[] = [], count = Math.floor(way.length / (dash + space));
    for (let i = 0; i < count; i++) {
      const [a, b, c] = [0, 0.5, 1].map((q) => { const { x, y } = along(way, (i * (dash + space) + q * dash) / way.length); return [x + Math.sin(i * 7.1 + q * 9) * 0.8, y + Math.cos(i * 5.3 + q * 7) * 0.8].map((v) => v.toFixed(1)); });
      parts[Math.floor(i / together)] = `${parts[Math.floor(i / together)] ?? ""}M${a}Q${b} ${c}`;
    }
    trail.innerHTML = parts.map((d) => `<path d="${d}"/>`).join("");
    shown = 0;
    pen.fit();
    wake();
  }

  addEventListener("scroll", wake, { passive: true });
  addEventListener("pointermove", follow, { passive: true });
  return {
    fit,
    dispose() {
      cancelAnimationFrame(request);
      removeEventListener("scroll", wake);
      removeEventListener("pointermove", follow);
    },
  };
}
