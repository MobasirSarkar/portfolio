import gsap from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { words } from "@/data/site";
import { useDrawing, useSketch } from "@/hooks/drawing";
import { createPen, type Pen } from "@/lib/pen";
import { ring, still, stroke, type Point } from "@/lib/plate";
import { buildTown, dispatch, type Rule, type Town } from "@/lib/roads";
import { drawCar, drawMap } from "@/scenes/map";
import { Action, Choice } from "./Choice";
import { Result } from "./Result";
import styles from "./drawings.module.css";

gsap.registerPlugin(DrawSVGPlugin);

const label = { right: 22, left: -82, width: 62, height: 40 };

/** Writes "rider" on the side with room for it, away from the cars. */
function labelSide({ places, cars, rider }: Town, width: number) {
  const { x, y } = places[rider];
  const free = (side: number) => x + side > 0 && x + side + label.width < width
    && cars.every((car) => Math.abs(places[car].x - x - side - label.width / 2) > label.width / 2 + 14 || Math.abs(places[car].y - y + 14) > label.height);
  return x + (free(label.right) || !free(label.left) ? label.right : label.left);
}

/** The place and heading after driving `distance` along a path. */
function along(path: Point[], distance: number) {
  for (let i = 1; i < path.length; i++) {
    const [a, b] = path[i - 1], [c, d] = path[i], length = Math.hypot(c - a, d - b);
    if (distance <= length || i === path.length - 1) {
      const t = Math.min(1, distance / length);
      return { x: a + (c - a) * t, y: b + (d - b) * t, angle: Math.atan2(d - b, c - a) };
    }
    distance -= length;
  }
  return { x: path[0][0], y: path[0][1], angle: 0 };
}

export function Dispatch() {
  const map = useRef<HTMLCanvasElement>(null), top = useRef<HTMLCanvasElement>(null), route = useRef<SVGPathElement>(null);
  const pen = useRef<Pen>(null);
  const [rule, setRule] = useState<Rule>("road");
  const [town, setTown] = useState<Town>();
  const [refused, setRefused] = useState<ReadonlySet<number>>(new Set());
  const [drawn, setDrawn] = useState(false);

  const chosen = town && dispatch(town, rule, refused), other = town && dispatch(town, rule === "line" ? "road" : "line", refused);
  const rider = town?.places[town.rider], path = (chosen?.path ?? []).map((i): Point => [town!.places[i].x, town!.places[i].y]);
  const number = (car: number) => town!.cars.indexOf(car) + 1;

  // The map is drawn once. Only the cars, on a sheet of their own, are drawn again as they move.
  const sketch = useSketch(map, (pen) => { if (town) drawMap(pen, town); }, { done: () => setDrawn(true) });
  useEffect(() => sketch.current?.fit(), [town?.places, sketch]);

  function paint(t: number) {
    if (!pen.current || !town || !rider) return;
    pen.current.begin(0);
    for (const car of town.cars) {
      if (car === chosen?.car) continue;
      const here = town.places[car], to = town.places[here.roads[0][0]];
      drawCar(pen.current, { number: number(car), x: here.x, y: here.y, angle: Math.atan2(to.y - here.y, to.x - here.x), chosen: false, refused: refused.has(car) });
    }
    if (chosen) drawCar(pen.current, { number: number(chosen.car), ...along(path, Math.max(0, chosen.drive - 24) * t), chosen: true, refused: false });
    pen.current.dot(rider.x, rider.y, 9, pen.current.paper);
    pen.current.dot(rider.x, rider.y, 4.5, pen.current.ink);
  }

  useDrawing(() => {
    pen.current ??= createPen(top.current!);
    const before = pen.current.width;
    pen.current.fit();
    if (town && before === pen.current.width) return paint(0);
    setRefused(new Set());
    setTown(buildTown(pen.current.width, pen.current.height));
  });

  // Each new choice draws the route, then the car drives it.
  useEffect(() => {
    paint(0);
    if (!drawn || still() || !chosen) return;
    const drive = { t: 0 };
    const motion = gsap.timeline()
      .from(route.current, { drawSVG: 0, duration: 0.65, ease: "power2.out" })
      .to(drive, { t: 1, duration: 0.9 + chosen.drive * 0.003, ease: "power2.inOut", onUpdate: () => paint(drive.t) }, 0.5);
    return () => { motion.revert(); };
    // `paint` and the choice come from these four.
  }, [town, rule, refused, drawn]);

  function moveTo(place: number | undefined) {
    if (!town || place === undefined) return;
    setRefused(new Set());
    setTown({ ...town, rider: place });
  }
  const free = () => town!.reachable.filter((place) => !town!.cars.includes(place) && place !== town!.rider);
  const moveAnywhere = () => { const places = free(); moveTo(places[Math.floor(Math.random() * places.length)]); };
  function moveToClick(event: MouseEvent) {
    if (!town) return;
    const box = top.current!.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const away = (i: number) => Math.hypot(town.places[i].x - x, town.places[i].y - y);
    moveTo(free().sort((a, b) => away(a) - away(b))[0]);
  }

  const again = refused.size > 0 && "Asked the next-best car at once. ";
  return (
    <div>
      <Choice label={words.dispatch.group} value={rule} onPick={setRule} options={[{ value: "line", label: words.dispatch.line }, { value: "road", label: words.dispatch.road }]}>
        <Action disabled={!chosen} onClick={() => chosen && setRefused(new Set([...refused, chosen.car]))}>{words.dispatch.refuse}</Action>
        <Action onClick={moveAnywhere}>{words.dispatch.move}</Action>
      </Choice>
      <div className={`picture ${styles.dispatch}`} data-drawn={drawn || undefined}>
        <canvas aria-hidden="true" ref={map} />
        <canvas role="img" aria-label={words.dispatch.picture} onClick={moveToClick} ref={top} />
        <svg aria-hidden="true">
          {path.length > 0 && <path className="pen" d={stroke(path)} ref={route} />}
          {rider && <path className="pen" d={ring(rider.x, rider.y, 15, 2)} />}
          {rider && <text x={labelSide(town, pen.current!.width)} y={rider.y - 12}>{words.dispatch.rider}</text>}
        </svg>
      </div>
      <Result name={`${rule}${chosen?.car}${other?.car}`}>
        {!town ? "" : !chosen || !other ? words.dispatch.nobody
          : chosen.car === other.car ? <>{again}<b>Car {number(chosen.car)}</b> is nearest both ways this time.</>
          : rule === "line" ? <><b>Car {number(chosen.car)}</b> looks nearest, but its drive is {(chosen.drive / other.drive).toFixed(1)} times as long as car {number(other.car)}'s.</>
          : <>{again}<b>Car {number(chosen.car)}</b> has the shortest drive, even though car {number(other.car)} looks closer on the map.</>}
      </Result>
    </div>
  );
}
