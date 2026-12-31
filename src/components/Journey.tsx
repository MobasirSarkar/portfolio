import { useEffect, useRef } from "react";
import { useDrawing } from "@/hooks/drawing";
import { still } from "@/lib/plate";
import { createJourney } from "@/scenes/journey";
import styles from "./Journey.module.css";

/** The ship that flies down the page beside the text and lands at the end. It stands in `main`, over the sections. */
export function Journey() {
  const trail = useRef<SVGSVGElement>(null), ship = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof createJourney>>(null);

  useEffect(() => {
    if (still()) return;
    const page = ship.current!.closest("main")!;
    scene.current = createJourney({ ship: ship.current!, trail: trail.current!, page, landing: page.querySelector<HTMLElement>("[data-landing]")! });
    // The sections can get taller, for example when a sentence under a drawing needs one more line.
    let timer = 0, height = page.offsetHeight;
    const watcher = new ResizeObserver(() => {
      if (page.offsetHeight === height) return;
      height = page.offsetHeight;
      clearTimeout(timer);
      timer = window.setTimeout(() => scene.current?.fit(), 200);
    });
    watcher.observe(page);
    return () => {
      clearTimeout(timer);
      watcher.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useDrawing(() => scene.current?.fit());

  return (
    <div className={styles.journey} aria-hidden="true">
      <svg ref={trail} />
      <canvas ref={ship} />
    </div>
  );
}
