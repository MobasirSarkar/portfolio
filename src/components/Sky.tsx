import { Link } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef, type CSSProperties } from "react";
import { marks } from "@/content";
import { site } from "@/data/site";
import { project, stars, type StarName } from "@/data/sky";
import { useDrawing } from "@/hooks/drawing";
import type { SkyScene } from "@/scenes/sky";
import { createVisitors, type Visitors } from "@/scenes/visitors";
import { Links } from "./Links";
import styles from "./Sky.module.css";

/** A star with a name. All of its place is CSS, so it is right in the first frame, before any script runs. */
function Mark({ id, name, star, note }: { id: string; name: string; star: StarName; note?: string }) {
  const { phone, ...wide } = stars[star], small = phone ?? wide, [x, y] = project(wide), [px, py] = project(small);
  const place = {
    "--wide-x": x.toFixed(3), "--wide-y": y.toFixed(3), "--wide-side": wide.left ? -1 : 0,
    "--phone-x": px.toFixed(3), "--phone-y": py.toFixed(3), "--phone-side": small.left ? -1 : 0,
  } as CSSProperties;
  return (
    <Link to="/" hash={id} className={styles.mark} style={place} data-star activeOptions={{ includeHash: true }}>
      <span className={styles.label} data-text><b>{name}</b><span>{note}</span></span>
    </Link>
  );
}

/** Until the opening has to give up, in milliseconds. `Sky.module.css` shows the name by itself soon after. */
const patience = 3500;

export function Sky() {
  const sky = useRef<HTMLElement>(null), starry = useRef<HTMLCanvasElement>(null), spare = useRef<HTMLCanvasElement>(null), drawn = useRef<HTMLCanvasElement>(null);
  const origin = useRef<HTMLElement>(null), moon = useRef<HTMLElement>(null), name = useRef<HTMLHeadingElement>(null);
  const scene = useRef<SkyScene>(null), visitors = useRef<Visitors>(null);

  /** Still stars, for when three.js has lost the graphics card or never got it. */
  const standIn = () => {
    if (starry.current?.dataset.lost === undefined) return;
    import("@/scenes/stars").then(({ paintStars }) => {
      if (spare.current) paintStars(spare.current, { sky: sky.current!, origin: origin.current! });
    }).catch((error) => console.warn("The stars could not be drawn.", error));
  };
  const onLost = useEffectEvent(standIn);

  useDrawing(() => {
    scene.current?.draw();
    standIn();
    visitors.current?.fit();
  });

  useEffect(() => {
    let gone = false;
    const canvas = starry.current!;
    const root = document.documentElement;

    document.fonts.ready.then(() => {
      if (gone) return;
      visitors.current = createVisitors(drawn.current!, { sky: sky.current!, name: name.current!, moon: moon.current!, onShip: (out) => scene.current?.hurry(out) });
      visitors.current.fit();
      visitors.current.start("opening" in root.dataset && performance.now() < patience);
      delete root.dataset.opening;
    });

    Promise.all([import("@/scenes/sky"), document.fonts.ready]).then(([{ createSky }]) => {
      if (gone) return;
      scene.current = createSky(canvas, { sky: sky.current!, origin: origin.current! });
      // Added after the scene's own listener, which marks the canvas as lost.
      canvas.addEventListener("webglcontextlost", onLost);
      scene.current.draw();
      canvas.dataset.ready = "";
      onLost();
    }).catch((error) => console.warn("The sky could not be drawn.", error));

    return () => {
      gone = true;
      canvas.removeEventListener("webglcontextlost", onLost);
      visitors.current?.dispose();
      scene.current?.dispose();
      visitors.current = scene.current = null;
    };
  }, []);

  return (
    <header className={styles.sky} ref={sky}>
      <canvas className={styles.stars} aria-hidden="true" ref={starry} />
      <canvas className={styles.spare} aria-hidden="true" ref={spare} />
      <canvas className={styles.drawn} aria-hidden="true" ref={drawn} />
      <i className={styles.origin} ref={origin} />
      <i className={styles.moon} ref={moon} />
      {marks.map((mark) => <Mark key={mark.id} {...mark} />)}
      <div className={`wrap ${styles.wrap}`}>
        <div className={styles.intro} data-text>
          <h1 ref={name}>{site.name}</h1>
          <p>{site.intro}</p>
          <p className={styles.phone}><Links /></p>
        </div>
      </div>
    </header>
  );
}
