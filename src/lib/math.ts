export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

/** The same numbers every time, so a drawing looks the same on every visit. */
export function seeded(seed: number) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}
