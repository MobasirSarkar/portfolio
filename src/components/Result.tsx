import { AnimatePresence, m } from "motion/react";
import type { ReactNode } from "react";
import styles from "./Result.module.css";

/** The sentence under a drawing. It fades over when `name` changes. `quiet` keeps it from being read aloud while it changes by itself. */
export const Result = ({ name, quiet = false, children }: { name: string; quiet?: boolean; children: ReactNode }) => (
  <p className={styles.result} aria-live={quiet ? "off" : "polite"}>
    <AnimatePresence initial={false} mode="popLayout">
      <m.span key={name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>{children}</m.span>
    </AnimatePresence>
  </p>
);
