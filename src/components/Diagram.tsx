import type { Point } from "@/lib/plate";
import styles from "./Diagram.module.css";

/** Boxes are 188 by 72 on a 1040 wide sheet. Lines are lists of corners, so they always run square. */
interface Props {
  title: string;
  description: string;
  height: number;
  nodes: { x: number; y: number; name: string; text: string; focal?: boolean }[];
  lines: { points: Point[]; label?: string; at?: Point; focal?: boolean }[];
}
const box = { width: 188, height: 72 }, sheet = 1040, corner = 8, margin = 2, top = 24;

const path = (points: Point[]) =>
  points.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const next = points[i + 1];
    if (!next) return `${d}L${x} ${y}`;
    const [px, py] = points[i - 1];
    return `${d}L${x - Math.sign(x - px) * corner} ${y - Math.sign(y - py) * corner}Q${x} ${y} ${x + Math.sign(next[0] - x) * corner} ${y + Math.sign(next[1] - y) * corner}`;
  }, "");

export function Diagram({ title, description, height, nodes, lines }: Props) {
  const slug = title.toLowerCase().replace(/[^a-z]+/g, "-"), tone = (focal?: boolean) => (focal ? styles.focal : "");
  return (
    <div className={styles.sheet} tabIndex={0} role="group" aria-label={title}>
      <svg viewBox={`${-margin} ${top} ${sheet + 2 * margin} ${height - top}`} role="img" aria-labelledby={`${slug}-title ${slug}-desc`}>
        <title id={`${slug}-title`}>{title}</title>
        <desc id={`${slug}-desc`}>{description}</desc>
        <defs>
          {[false, true].map((focal) => (
            <marker key={String(focal)} id={`${slug}-${focal}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
              <path className={`${styles.line} ${tone(focal)}`} d="M1 1L9 5L1 9" />
            </marker>
          ))}
        </defs>
        {lines.map(({ points, focal = false }) => (
          <path key={String(points)} className={`${styles.line} ${tone(focal)}`} d={path(points)} markerEnd={`url(#${slug}-${focal})`} />
        ))}
        {lines.map(({ label, at, focal }) => label && at && (
          <text key={String(at)} className={`${styles.label} ${tone(focal)}`} x={at[0]} y={at[1] + 6}>{label}</text>
        ))}
        {nodes.map(({ x, y, name, text, focal }) => (
          <g key={name} className={tone(focal)} transform={`translate(${x} ${y})`}>
            <rect {...box} />
            <text className={styles.title} x={box.width / 2} y="32">{name}</text>
            <text className={styles.note} x={box.width / 2} y="55">{text}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
