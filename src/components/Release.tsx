import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { ReleaseData } from "@/content/schema";
import { words } from "@/data/site";
import { useDrawing } from "@/hooks/drawing";
import { createRelease } from "@/scenes/release";
import { Action, Choice } from "./Choice";
import { Result } from "./Result";
import styles from "./Release.module.css";

type Side = "works" | "breaks";

/** The way a change takes from a pull request to the users, flown by the ship. */
export function Release({ data }: { data: ReleaseData }) {
  const canvas = useRef<HTMLCanvasElement>(null), list = useRef<HTMLOListElement>(null), scene = useRef<ReturnType<typeof createRelease>>(null);
  const [side, setSide] = useState<Side>("works");

  function send(which: Side) {
    setSide(which);
    scene.current?.send(which === "breaks");
  }

  const onDrawn = useEffectEvent(() => send(side));
  useEffect(() => {
    scene.current = createRelease(canvas.current!, list.current!, onDrawn);
    return () => scene.current?.dispose();
  }, []);
  useDrawing(() => scene.current?.fit());

  return (
    <div>
      <Choice label={words.release.group} value={side} onPick={send} options={[{ value: "works", label: words.release.works }, { value: "breaks", label: words.release.breaks }]}>
        <Action onClick={() => send(side)}>{words.release.again}</Action>
      </Choice>
      <div className={styles.way}>
        <canvas aria-hidden="true" ref={canvas} />
        <ol ref={list}>
          {data.stops.map(({ name, text }) => (
            <li key={name}><i className={styles.stop} data-stop /><i className={styles.planet} data-planet /><span><b>{name}</b>{text}</span></li>
          ))}
        </ol>
      </div>
      <Result name={side}><b>{data[side].title}</b> {data[side].text}</Result>
    </div>
  );
}
