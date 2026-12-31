import type { Box } from "./route";

/** Boxes around each line of text, measured from `top`, so nothing drawn has to cross the letters. */
export function linesOf(elements: Iterable<Element>, top: number) {
  const boxes: Box[] = [], range = document.createRange();
  for (const element of elements) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent!.trim()) continue;
      range.selectNodeContents(node);
      const half = parseFloat(getComputedStyle(node.parentElement!).fontSize) * 0.46;
      for (const box of range.getClientRects()) {
        const y = (box.top + box.bottom) / 2 - top;
        boxes.push({ left: box.left - 3, top: y - half, right: box.right + 3, bottom: y + half, weight: 1 });
      }
    }
  }
  return boxes;
}

/** Every line of text on the sky. The menu may be stuck to the window, so its place at rest is worked out. */
export function skyWords(sky: Element) {
  const page = sky.getBoundingClientRect(), menu = document.querySelector("[data-menu]")!;
  const rest = page.height + parseFloat(getComputedStyle(menu).marginTop);
  return [
    ...linesOf([...sky.querySelectorAll("[data-text]"), ...document.querySelectorAll("[data-under-sky]")], page.top),
    ...linesOf([menu], menu.getBoundingClientRect().top - rest),
  ];
}
