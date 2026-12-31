import { useRef, useState, type PointerEvent } from "react";
import type { NightData } from "@/content/schema";
import { words } from "@/data/site";
import { useSketch } from "@/hooks/drawing";
import { fromClock, toClock } from "@/lib/clock";
import { clamp } from "@/lib/math";
import { still } from "@/lib/plate";
import { drawNight, edge } from "@/scenes/night";
import { Action } from "./Choice";
import { Result } from "./Result";
import styles from "./drawings.module.css";

/** The slider moves in steps of five minutes by hand. */
const step = 5, hourMarks = 5;

/** The night plays through once when it is first seen. Taking hold of the moon or the slider stops it. */
export function Night({ data }: { data: NightData }) {
  const canvas = useRef<HTMLCanvasElement>(null), exact = useRef(0);
  const [minutes, setMinutes] = useState(0), [playing, setPlaying] = useState(false);
  const length = fromClock(data.to, data.from), starts = data.steps.map(({ at }) => fromClock(at, data.from));
  const stepAt = (time: number) => starts.findLastIndex((start) => time >= start);
  const clock = toClock(minutes, data.from), here = data.steps[stepAt(minutes)];

  function show(time: number) {
    exact.current = time;
    setMinutes(Math.floor(time));
  }

  const sketch = useSketch(canvas, (pen, now, seconds) => {
    const at = stepAt(exact.current), start = starts[at], long = (starts[at + 1] ?? length) - start;
    // Short steps get more time than the clock would give them, so each sentence can be read.
    if (playing && seconds) {
      show(Math.min(length, exact.current + (seconds * long) / (2.4 + long / 60)));
      if (exact.current === length) setPlaying(false);
    }
    drawNight(pen, { t: exact.current / length, step: at, part: clamp((exact.current - start) / long) }, now);
  }, { moves: 30, done: () => setPlaying(!still()) });

  function hold(time: number) {
    setPlaying(false);
    show(Math.round(time / step) * step);
    if (still()) sketch.current?.redraw();
  }

  const drag = (event: PointerEvent) => {
    if (!event.buttons) return;
    const box = canvas.current!.getBoundingClientRect();
    hold(clamp(((event.clientX - box.left) / box.width - edge) / (1 - 2 * edge)) * length);
  };

  function toggle() {
    if (!playing && exact.current === length) show(0);
    setPlaying(!playing);
  }

  return (
    <div className={styles.night}>
      <div className="row"><p className="muted">{words.night.hint}</p><span className={styles.play}><Action onClick={toggle}>{playing ? words.night.pause : words.night.play}</Action></span></div>
      <div className="picture"><canvas role="img" aria-label={words.night.picture} onPointerMove={drag} ref={canvas} /></div>
      <input className={styles.slider} type="range" min={0} max={length} step={playing ? 1 : step} value={minutes} onChange={(event) => hold(+event.target.value)}
        aria-label={words.night.slider} aria-valuetext={`${clock}. ${here.text}`} />
      <div className={styles.hours} aria-hidden="true">
        {Array.from({ length: hourMarks }, (_, i) => <span key={i}>{toClock((length * i) / (hourMarks - 1), data.from)}</span>)}
      </div>
      <Result name={here.at} quiet={playing}><b>{clock}</b>&ensp;{here.text}</Result>
    </div>
  );
}
