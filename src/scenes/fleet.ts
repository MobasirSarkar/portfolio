import { clamp } from "@/lib/math";
import { ease, mix, oval, type Pen } from "@/lib/pen";
import { still, type Point } from "@/lib/plate";
import { drawSatellite } from "./cast";
import { drawBall } from "./moon";

const degree = Math.PI / 180, tower = 74, top = -90;

/** Everything below stands on 0,0 and is as tall as its numbers say. `turn` is how far the wheels have rolled. */
function wheels({ line, paper }: Pen, places: number[], turn: number, radius = 5.5) {
  for (const x of places) {
    line(oval(x, -radius, radius, radius, 8), { closed: true, fill: paper, width: 1.8, shake: 0.4 });
    line([[x - Math.cos(turn) * 3, -radius - Math.sin(turn) * 3], [x + Math.cos(turn) * 3, -radius + Math.sin(turn) * 3]], { width: 1.2, shake: 0.2 });
  }
}

const solid = { closed: true, straight: true, shake: 0.7 };
const pane = { closed: true, straight: true, width: 1.3, shake: 0.4 };

const vehicles: ((pen: Pen, turn: number) => number)[] = [
  // A car
  (pen, turn) => {
    pen.line([[-26, -6], [-26, -15], [-17, -17], [-10, -28], [8, -28], [16, -17], [25, -15], [27, -6]], { ...solid, fill: pen.paper });
    pen.line([[-13, -17], [-8, -25], [-2, -25], [-2, -17]], pane);
    pen.line([[2, -17], [2, -25], [6.5, -25], [12, -17]], pane);
    pen.line([[-2, -13], [2, -13]], { width: 1.3, shake: 0.2 });
    wheels(pen, [-15, 16], turn, 6);
    return 28;
  },
  // A lorry
  (pen, turn) => {
    pen.line([[-42, -8], [-42, -42], [10, -42], [10, -8]], { ...solid, fill: pen.paper });
    pen.line([[13, -8], [13, -32], [24, -32], [32, -20], [32, -8]], { ...solid, fill: pen.paper });
    pen.line([[17, -19], [17, -28], [22, -28], [28, -19]], pane);
    for (const y of [-34, -26, -18]) pen.line([[-36, y], [4, y - 0.5]], { width: 1.1, strength: 0.45, shake: 0.4 });
    wheels(pen, [-31, -17, 22], turn, 6);
    return 42;
  },
  // A bus
  (pen, turn) => {
    pen.line([[-40, -8], [-40, -34], [-37, -37], [36, -37], [40, -32], [41, -8]], { ...solid, fill: pen.paper });
    for (let i = 0; i < 5; i++) pen.line([[-35 + i * 14.5, -20], [-35 + i * 14.5, -31], [-25 + i * 14.5, -31], [-25 + i * 14.5, -20]], pane);
    pen.line([[-39, -14], [40, -14]], { width: 1.1, strength: 0.5 });
    wheels(pen, [-25, 25], turn, 6);
    return 37;
  },
  // A scooter and its rider
  (pen, turn) => {
    // Clear paper first, so nothing behind it shows through.
    pen.line([[-19, -5], [-14, -24], [-10, -44], [4, -44], [17, -27], [20, -5]], { ...solid, fill: pen.paper, colour: pen.paper, width: 3 });
    wheels(pen, [-14, 15], turn);
    pen.line([[-14, -7], [-12, -15], [1, -15], [4, -7], [10, -7], [14, -23], [9, -26]], { width: 2, straight: true, shake: 0.4 });
    pen.line([[-6, -16], [-6, -30], [10, -25]], { width: 2, straight: true, shake: 0.4 });
    pen.line([[-6, -16], [4, -16], [5, -8]], { width: 2, straight: true, shake: 0.4 });
    pen.line(oval(-3, -37, 6, 6, 8), { closed: true, fill: pen.paper, width: 1.8, shake: 0.4 });
    pen.line([[-1, -38], [3, -37]], { width: 1.5, shake: 0.2 });
    return 44;
  },
];
/** Where each one starts, how fast it goes in degrees a second, and which way. */
const trips = [[-150, 7], [35, 4.2], [128, 5.2], [-28, 9]];

const tree = ({ line, paper }: Pen, tall: number) => {
  line([[0, 2], [0, -tall * 0.5]], { width: 1.8 });
  line(oval(0, -tall * 0.68, tall * 0.27, tall * 0.33, 8), { closed: true, fill: paper, width: 1.7, shake: 1.4 });
  line([[tall * 0.05, -tall * 0.5], [tall * 0.17, -tall * 0.62]], { width: 1.1, strength: 0.5 });
};
const pine = ({ line, paper }: Pen, tall: number) => {
  line([[0, 2], [0, -tall * 0.2]], { width: 1.8 });
  for (const [low, wide] of [[0.18, 0.3], [0.42, 0.23], [0.64, 0.16]]) line([[-tall * wide, -tall * low], [0, -tall * (low + 0.36)], [tall * wide, -tall * low]], { ...solid, fill: paper, width: 1.6 });
};
const house = ({ line, paper }: Pen, tall: number) => {
  line([[-14, 4], [-14, -tall * 0.55], [14, -tall * 0.55], [14, 4]], { ...solid, closed: false, fill: paper, width: 1.8 });
  line([[-19, -tall * 0.52], [0, -tall], [19, -tall * 0.52]], { ...solid, fill: paper, width: 1.8 });
  line([[-9, 3], [-9, -10], [-2, -10], [-2, 3]], { width: 1.3, straight: true, shake: 0.3 });
  line([[4, -5], [4, -11], [10, -11], [10, -5]], pane);
};
const block = ({ line, paper }: Pen, tall: number) => {
  line([[-12, 4], [-12, -tall], [12, -tall], [12, 4]], { ...solid, closed: false, fill: paper, width: 1.8 });
  for (let y = 10; y < tall - 4; y += 9) for (const x of [-5, 5]) line([[x - 2, -y], [x + 2, -y]], { width: 2, strength: 0.6, shake: 0.3 });
};
const scenery: [at: number, draw: (pen: Pen, tall: number) => void, tall: number][] = [
  [-128, pine, 40], [-117, pine, 30], [-62, house, 34], [-46, tree, 38], [2, block, 52], [13, block, 36],
  [58, pine, 38], [70, tree, 32], [98, house, 32], [146, tree, 36], [157, pine, 30], [193, block, 46], [212, house, 32],
];

/** The tower that takes in every position. */
function drawTower({ line, dot, ink }: Pen) {
  line([[-13, 3], [-3, -tower + 8]], { width: 2 });
  line([[13, 3], [3, -tower + 8]], { width: 2 });
  for (let i = 0; i < 4; i++) {
    const wide = (y: number) => 13 - (10 * y) / (tower - 8), a = i * 16, b = a + 16;
    line([[-wide(a), -a], [wide(b), -b]], { width: 1.2, strength: 0.7, shake: 0.4 });
    line([[wide(a), -a], [-wide(b), -b]], { width: 1.2, strength: 0.7, shake: 0.4 });
  }
  dot(0, -tower, 4, ink);
}

/** A small planet with a fleet on its road. Each vehicle keeps sending its position to the tower. */
export function createFleet() {
  let turned = 0, held = false;

  return {
    paint(pen: Pen, now: number, seconds: number) {
      const { line, dot, width, height, ink } = pen, time = now / 1000, R = Math.min(width * 0.27, height * 0.3), size = clamp(R / 128, 0.66, 1);
      if (!held) turned += (0 - turned) * Math.min(1, seconds * 1.5);
      const planet = turned + (still() ? 0 : Math.sin(time * 0.2) * 4);
      const place = (angle: number, out: number): Point => [Math.cos((angle + planet) * degree) * out, Math.sin((angle + planet) * degree) * out];
      /** Draws something standing on the ground. */
      const stand = (angle: number, flip: number, draw: () => void) => pen.at(...place(angle, R), (angle + planet + 90) * degree, size * flip, size, draw);

      pen.at(width * 0.5, height * 0.55, 0, 1, 1, () => {
        // Quieter than the vehicles, which are what to look at.
        pen.faded(0.55, () => { for (const [at, draw, tall] of scenery) stand(at, 1, () => draw(pen, tall)); });
        stand(top, 1, () => drawTower(pen));
        drawBall(pen, R, 0.8, 0, []);
        // The middle of the road
        for (let a = 0; a < 360; a += 12) line([place(a, R - 9), place(a + 5, R - 9)], { width: 1.2, strength: 0.45, shake: 0.3, seed: 400 + a });

        trips.forEach(([from, speed], i) => {
          const way = i % 2 ? -1 : 1, angle = from + way * speed * time;
          let tall = 0;
          stand(angle, way, () => { tall = vehicles[i](pen, (time * speed * degree * R) / 5.5); });
          // Where it has been: dots that stay on the ground.
          const last = Math.floor((angle * way) / 4);
          for (let n = 1; n < 8; n++) pen.faded(1 - n / 8, () => dot(...place((last - n) * 4 * way, R - 18), 1.7, ink));

          const rise = R + (tall + 5) * size, goal = R + tower * size, far = ((top - angle) % 360 + 540) % 360 - 180;
          dot(...place(angle, rise - 1), 2.4, ink);
          for (let n = 0; n < 7; n++) {
            const t = (time * 0.3 + i * 0.29 + n / 7) % 1, out = mix(rise, goal, t) + Math.sin(Math.PI * t) * (6 + Math.abs(far) * 0.1);
            pen.faded(Math.min(1, t * 8, (1 - t) * 10), () => dot(...place(angle + far * ease(t), out), 2.1, ink));
          }
        });
        // Rings around the tower as positions come in
        for (let n = 0; n < 2; n++) {
          const t = still() ? 0.35 + n * 0.4 : (time * 0.55 + n / 2) % 1, [x, y] = place(top, R + tower * size);
          pen.faded((1 - t) * 0.8, () => line(oval(x, y, 7 + t * 15, 7 + t * 15, 10), { closed: true, width: 1.5, colour: ink, shake: 0.6, seed: 900 + n }));
        }
        pen.at(Math.min(R * 1.75, width / 2 - 50 * size), -R * 1.22 + Math.sin(time * 0.7) * 6, -0.35 + Math.sin(time * 0.4) * 0.05, 0.62 * size, 0.62 * size, () => drawSatellite(pen));
      });
    },
    /** Turns the planet by hand, in degrees. Letting go sends it slowly back. */
    turnTo(angle: number | null) {
      held = angle !== null;
      turned = angle ?? ((((turned + 180) % 360) + 360) % 360) - 180;
    },
    turned: () => turned,
  };
}
