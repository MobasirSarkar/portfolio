import styles from "./Rows.module.css";

/** Words between ** and ** stand out, so the numbers can be read without the sentence. */
const strong = (text: string) => text.split("**").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

/** A list with its titles in one column and the details beside them. */
export const Rows = ({ rows }: { rows: readonly { title: string; points: readonly string[] }[] }) => (
  <dl className={styles.rows}>
    {rows.map(({ title, points }) => (
      <div key={title}><dt>{title}</dt>{points.map((point) => <dd key={point}>{strong(point)}</dd>)}</div>
    ))}
  </dl>
);
