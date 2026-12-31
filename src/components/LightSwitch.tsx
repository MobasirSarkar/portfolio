import { words } from "@/data/site";
import { changeTheme, useTheme } from "@/lib/theme";
import styles from "./LightSwitch.module.css";

const middle = 20, count = 9;
const rays = Array.from({ length: count }, (_, i) => {
  const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
  const at = (radius: number) => `${(middle + Math.cos(angle) * radius).toFixed(1)} ${(middle + Math.sin(angle) * radius).toFixed(1)}`;
  return `M${at(13)}L${at(i % 2 ? 17 : 18.5)}`;
}).join("");

/** A drawn moon on the dark page and a drawn sun on the light one. CSS picks which, so it is right before any script runs. */
export function LightSwitch() {
  const theme = useTheme();
  return (
    <button className={styles.light} aria-label={words.light[theme]} onClick={(event) => changeTheme(event.currentTarget)}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path className={styles.moon} d="M17.8 5.8C9.8 7.6 5.3 14.1 6.2 21.6C7.4 29.9 14.4 35 22.1 34C28.2 33.2 32.9 28.8 34.1 23C30 25.9 24.5 25.8 20.6 22.2C16.2 18.2 15 11.6 18.6 5.4" />
        <path className={styles.sun} d={`M20.6 11.6C15.6 11.2 11.8 14.9 11.7 19.8C11.5 24.8 15.3 28.5 20.2 28.4C25.2 28.3 28.7 24.6 28.4 19.7C28.2 15 24.8 11.7 19.7 11.9${rays}`} />
      </svg>
    </button>
  );
}
