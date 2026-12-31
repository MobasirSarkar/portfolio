import { useRef, type ReactNode } from "react";
import { Marker } from "./Marker";
import styles from "./Choice.module.css";

interface Props<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onPick: (value: T) => void;
  children?: ReactNode;
}

/** A row of buttons where one is chosen, with the drawing's other actions at the end. */
export function Choice<T extends string>({ label, options, value, onPick, children }: Props<T>) {
  const row = useRef<HTMLDivElement>(null);
  return (
    <div className={styles.row} role="group" aria-label={label} ref={row}>
      {options.map((option) => (
        <button key={option.value} className={styles.option} data-item={option.value} aria-pressed={option.value === value} onClick={() => onPick(option.value)}>
          {option.label}
        </button>
      ))}
      <Marker row={row} active={value} />
      <span className={styles.actions}>{children}</span>
    </div>
  );
}

export const Action = ({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <button className={styles.action} onClick={onClick} disabled={disabled}>{children}</button>
);
