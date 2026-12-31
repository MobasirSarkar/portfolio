/** The largest square for a group of five marks that still fits every group in the space. */
export function tallyGrid(width: number, height: number, marks: number) {
  const groups = Math.ceil(marks / 5);
  let cell = 40;
  while (cell > 4 && Math.floor(width / cell) * Math.floor(height / cell) < groups) cell -= 0.25;
  return cell;
}
