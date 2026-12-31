import { expect, test } from "bun:test";
import { fromClock, toClock } from "../src/lib/clock";
import { tallyGrid } from "../src/lib/tally";

test("a night runs past midnight and back to the same clock", () => {
  expect(fromClock("07:00", "23:00")).toBe(480);
  expect(toClock(480, "23:00")).toBe("07:00");
  expect(toClock(fromClock("02:25", "23:00"), "23:00")).toBe("02:25");
});

test.each([[1120, 276], [350, 462], [280, 462]])("every tally mark fits on a %ix%i sheet", (width, height) => {
  const cell = tallyGrid(width, height, 6596);
  expect(Math.floor(width / cell) * Math.floor(height / cell) * 5).toBeGreaterThanOrEqual(6596);
});
