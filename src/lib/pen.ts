import { clamp } from "./math";
import { channels, colour, still, token, values, type Point } from "./plate";

/** The pen every character on the site is drawn with. Its lines shake, and are drawn afresh five times a second. */

interface Line {
  width?: number;
  colour?: string;
  fill?: string;
  closed?: boolean;
  /** Keeps the corners. Without it the line bends softly through its points. */
  straight?: boolean;
  /** How far a point may be off, in pixels. */
  shake?: number;
  strength?: number;
  /** On the light page, how much of a filled shape is shaded with pencil, from 0 to 1. Small and very large shapes are left clear. */
  tone?: number;
  /** Keeps a line's own shake when the number of lines before it changes. */
  seed?: number;
  /** Which line it is while the drawing is being made, when it should come together with another one. */
  step?: number;
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (a: number, b: number) => mix(a, b, Math.random());
export const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };

export function oval(x: number, y: number, a: number, b = a, count = 9, turn = 0): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const q = (i / count) * Math.PI * 2, u = Math.cos(q) * a, v = Math.sin(q) * b;
    return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
  });
}

const tile = 128;
const grains = new Map<string, OffscreenCanvas>();

/** A colour with the tooth of the paper in it, so a line looks like pencil and not like ink. */
function graphite(hex: string) {
  const made = grains.get(hex);
  if (made) return made;
  const sheet = new ImageData(tile, tile), [r, g, b] = channels(hex);
  for (let i = 0; i < tile * tile; i++) {
    const x = i % tile, y = (i - x) / tile, fine = values[(i * 7) & 4095], coarse = values[((x >> 1) + (y >> 1) * 64) & 4095];
    sheet.data.set([r, g, b, 255 * clamp(0.3 + 0.62 * fine + 0.5 * (coarse - 0.35))], i * 4);
  }
  const grain = new OffscreenCanvas(tile, tile);
  grain.getContext("2d")!.putImageData(sheet, 0, 0);
  grains.set(hex, grain);
  return grain;
}

export function createPen(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")!;
  let beat = 0, turn = 0, scale = 1, part = 1, steps = 0, all = 0, light = false;
  const pencils = new Map<string, CanvasPattern>();

  /** How much of the next line is there, from 0 to 1. A few lines are always on their way at once. */
  function drawn(step = steps) {
    steps = Math.max(steps, step + 1);
    if (part >= 1) return 1;
    const together = Math.max(6, all * 0.25);
    return clamp((part * (all + together) - step) / together);
  }

  /** A number from -0.5 to 0.5 that changes with every redraw. */
  const jitter = (i: number, seed: number) => values[(i * 37 + seed * 911 + beat * 131) & 4095] - 0.5;
  /** The colour itself on the dark page, and pencil in that colour on the light one. */
  function lead(hex: string) {
    if (!light) return hex;
    let pencil = pencils.get(hex);
    if (!pencil) {
      pencil = context.createPattern(graphite(hex), "repeat")!;
      pencil.setTransform(new DOMMatrix().scale(1 / scale));
      pencils.set(hex, pencil);
    }
    return pencil;
  }

  /** Pencil strokes side by side over the shape that has just been filled: over its right, or along the bottom if it is long. */
  function shade(points: Point[], tone: number, share: number) {
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y), [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const wide = right - left, tall = bottom - top;
    if (Math.min(wide, tall) < 9 || Math.max(wide, tall) > 150) return;
    const gap = clamp(Math.min(wide, tall) / 11, 2.1, 3.6), long = wide > tall * 1.4, lean = tall * (long ? 0.3 : 0.45);
    const edge = long ? left : right - wide * tone, from = long ? bottom - tall * tone : top;
    context.beginPath();
    for (let x = right + lean, i = 0; x > edge; x -= gap, i++) {
      const off = jitter(i, 3) * gap * 0.7, short = values[i * 29 + 7] ** 2 * tall * 0.3;
      const [ax, ay] = [x + off, from + short], [dx, dy] = [-lean, bottom - short * 0.4 - ay];
      // Where the stroke crosses the outline. Cutting it there is far cheaper to draw than a clip.
      const cuts: number[] = [];
      points.forEach(([px, py], j) => {
        const [qx, qy] = points[(j + 1) % points.length], ex = qx - px, ey = qy - py, across = dx * ey - dy * ex;
        if (!across) return;
        const u = ((px - ax) * dy - (py - ay) * dx) / across;
        if (u >= 0 && u < 1) cuts.push(((px - ax) * ey - (py - ay) * ex) / across);
      });
      cuts.sort((a, b) => a - b);
      for (let j = 0; j + 1 < cuts.length; j += 2) {
        const [t, end] = [Math.max(0, cuts[j]), Math.min(1, cuts[j + 1])];
        if (end - t < 0.03) continue;
        context.moveTo(ax + dx * t, ay + dy * t);
        context.lineTo(ax + dx * end, ay + dy * end);
      }
    }
    const before = context.globalAlpha;
    context.globalAlpha = before * 0.5 * share;
    context.strokeStyle = lead(sheet.text);
    context.lineWidth = 1.15;
    context.stroke();
    context.globalAlpha = before;
  }

  const sheet = { width: 0, height: 0, text: "", ink: "", paper: "" };

  return Object.assign(sheet, {
    context,
    /** Matches the canvas to its size on the page and to the current light. */
    fit() {
      scale = Math.min(2, Math.max(1, devicePixelRatio || 1));
      sheet.width = canvas.clientWidth;
      sheet.height = canvas.clientHeight;
      canvas.width = Math.round(sheet.width * scale);
      canvas.height = Math.round(sheet.height * scale);
      [sheet.text, sheet.ink, sheet.paper] = [colour("text"), colour("ink"), colour("bg")];
      light = channels(sheet.paper)[0] > 128;
      pencils.clear();
    },
    /** Starts a clean sheet. `share` is how much of the drawing to make, counted in lines. */
    begin(now: number, share = 1) {
      all = steps;
      steps = 0;
      part = share;
      beat = Math.floor(now / 200) % 7;
      turn = 0;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, sheet.width, sheet.height);
      context.lineCap = context.lineJoin = "round";
    },
    jitter,

    line(points: Point[], { width = 2, colour = sheet.text, fill, closed = false, straight = false, shake = 0.9, strength = 1, tone = 0.5, seed = ++turn, step }: Line = {}) {
      const share = drawn(step);
      if (!share) return;
      const p = points.map(([x, y], i): Point => [x + jitter(i + seed * 13, 1) * shake, y + jitter(i + seed * 13, 2) * shake]), n = p.length;
      const at = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
      const trace = () => {
        context.beginPath();
        context.moveTo(...p[0]);
        for (let i = 0; i < (closed ? n : n - 1); i++) {
          const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
          if (straight) {
            context.lineTo(c[0], c[1]);
            continue;
          }
          context.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
        }
      };
      trace();
      if (fill) {
        context.fillStyle = fill;
        context.fill();
        if (light && tone && fill === sheet.paper) {
          shade(p, tone, share);
          trace();
        }
      }
      const before = context.globalAlpha;
      context.globalAlpha = before * strength;
      context.strokeStyle = lead(colour);
      context.lineWidth = width;
      if (share < 1) {
        const length = 1.1 * p.reduce((sum, [x, y], i) => sum + (i || closed ? Math.hypot(x - at(i - 1)[0], y - at(i - 1)[1]) : 0), 0);
        context.setLineDash([length * share, length]);
      }
      context.stroke();
      // A pencil goes over the main lines again, a little beside the first time.
      if (light && width > 1.5) {
        context.globalAlpha *= 0.55;
        context.lineWidth = width * 0.5;
        context.translate(jitter(seed, 8) * 2.6, jitter(seed, 9) * 2.6);
        context.stroke();
        context.translate(-jitter(seed, 8) * 2.6, -jitter(seed, 9) * 2.6);
      }
      context.setLineDash([]);
      context.globalAlpha = before;
    },
    dot(x: number, y: number, radius: number, colour = sheet.text) {
      radius *= drawn();
      context.fillStyle = colour;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    },
    /** Words with a little clear paper around them. */
    write(words: string, x: number, y: number, { size, face = "hand", colour = sheet.text, align = "left" }: { size: number; face?: "font" | "hand"; colour?: string; align?: CanvasTextAlign }) {
      this.faded(drawn(), () => {
        context.font = `${face === "font" ? 700 : 400} ${size}px ${token(face)}`;
        context.textAlign = align;
        context.strokeStyle = sheet.paper;
        context.lineWidth = 7;
        context.strokeText(words, x, y);
        context.fillStyle = colour;
        context.fillText(words, x, y);
      });
    },
    /** Draws with the paper moved, turned and scaled. */
    at(x: number, y: number, angle: number, sx: number, sy: number, draw: () => void) {
      context.save();
      context.translate(x, y);
      context.rotate(angle);
      context.scale(sx, sy);
      draw();
      context.restore();
    },
    faded(strength: number, draw: () => void) {
      const before = context.globalAlpha;
      context.globalAlpha = before * clamp(strength);
      draw();
      context.globalAlpha = before;
    },
  });
}
export type Pen = ReturnType<typeof createPen>;

/** Calls `frame` while the element is on screen, or once if motion is off. `seen` hears when it comes and goes. */
export function play(element: Element, frame: (now: number, seconds: number) => void, seen?: (visible: boolean) => void) {
  if (still()) {
    frame(0, 0);
    return () => {};
  }
  let request = 0, last = 0;
  const next = (now: number) => {
    request = requestAnimationFrame(next);
    frame(now, Math.min(0.05, last ? (now - last) / 1000 : 0));
    last = now;
  };
  const watcher = new IntersectionObserver((entries) => {
    const visible = entries.at(-1)!.isIntersecting;
    cancelAnimationFrame(request);
    last = 0;
    if (visible) request = requestAnimationFrame(next);
    seen?.(visible);
  });
  watcher.observe(element);
  return () => {
    watcher.disconnect();
    cancelAnimationFrame(request);
  };
}

/** Little rings of smoke or dust that grow and fade. */
export function createPuffs(pen: Pen) {
  let puffs: { x: number; y: number; vx: number; vy: number; radius: number; age: number; life: number; seed: number }[] = [];
  return {
    add: (x: number, y: number, radius: number, life = 2.4, vx = 0, vy = 0) => puffs.push({ x, y, vx, vy, radius, life, age: 0, seed: Math.floor(Math.random() * 200) }),
    draw(seconds: number) {
      for (const p of puffs) {
        p.age += seconds / p.life;
        p.x += p.vx * seconds * (1 - p.age);
        p.y += p.vy * seconds * (1 - p.age);
        const r = p.radius * (1 + p.age * 1.3);
        pen.faded((1 - p.age) * 0.65, () => pen.line(oval(p.x, p.y, r, r, 7), { closed: true, width: 1.3, seed: p.seed, shake: 1.2 }));
      }
      puffs = puffs.filter((p) => p.age < 1);
    },
  };
}
