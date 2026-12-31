import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import type { Pen } from "@/lib/pen";
import { createSketch, type Sketch } from "@/lib/sketch";
import { onThemeChange } from "@/lib/theme";

/** Runs `draw` once the fonts are ready, and again when the width or the light changes. */
export function useDrawing(draw: () => void) {
  const run = useEffectEvent(draw);
  useEffect(() => {
    let gone = false, width = innerWidth, timer = 0;
    document.fonts.ready.then(() => { if (!gone) run(); });
    const resize = () => {
      if (innerWidth === width) return;
      width = innerWidth;
      clearTimeout(timer);
      timer = window.setTimeout(run, 150);
    };
    const stop = onThemeChange(() => run());
    addEventListener("resize", resize);
    return () => {
      gone = true;
      clearTimeout(timer);
      stop();
      removeEventListener("resize", resize);
    };
  }, []);
}

/** A pen drawing that is made as the page scrolls to it. `paint` may use the component's state. */
export function useSketch(canvas: RefObject<HTMLCanvasElement | null>, paint: (pen: Pen, now: number, seconds: number) => void, { moves, done = () => {} }: { moves?: number; done?: () => void } = {}) {
  const sketch = useRef<Sketch>(null), run = useEffectEvent(paint), finish = useEffectEvent(done);
  useEffect(() => {
    sketch.current = createSketch(canvas.current!, run, { moves, done: finish });
    return () => sketch.current?.dispose();
  }, [canvas, moves]);
  useDrawing(() => sketch.current?.fit());
  return sketch;
}

/** Calls `show` the first time most of the element is on screen. */
export function useFirstView(element: RefObject<Element | null>, show: () => void) {
  const run = useEffectEvent(show);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      run();
    }, { threshold: 0.5 });
    observer.observe(element.current!);
    return () => observer.disconnect();
  }, [element]);
}
