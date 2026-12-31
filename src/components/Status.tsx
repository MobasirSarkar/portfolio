import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { status } from "@/data/site";
import { useDrawing } from "@/hooks/drawing";
import { createStatusScene, type StatusKind } from "@/scenes/status";
import { Menu } from "./Menu";
import styles from "./Status.module.css";

/** Loading, not found and broken are one page: the same menu, words and sky, with a different thing going on. */
export function Status({ kind, onRetry }: { kind: StatusKind; onRetry?: () => void }) {
  const { title, text } = status[kind], canvas = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof createStatusScene>>(null);
  useEffect(() => {
    scene.current = createStatusScene(canvas.current!, kind);
    scene.current.fit();
    return () => scene.current?.dispose();
  }, [kind]);
  useDrawing(() => scene.current?.fit());
  return (
    <>
      <Menu />
      <main className={`wrap ${styles.status}`} aria-busy={kind === "loading"} data-missing={kind === "missing" || undefined}>
        <h1>{title}</h1>
        <p className={styles.text} role={kind === "missing" ? undefined : "status"}>{text}</p>
        {kind !== "loading" && (
          <p className={styles.text}>
            {onRetry && <button className={styles.again} onClick={onRetry}>{status.again}</button>}
            <Link to="/">{status.home}</Link>
          </p>
        )}
        <canvas className={styles.sky} aria-hidden="true" ref={canvas} />
      </main>
    </>
  );
}
