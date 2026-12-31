import { clamp } from "./math";
import { curve, type Route, type Spot } from "./route";

/** The page, measured from the top of `main`. */
export interface Page {
  width: number;
  /** Where the text begins and ends. */
  left: number;
  right: number;
  /** The empty bands between sections, from top to bottom. */
  gaps: { top: number; bottom: number }[];
  /** Where the ship hovers before it comes down. */
  hover: Spot;
}

const between = 140;
/** A margin narrower than this has no room for the ship, which then flies outside the page and only crosses it. */
const narrowest = 66;

/** The ship is as large as the margins allow. */
export const shipSize = ({ left }: Pick<Page, "left">) => (left < narrowest ? 0.46 : clamp(left / 190, 0.4, 0.78));

/**
 * The way down the page: along one margin, across in the band before the next section, and along the
 * other margin. It ends on the right, where it comes up into the wind above the landing place.
 */
export function journey({ width, left, right, gaps, hover }: Page): Route {
  const half = 45 * shipSize({ left }), roomy = left >= narrowest, out = 130;
  const middle = Math.min(left / 2, 130), sway = roomy ? Math.max(0, Math.min(left - middle, middle) - half - 14) : 0;
  const lanes = roomy ? [left - middle, right + middle] : [-out, width + out];
  // It has to finish on the right, so the number of crossings says where it starts.
  let side = gaps.length % 2 ? 0 : 1;
  const places: Spot[] = [[side ? width + out : -out, gaps[0].top + half + 4]];
  gaps.forEach(({ top, bottom }, i) => {
    const from = i ? lanes[side] : places[0][0], to = lanes[1 - side], y = (top + bottom) / 2, slope = Math.max(0, Math.min(16, (bottom - top) / 2 - half - 8));
    const steps = Math.max(2, Math.round(Math.abs(to - from) / between));
    for (let j = 1; j < steps; j++) places.push([from + ((to - from) * j) / steps, y + slope * (2 * (j / steps) - 1)]);
    side = 1 - side;
    const end = i + 1 < gaps.length ? gaps[i + 1].top : hover[1] - 60, long = end - bottom, stops = Math.max(1, Math.round(long / between));
    for (let j = 0; j <= stops; j++) places.push([lanes[side] + (j % 2 ? sway : -sway) * (j && j < stops ? 1 : 0), bottom + 10 + ((long - 10) * j) / stops]);
  });
  const [x, y] = hover, lane = lanes[1], dip = width < 820 ? 0.5 : 1;
  places.push([x + (lane - x) * 0.86, y + 12 * dip], [x + (lane - x) * 0.5, y + 48 * dip], [x + (lane - x) * 0.14, y + 34 * dip], [x, y]);
  return curve(places);
}

/** Where on the screen a gap is when the ship starts to cross it, and when it is through, from the top. */
const enter = 0.84, leave = 0.26;
/** The most the ship may fly for each pixel the page is scrolled. */
const rush = 4;

/**
 * How far along the way the ship should be, for how far the page is scrolled. Each crossing takes more
 * than half a screen of scrolling, so the ship never has to rush. `top` is where `main` starts, `end` the last scroll place.
 */
export function pace({ points, length }: Route, gaps: Page["gaps"], { top, height, end }: { top: number; height: number; end: number }) {
  const step = length / (points.length - 1), marks: Spot[] = [[top + gaps[0].top - height, 0]];
  for (const gap of gaps) {
    const middle = top + (gap.top + gap.bottom) / 2;
    marks.push([middle - height * enter, points.findIndex(([, y]) => y >= gap.top) * step], [middle - height * leave, points.findLastIndex(([, y]) => y <= gap.bottom) * step]);
  }
  marks.push([end, length]);
  // Short sections and the end of the page leave less room, so some have to start sooner.
  for (let i = marks.length - 2; i >= 0; i--) marks[i][0] = Math.min(marks[i][0], marks[i + 1][0] - (marks[i + 1][1] - marks[i][1]) / rush);
  return (scroll: number) => {
    const i = marks.findIndex(([at]) => at > scroll);
    if (i < 1) return i ? length : 0;
    const [a, b] = [marks[i - 1], marks[i]];
    return a[1] + ((b[1] - a[1]) * (scroll - a[0])) / (b[0] - a[0]);
  };
}
