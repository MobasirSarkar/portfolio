import { site } from "@/data/site";
import { Landing } from "./Landing";
import { Links } from "./Links";
import { Underline } from "./Marker";
import styles from "./Contact.module.css";

/** The end of every page. On the home page the ship flies here, on the others it has already landed. */
export const Contact = ({ flown = false }: { flown?: boolean }) => (
  <section id="contact">
    <div className="wrap section">
      <h2>Contact</h2>
      <p className="lead">{site.contact}</p>
      <p className="lead"><Links /></p>
      <a className={styles.mail} href={`mailto:${site.email}`}>{site.email}<Underline className={styles.underline} /></a>
    </div>
    <Landing flown={flown} />
  </section>
);
