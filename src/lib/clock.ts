const day = 24 * 60;
const minutes = (clock: string) => { const [h, m] = clock.split(":").map(Number); return h * 60 + m; };

/** Minutes from `start` to `clock`, going past midnight if needed. */
export const fromClock = (clock: string, start: string) => (minutes(clock) - minutes(start) + day) % day;

/** The time on the clock some minutes after `start`. */
export function toClock(after: number, start: string) {
  const at = (minutes(start) + after) % day;
  return [Math.floor(at / 60), at % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
