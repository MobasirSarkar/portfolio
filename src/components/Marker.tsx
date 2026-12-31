import { m } from "motion/react";
import { useEffect, useState, type RefObject } from "react";
import { calm } from "@/lib/motion";
import styles from "./Marker.module.css";

export const Underline = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 100 9" preserveAspectRatio="none" aria-hidden="true">
    <path className="pen" vectorEffect="non-scaling-stroke" d="M1 5.5Q24 2.6 48 4.4T99 3.2" />
  </svg>
);

/** The pencil line under the chosen item of a row. It slides when the choice changes. */
export function Marker({ row, active }: { row: RefObject<HTMLElement | null>; active?: string }) {
  const [place, setPlace] = useState<{ x: number; y: number; width: number }>();
  useEffect(() => {
    const measure = () => {
      if (!row.current) return;
      const item = active && row.current.querySelector<HTMLElement>(`[data-item="${active}"]`);
      setPlace(item && item.offsetWidth ? { x: item.offsetLeft, y: item.offsetTop + item.offsetHeight, width: item.offsetWidth } : undefined);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(row.current!);
    document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [row, active]);

  if (!place) return null;
  return (
    <m.span className={styles.marker} initial={false} animate={place} transition={calm}>
      <Underline />
    </m.span>
  );
}
