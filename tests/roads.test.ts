import { expect, test } from "bun:test";
import { buildTown, dispatch, type Place } from "../src/lib/roads";

// Car 1 is close to the rider but its road goes round by 3. Car 2 is further away with a direct road.
const places: Place[] = [
  { x: 0, y: 0, roads: [[2, 50], [3, 90]] },
  { x: 10, y: 0, roads: [[3, 95]] },
  { x: 50, y: 0, roads: [[0, 50]] },
  { x: 0, y: 90, roads: [[0, 90], [1, 95]] },
];
const town = { places, cars: [1, 2], rider: 0 };

test("a straight line picks the close car, the road picks the quick one", () => {
  expect(dispatch(town, "line")).toEqual({ car: 1, drive: 185, path: [1, 3, 0] });
  expect(dispatch(town, "road")).toEqual({ car: 2, drive: 50, path: [2, 0] });
});

test("a refusal goes to the next best car, then to nobody", () => {
  expect(dispatch(town, "road", new Set([2]))?.car).toBe(1);
  expect(dispatch(town, "road", new Set([1, 2]))).toBeNull();
});

test.each([[1120, 430], [728, 430], [350, 360], [280, 360]])("a %ix%i town has seven cars and rules that disagree", (width, height) => {
  const built = buildTown(width, height);
  expect(new Set([...built.cars, built.rider]).size).toBe(8);
  expect(dispatch(built, "line")!.car).not.toBe(dispatch(built, "road")!.car);
});
