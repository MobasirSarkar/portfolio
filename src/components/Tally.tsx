import { animate } from "animejs";
import { useRef, useState } from "react";
import type { TallyData } from "@/content/schema";
import { words } from "@/data/site";
import { useDrawing, useFirstView } from "@/hooks/drawing";
import { colour, plate, still, values } from "@/lib/plate";
import { tallyGrid } from "@/lib/tally";
import { Action, Choice } from "./Choice";
import { Result } from "./Result";
import styles from "./drawings.module.css";

type Side = "before" | "after";

export function Tally({ data }: { data: TallyData }) {
  const canvas = useRef<HTMLCanvasElement>(null), progress = useRef({ value: 1 });
  const [side, setSide] = useState<Side>("before"), [messages, setMessages] = useState(1);
  const total = data[side].writes * messages;

  /** `few` marks are drawn large in pencil blue, many fill the sheet. */
  function draw(which: Side, sent: number) {
    const { writes } = data[which], few = writes < 100;
    const { context, width, height } = plate(canvas.current!), cell = tallyGrid(width, height, data.before.writes), size = few ? 2.6 : 1;
    const count = few ? writes * (sent - 1) + Math.round(writes * progress.current.value) : Math.round(writes * progress.current.value);
    const step = ((cell * 0.67) / 4) * size, tall = cell * 0.74 * size, perRow = Math.floor(width / cell / size);
    context.strokeStyle = colour(few ? "ink" : "shade");
    context.lineCap = "round";
    context.lineWidth = few ? 2.6 : cell * 0.07;
    context.beginPath();
    for (let i = 0; i < count; i++) {
      const group = Math.floor(i / 5), mark = i % 5;
      const x = (group % perRow) * cell * size + 3, y = Math.floor(group / perRow) * cell * size + 3;
      const a = (values[(i * 7) & 4095] - 0.5) * 1.3 * size, b = (values[(i * 13 + 5) & 4095] - 0.5) * 1.3 * size;
      if (mark < 4) {
        context.moveTo(x + mark * step + a, y + b * 0.6);
        context.lineTo(x + mark * step + b, y + tall + a);
      } else {
        context.moveTo(x - 1.5 + a, y + tall * 0.78 + b);
        context.lineTo(x + 3.4 * step + b, y + tall * 0.2 + a);
      }
    }
    context.stroke();
  }

  function write(which: Side, sent: number) {
    setSide(which);
    setMessages(sent);
    if (still()) return draw(which, sent);
    progress.current = { value: 0 };
    animate(progress.current, { value: 1, duration: data[which].writes < 100 ? 250 : 550, ease: "linear", onUpdate: () => draw(which, sent) });
  }

  useDrawing(() => draw(side, messages));
  useFirstView(canvas, () => write(side, messages));

  return (
    <div>
      <Choice label={words.tally.group} value={side} onPick={(which) => write(which, 1)}
        options={[{ value: "before", label: data.before.label }, { value: "after", label: data.after.label }]}>
        <Action onClick={() => write(side, messages + 1)}>{words.tally.again}</Action>
      </Choice>
      <div className="picture"><canvas className={styles.tally} role="img" aria-label={words.tally.picture} ref={canvas} /></div>
      <Result name={`${side}${messages}`}>
        <b>{total.toLocaleString("en")} database writes</b> {messages === 1 ? "for one message" : `so far, for ${messages} messages`} {data.audience}. {data[side].speed}{" "}
        <span className="muted">{data.source}</span>
      </Result>
    </div>
  );
}
