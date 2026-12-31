import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { FleetData } from "@/content/schema";
import { words } from "@/data/site";
import { useSketch } from "@/hooks/drawing";
import { still } from "@/lib/plate";
import { createFleet } from "@/scenes/fleet";
import styles from "./drawings.module.css";

export function Fleet({ data: { perSecond } }: { data: FleetData }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), count = useRef<HTMLParagraphElement>(null);
  const drag = useRef<{ angle: number; from: number }>(null), [fleet] = useState(createFleet);
  const sketch = useSketch(canvas, fleet.paint, { moves: 30 });

  useEffect(() => {
    let visible = false;
    const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    watcher.observe(root.current!);
    const timer = setInterval(() => {
      if (visible && !document.hidden) count.current!.textContent = Math.floor((performance.now() / 1000) * perSecond).toLocaleString("en");
    }, still() ? 1000 : 60);
    return () => {
      watcher.disconnect();
      clearInterval(timer);
    };
  }, [perSecond]);

  /** The pointer's direction from the middle of the drawing, in degrees. */
  const direction = (event: PointerEvent) => {
    const { left, top, width, height } = canvas.current!.getBoundingClientRect();
    return (Math.atan2(event.clientY - top - height * 0.55, event.clientX - left - width / 2) * 180) / Math.PI;
  };
  const grab = (event: PointerEvent) => {
    drag.current = { angle: direction(event), from: fleet.turned() };
    canvas.current!.setPointerCapture(event.pointerId);
  };
  const pull = (event: PointerEvent) => {
    if (!drag.current) return;
    const angle = direction(event), moved = ((angle - drag.current.angle + 540) % 360) - 180;
    drag.current = { angle, from: drag.current.from + moved };
    fleet.turnTo(drag.current.from);
    sketch.current?.redraw();
  };
  const letGo = () => { drag.current = null; fleet.turnTo(null); };

  return (
    <div className={styles.fleet} ref={root}>
      <canvas role="img" aria-label={words.fleet.picture} ref={canvas} onPointerDown={grab} onPointerMove={pull} onPointerUp={letGo} onPointerCancel={letGo} />
      <div>
        <p className={styles.count} ref={count}>0</p>
        <p className="lead">{words.fleet.count} {perSecond} a second.</p>
        <p className="lead muted">{words.fleet.hint}</p>
      </div>
    </div>
  );
}
