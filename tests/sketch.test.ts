import { beforeEach, expect, test } from "bun:test";
import { createReveal } from "@/lib/sketch";

let top = 0, quiet = false;
const element = { getBoundingClientRect: () => ({ top, height: 400 }) } as Element;

beforeEach(() => {
  top = 1000;
  quiet = false;
  Object.assign(globalThis, { innerHeight: 900, matchMedia: () => ({ matches: quiet }) });
});

/** Two seconds of frames at one place on the page. */
const wait = (reveal: (seconds: number) => number) => { let part = 0; for (let i = 0; i < 120; i++) part = reveal(1 / 60); return part; };

test("a sketch is made as it scrolls in, and is whole once it can all be seen", () => {
  const reveal = createReveal(element);
  expect(wait(reveal)).toBe(0);
  top = 740;
  const half = wait(reveal);
  expect(half).toBeGreaterThan(0.3);
  expect(half).toBeLessThan(0.8);
  top = 300;
  expect(wait(reveal)).toBe(1);
});

test("a jump down the page still leaves no more than half a second of drawing", () => {
  const reveal = createReveal(element);
  top = 200;
  let part = 0;
  for (let i = 0; i < 30; i++) part = reveal(1 / 60);
  expect(part).toBe(1);
});

test("scrolling back never rubs a sketch out", () => {
  const reveal = createReveal(element);
  top = 740;
  const half = wait(reveal);
  top = 1000;
  expect(wait(reveal)).toBe(half);
});

test("with motion off a sketch is whole at once", () => {
  quiet = true;
  expect(createReveal(element)(0)).toBe(1);
});
