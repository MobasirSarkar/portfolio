import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { menu, site, type SectionId } from "@/data/site";
import { LightSwitch } from "./LightSwitch";
import { Marker, Underline } from "./Marker";
import styles from "./Menu.module.css";

/** The section being read: the last one whose top has come up the page. */
function useSection(watch: boolean) {
  const [current, setCurrent] = useState<SectionId>();
  useEffect(() => {
    if (!watch) return;
    const update = () => {
      let here = menu.findLast(({ id }) => document.getElementById(id)!.getBoundingClientRect().top < innerHeight * 0.35)?.id;
      // The last sections can be too short to reach the top, so the end of the page belongs to the one asked for.
      const end = innerHeight + scrollY > document.documentElement.scrollHeight - 40;
      if (end) here = location.hash === "#skills" ? "skills" : "contact";
      setCurrent(here);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, [watch]);
  return current;
}

function useStuck(bar: React.RefObject<HTMLElement | null>, watch: boolean) {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!watch) return;
    const update = () => setStuck(bar.current!.getBoundingClientRect().top <= 0);
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, [bar, watch]);
  return stuck;
}

interface Props {
  /** On the home page the menu sits on the sky and follows the section being read. */
  home?: boolean;
  current?: SectionId;
}

export function Menu({ home = false, current }: Props) {
  const bar = useRef<HTMLElement>(null), row = useRef<HTMLDivElement>(null);
  const section = useSection(home), stuck = useStuck(bar, home), active = home ? section : current;
  return (
    <nav className={`${styles.menu} ${home ? styles.home : styles.page} ${stuck ? styles.stuck : ""}`} aria-label="Main" data-menu ref={bar}>
      <div className={`wrap ${styles.row}`} ref={row}>
        {!home && <Link className={styles.name} to="/">{site.name}</Link>}
        {menu.map(({ label, id }) => (
          <Link key={id} className={styles.section} to="/" hash={id} hashScrollIntoView={{ behavior: home ? "smooth" : "instant" }}
            activeOptions={{ includeHash: true }} data-item={id} data-current={active === id || undefined}>
            {label}<Underline className={styles.underline} />
          </Link>
        ))}
        <Marker row={row} active={active} />
        <span className={styles.end}>
          <a className={styles.extra} href={site.resume}>Resume<Underline className={styles.underline} /></a>
          <a className={styles.extra} href={site.github}>GitHub<Underline className={styles.underline} /></a>
          <LightSwitch />
        </span>
      </div>
    </nav>
  );
}
