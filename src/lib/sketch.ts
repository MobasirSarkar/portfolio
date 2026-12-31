import { clamp } from "./math";
import { createPen, play, type Pen } from "./pen";
import { still } from "./plate";

/** The least time a whole drawing takes, in seconds, however fast the page moves. */
const quickest = 0.4;

/**
 * How much of a drawing is made by now. The page's scroll sets it: the first line comes with the top of
 * the drawing, the last once two thirds of it can be seen. The pen never rubs anything out.
 */
export function createReveal(element: Element) {
  let part = still() ? 1 : 0;
  return (seconds: number) => {
    if (part === 1) return part;
    const { top, height } = element.getBoundingClientRect(), wanted = clamp((innerHeight * 0.97 - top) / (height * 0.7));
    return (part = Math.max(part, Math.min(wanted, part + seconds / quickest)));
  };
}

interface Options {
  /** How often it is drawn again each second once it is made. Without this it is left alone. */
  moves?: number;
  /** Told once, when the last line is there. */
  done?: () => void;
}

/** A pen drawing that is made as the page scrolls to it. */
export function createSketch(canvas: HTMLCanvasElement, paint: (pen: Pen, now: number, seconds: number) => void, { moves = 0, done }: Options = {}) {
  const pen = createPen(canvas), reveal = createReveal(canvas);
  let part = 0, stop: (() => void) | undefined, last = 0, waited = 0;

  function draw(seconds = 0) {
    pen.begin(0, part);
    paint(pen, last, seconds);
  }

  return {
    pen,
    /** Matches the drawing to its size and to the current light, and starts it the first time. */
    fit() {
      pen.fit();
      draw();
      stop ??= play(canvas, (now, seconds) => {
        if (part === 1 && !moves) return stop?.();
        waited += seconds;
        if (part === 1 && waited < 1 / moves) return;
        const before = part;
        last = now;
        part = reveal(seconds);
        if (moves || part > before) draw(waited);
        waited = 0;
        if (part === 1 && before < 1) done?.();
      });
    },
    redraw: () => draw(),
    dispose: () => stop?.(),
  };
}
export type Sketch = ReturnType<typeof createSketch>;
