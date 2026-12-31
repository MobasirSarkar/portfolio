import { useSyncExternalStore } from "react";
import { still, token } from "./plate";

type Theme = "dark" | "light";
const changed = "lightchange", stored = "theme", visited = "visited";
const root = () => document.documentElement;
const current = () => root().dataset.theme as Theme;

/**
 * Runs in the head, before anything is painted. It sets the light, and marks a first visit to the
 * home page so the opening plays once. A reload shows the finished page straight away.
 */
export const beforePaint = `(() => {
  const root = document.documentElement;
  let theme, seen = true;
  try { theme = localStorage.getItem("${stored}"); seen = sessionStorage.getItem("${visited}"); sessionStorage.setItem("${visited}", "yes"); } catch {}
  root.dataset.theme = theme ?? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  if (!seen && location.pathname === "/" && !matchMedia("(prefers-reduced-motion: reduce)").matches) root.dataset.opening = "";
})()`;

export function onThemeChange(run: () => void) {
  document.addEventListener(changed, run);
  return () => document.removeEventListener(changed, run);
}

export const useTheme = () => useSyncExternalStore<Theme>(onThemeChange, current, () => "dark");

/** Changes the light. The new page grows as a circle from the middle of `source`. */
export async function changeTheme(source: Element) {
  const change = () => {
    const next = current() === "light" ? "dark" : "light";
    root().dataset.theme = next;
    try { localStorage.setItem(stored, next); } catch { /* private window: the choice lasts for this page */ }
    document.dispatchEvent(new Event(changed));
  };
  if (still() || !document.startViewTransition) return change();
  const box = source.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root().classList.add("developing");
  const transition = document.startViewTransition(change);
  transition.finished.finally(() => root().classList.remove("developing"));
  await transition.ready;
  root().animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: parseFloat(token("slow")) * 1000, easing: token("ease"), pseudoElement: "::view-transition-new(root)" },
  );
}
