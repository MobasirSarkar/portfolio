import { useRef } from "react";
import { useSketch } from "@/hooks/drawing";
import { still } from "@/lib/plate";
import { createLanding, landedSize } from "@/scenes/landing";
import styles from "./Contact.module.css";

/** The Moon under the contact details. `flown` says that the ship comes in by itself; otherwise it already stands here. */
export function Landing({ flown }: { flown: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof createLanding>>(null);
  useSketch(canvas, (pen, now, seconds) => {
    const parked = !flown || still();
    (scene.current ??= createLanding())(pen, now, seconds, parked || canvas.current!.hasAttribute("data-landed"), parked ? landedSize : undefined);
  }, { moves: 30 });
  return <canvas className={styles.landing} aria-hidden="true" data-landing ref={canvas} />;
}
