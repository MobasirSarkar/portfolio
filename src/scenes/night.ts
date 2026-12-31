import { clamp, seeded } from "@/lib/math";
import { ease, oval, type Pen } from "@/lib/pen";
import { noise, type Point } from "@/lib/plate";
import { drawCreature } from "./cast";
import { craters, drawBall } from "./moon";

/** Where the moon starts and ends, as a share of the width. */
export const edge = 0.07;
const pits = craters().filter(({ size }) => size > 0.06);

/** The steps of the night, in the order of the content file. */
enum Step { goal, work, tests, failed, again, passed, morning }

export interface Moment {
  /** From 0 at dusk to 1 at dawn. */
  t: number;
  step: Step;
  /** How far this step has got, from 0 to 1. */
  part: number;
}

/** How long the creature stares at a failed test before it starts on the fix. */
const shock = 0.32;

/** A base cut open under the moon: someone asleep on the left, the work going on at the right. */
export function drawNight(pen: Pen, { t, step, part }: Moment, now: number) {
  const { line, dot, width, height, ink, paper } = pen, compact = width < 640, random = seeded(33);
  const size = Math.min(0.98, (width - 20) / 520), dawn = clamp((t - 0.74) / 0.26), middle = width * (compact ? 0.5 : 0.56);
  const ground = (x: number) => height - 34 - 20 * noise(x / 170 + 3, 2) - 7 * noise(x / 38, 7);
  const ridge = (from: number, to: number, down = 0): Point[] => {
    const count = Math.max(2, Math.round((to - from) / 26));
    return Array.from({ length: count + 1 }, (_, i) => { const x = from + ((to - from) * i) / count; return [x, ground(x) + down]; });
  };
  const floor = ground(middle) + 6, half = 262 * size;

  line(ridge(2, width - 2), { width: 2.2 });
  // Pencil strokes that follow the ground, fewer further down.
  for (let i = 0; i < width / 17; i++) {
    const x = random() * width, down = 7 + random() ** 1.6 * 26, long = 22 + random() * 70;
    line(ridge(x, Math.min(width - 4, x + long), down), { width: 1.1, strength: 0.5 - down / 100 });
  }

  // The first light comes up behind the ground.
  for (let i = 0; i < 60; i++) {
    const at = random() * width, up = 8 + random() ** 1.5 * 120, long = 30 + random() * 90, sooner = random();
    if (sooner < dawn) line([[at, ground(at) - up], [at + long / 2, ground(at) - up - 1.5], [at + long, ground(at) - up]], { width: 1.3, colour: ink, strength: 0.65 - up / 260, seed: 500 + i });
  }

  const radius = compact ? 22 : 36, mx = width * (edge + (1 - 2 * edge) * t), my = height * ((compact ? 0.66 : 0.74) - (compact ? 0.53 : 0.62) * Math.sin(Math.PI * (0.09 + 0.82 * t)));
  for (let i = 0; i < width / 9; i++) {
    const at = random() * width, up = random() * height * 0.8, far = random(), sooner = random();
    if (sooner < dawn * 1.1 || Math.hypot(at - mx, up - my) < radius + 8 || up > ground(at) - 12) continue;
    pen.faded(0.35 + far * 0.65, () => {
      if (far < 0.95) return dot(at, up, 0.5 + far * 0.75);
      line([[at - 5, up], [at + 5, up]], { width: 1, shake: 0.3, seed: 700 + i });
      line([[at, up - 6], [at, up + 6]], { width: 1, shake: 0.3, seed: 900 + i });
    });
  }
  pen.at(mx, my, 0, 1, 1, () => drawBall(pen, radius, 0.62, 2.2 + t * 1.6, pits));

  pen.at(middle, floor, 0, size, size, () => drawBase(pen, { t, step, part }, now, compact ? 1.4 : 1));
  // The ground in front of the base.
  line(ridge(middle - half, middle + half, 4), { width: 2.2, fill: paper, seed: 650 });
}

/** About 520 wide and 270 tall, standing on 0,0. `bold` makes up for a small scale. */
function drawBase(pen: Pen, { step, part }: Moment, now: number, bold: number) {
  const { dot, ink, text, paper } = pen, seconds = now / 1000;
  const line: Pen["line"] = (points, how = {}) => pen.line(points, { ...how, width: (how.width ?? 2) * bold });
  const bow = (a: number, b: number): Point[] => Array.from({ length: 21 }, (_, i) => { const q = Math.PI * (1 + i / 20); return [Math.cos(q) * a, -8 + Math.sin(q) * b]; });
  const working = step === Step.work || (step === Step.failed && part > shock), testing = step === Step.tests || step === Step.again;
  const shocked = step === Step.failed && part <= shock, resting = step >= Step.passed, awake = step === Step.goal || step === Step.morning;

  // The dish on the roof, which speaks up when the work is sent off.
  line([[0, -228], [0, -248]], { width: 1.8 });
  line([[-15, -262], [-10, -251], [0, -247], [10, -251], [15, -262]], { closed: true, fill: paper, width: 1.8 });
  line([[0, -248], [0, -268]], { width: 1.3 });
  dot(0, -270, 2.6, testing ? ink : text);
  // The shell, cut open.
  line([[-254, 4], ...bow(254, 224), [254, 4]], { fill: paper, width: 2.4, seed: 600 });
  line(bow(243, 213), { width: 1.2, strength: 0.6, seed: 601 });
  for (let i = 1; i < 20; i++) {
    const q = Math.PI * (1 + i / 20);
    line([[Math.cos(q) * 243, -8 + Math.sin(q) * 213], [Math.cos(q + 0.02) * 254, -8 + Math.sin(q + 0.02) * 224]], { width: 1.1, strength: 0.5, seed: 602 + i });
  }
  line([[-243, -9], [0, -10], [243, -9]], { width: 1.8, seed: 630 });
  line([[-32, -10], [-32, -110], [-32, -218]], { width: 1.8, seed: 631 });
  line([[-27, -10], [-27, -110], [-27, -217]], { width: 1, strength: 0.45, seed: 632 });

  drawBedroom();
  drawWorkshop();

  function drawBedroom() {
    // A round window
    line(oval(-104, -142, 23, 23, 12), { closed: true, seed: 640 });
    line(oval(-104, -142, 17.5, 17.5, 12), { closed: true, width: 1.2, strength: 0.7, seed: 641 });
    line([[-104, -159], [-104, -125]], { width: 1.1, strength: 0.6, seed: 642 });
    line([[-121, -142], [-87, -142]], { width: 1.1, strength: 0.6, seed: 643 });
    // The bed
    line([[-214, -10], [-214, -72], [-207, -72], [-207, -10]], { straight: true, width: 1.8, seed: 644 });
    line([[-62, -10], [-62, -48], [-55, -48], [-55, -10]], { straight: true, width: 1.8, seed: 645 });
    line([[-207, -20], [-62, -20]], { width: 1.6, seed: 646 });
    line([[-207, -36], [-134, -37], [-62, -36]], { width: 1.8, seed: 647 });
    line(oval(-186, -43, 21, 7, 9), { closed: true, fill: paper, width: 1.6, seed: 648 });

    const breath = awake ? 0 : Math.sin(seconds * 1.6) * 1.8;
    if (awake) {
      // Sitting up with the goal in the evening, and with the finished work in the morning.
      line([[-178, -36], [-180, -58], [-172, -76], [-156, -76], [-149, -58], [-150, -36]], { fill: paper, seed: 651 });
      drawHead(-162, -93, 3.5, false);
      const x = -116, y = -78;
      line([[x - 13, y - 17], [x + 13, y - 19], [x + 14, y + 15], [x - 12, y + 17]], { closed: true, straight: true, fill: paper, width: 1.8, shake: 0.5, seed: 655 });
      if (step === Step.goal) for (let i = 0; i < 3; i++) line([[x - 7, y - 9 + i * 8], [x + (i === 2 ? 1 : 8), y - 10 + i * 8]], { width: 1.3, strength: clamp(part * 6 - i), seed: 656 + i });
      else line([[x - 7, y - 1], [x - 2, y + 6], [x + 8, y - 9]], { width: 2.6, colour: ink, seed: 656 });
      line([[-168, -66], [-150, -56], [x - 11, y + 6]], { width: 7, seed: 659 });
      line([[-168, -66], [-150, -56], [x - 11, y + 6]], { width: 4, colour: paper, seed: 659 });
    } else drawHead(-184, -59, 0, true);
    line(awake ? [[-184, -36], [-176, -44], [-140, -52], [-104, -56], [-76, -50], [-63, -36]] : [[-170, -36], [-166, -52], [-146, -65 - breath], [-116, -62 - breath], [-88, -56], [-70, -50], [-63, -36]], { fill: paper, width: 2.1, seed: 661 });
    line(awake ? [[-150, -40], [-120, -45], [-84, -42]] : [[-150, -46], [-124, -50 - breath], [-92, -44]], { width: 1.1, strength: 0.55, seed: 662 });
    if (!awake) drawSleep(-166, -84);
  }

  function drawHead(x: number, y: number, look: number, asleep: boolean) {
    line(oval(x, y, 19, 18.5, 11), { closed: true, fill: paper, width: 2.1, seed: 652 });
    line(oval(x + 2 + look * 0.6, y, 13, 11, 10), { closed: true, width: 1.5, seed: 653 });
    for (const side of [-1, 1]) {
      const eye = x + 2 + look + side * 5;
      if (asleep) line([[eye - 3, y - 0.5], [eye, y + 1.4], [eye + 3, y - 0.5]], { width: 1.4, shake: 0.2, seed: 654 });
      else dot(eye, y - 0.5, 1.7 * bold);
    }
    if (!asleep) line([[x + look - 1, y + 4.5], [x + 2 + look, y + 5.8], [x + look + 5, y + 4.5]], { width: 1.2, shake: 0.2, seed: 654 });
  }

  /** Three letters that float up and fade. */
  function drawSleep(x: number, y: number) {
    for (let i = 0; i < 3; i++) {
      const q = now ? (seconds * 0.28 + i / 3) % 1 : (i + 0.6) / 3, s = 3 + q * 5, zx = x + q * 20 + Math.sin(q * 7) * 3, zy = y - q * 46;
      pen.faded(Math.sin(q * Math.PI), () => line([[zx - s, zy - s], [zx + s, zy - s], [zx - s, zy + s], [zx + s, zy + s]], { straight: true, width: 1.7, colour: ink, shake: 0.4, seed: 664 + i }));
    }
  }

  function drawWorkshop() {
    drawBoard();
    // The goal, pinned to the wall once it is written.
    if (step > Step.goal) {
      line([[-8, -92], [21, -93], [22, -58], [-7, -57]], { closed: true, straight: true, width: 1.6, shake: 0.5, seed: 670 });
      for (let i = 0; i < 3; i++) line([[-1, -82 + i * 8], [i === 2 ? 7 : 15, -83 + i * 8]], { width: 1.2, strength: 0.8, seed: 671 + i });
      dot(7, -93, 2.4 * bold, ink);
    }
    // The lamp stays on while there is work.
    const lit = step > Step.goal && !resting;
    line([[154, -174], [154, -152]], { width: 1.4, seed: 674 });
    line([[146, -152], [162, -152], [172, -138], [136, -138]], { closed: true, straight: true, fill: lit ? ink : paper, colour: lit ? ink : text, width: 1.8, seed: 675 });
    if (lit) for (let i = 0; i < 5; i++) line([[140 + i * 7, -130], [140 + i * 7 + (i - 2) * 7, -110]], { width: 1.2, colour: ink, strength: 0.5, seed: 676 + i });

    const hop = shocked ? Math.abs(Math.sin(part * 40)) * 9 : 0, blink = resting || (now % 3100 > 2960 && !shocked);
    const look: Point = working ? [0, 0.9] : testing || shocked ? [-0.9, -0.5] : [-1, 0.1];
    pen.at(154, -78 - hop + (resting ? 3 : 0), resting ? 0.07 : 0, 0.84 * (bold > 1 ? 1.08 : 1), 0.84, () => drawCreature(pen, look, blink));
    // The desk, with the laptop's back to us and two hands on it.
    line([[70, -52], [150, -53], [228, -52]], { width: 2.4, seed: 690 });
    line([[80, -51], [80, -10], [218, -10], [218, -51]], { straight: true, fill: paper, width: 1.8, seed: 691 });
    line([[174, -50], [174, -11]], { width: 1.2, strength: 0.6, seed: 692 });
    line([[174, -31], [217, -31]], { width: 1.2, strength: 0.6, seed: 693 });
    for (const y of [-41, -21]) line([[190, y], [201, y]], { width: 1.5, seed: 694 });
    line([[131, -53], [128, -72], [180, -72], [177, -53]], { closed: true, straight: true, fill: paper, width: 1.8, shake: 0.5, seed: 695 });
    dot(154, -62.5, 2.2 * bold, resting ? text : ink);
    for (const side of [-1, 1]) {
      const tap = working && now ? Math.max(0, Math.sin(seconds * 17 + side)) * 4.5 : 0;
      line(oval(154 + side * 33, -56 - tap, 6.5, 4.8, 8), { closed: true, fill: paper, width: 1.7, shake: 0.4, seed: 697 });
    }
    line([[96, -53], [94, -68], [109, -68], [107, -53]], { straight: true, fill: paper, width: 1.6, shake: 0.4, seed: 698 });
    line([[94, -65], [88, -64], [89, -57], [95, -56]], { width: 1.4, shake: 0.3, seed: 699 });
    if (resting) drawSleep(182, -104);
  }

  /** What the work is doing: lines being written, or three tests and how they went. */
  function drawBoard() {
    line([[-10, -182], [116, -184], [117, -108], [-9, -106]], { closed: true, straight: true, width: 2, seed: 710 });
    if (step === Step.goal) return;
    if (working) {
      const written = (step === Step.work ? part : (part - shock) / (1 - shock)) * 13, first = Math.max(0, Math.floor(written) - 4);
      for (let i = first; i < written; i++) {
        const y = -170 + (i - first) * 13, from = 2 + (i * 5 % 3) * 12, long = 26 + ((i * 37) % 44);
        line([[from, y], [from + Math.max(1, long * clamp(written - i)), y]], { width: 2, colour: i % 3 === 1 ? ink : text, strength: 0.8, shake: 0.5, seed: 720 + i });
      }
      return;
    }
    // How many of the three tests are through, and which one fails.
    const through = step === Step.tests ? part * 1.7 : shocked ? 1 : step === Step.again ? part * 3.2 : 3;
    for (let i = 0; i < 3; i++) {
      const y = -166 + i * 21, passed = i < Math.floor(through), now_ = i === Math.floor(through);
      line([[30, y], [i === 1 ? 78 : 96, y - 0.5]], { width: 1.8, strength: passed || now_ ? 0.85 : 0.35, seed: 740 + i });
      if (passed) line([[3, y], [8, y + 6], [18, y - 7]], { width: 2.8, colour: ink, seed: 744 + i });
      else if (shocked && now_) {
        line([[4, y - 6], [17, y + 6]], { width: 3, seed: 750 });
        line([[17, y - 6], [4, y + 6]], { width: 3, seed: 751 });
      } else {
        const from = now_ ? seconds * 5 : 0, round = now_ ? 4.4 : 6.283;
        line(Array.from({ length: 9 }, (_, j): Point => { const q = from + (j / 8) * round; return [10.5 + Math.cos(q) * 6.5, y + Math.sin(q) * 6.5]; }), { width: 1.7, strength: now_ ? 1 : 0.35, shake: 0.3, seed: 754 + i });
      }
    }
    if (shocked) pen.faded(ease(part * 12), () => { for (let i = -1; i < 2; i++) line([[154 + i * 15, -124 + Math.abs(i) * 3], [154 + i * 21, -134 + Math.abs(i) * 5]], { width: 2, seed: 760 + i }); });
  }
}
