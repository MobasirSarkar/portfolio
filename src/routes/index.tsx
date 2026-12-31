import { createFileRoute, Link } from "@tanstack/react-router";
import { Contact } from "@/components/Contact";
import { Dispatch } from "@/components/Dispatch";
import { Fleet } from "@/components/Fleet";
import { Journey } from "@/components/Journey";
import { Menu } from "@/components/Menu";
import { Night } from "@/components/Night";
import { Release } from "@/components/Release";
import { Rows } from "@/components/Rows";
import { Sky } from "@/components/Sky";
import { Tally } from "@/components/Tally";
import { jobs, projects } from "@/content";
import type { Job, Project } from "@/content/schema";
import { skills, words } from "@/data/site";
import { head } from "@/lib/head";
import styles from "./home.module.css";

export const Route = createFileRoute("/")({ head: () => head("/"), component: Home });

type DrawingData = NonNullable<Job["drawings"]>[number];

function Picture({ data }: { data: DrawingData }) {
  switch (data.kind) {
    case "release": return <Release data={data} />;
    case "tally": return <Tally data={data} />;
    case "dispatch": return <Dispatch />;
    case "fleet": return <Fleet data={data} />;
  }
}

const Drawing = ({ data }: { data: DrawingData }) => <figure className={styles.drawing}><figcaption>{data.title}</figcaption><Picture data={data} /></figure>;

const ProjectLink = ({ id, children }: { id: string; children: string }) => <Link to="/projects/$id" params={{ id }}>{children}</Link>;

const reasons = ({ why, needs }: Project) => [
  ...(why ? [{ title: words.project.why, points: [why] }] : []),
  ...(needs ? [{ title: words.project.needs, points: needs }] : []),
];

function Home() {
  const [main, ...others] = projects;
  return (
    <>
      <Sky />
      <Menu home />
      <main className={styles.page}>
        <div id="experience">
          <section className={`wrap ${styles.first}`}>
            <h2 data-under-sky>Experience</h2>
            <ul className={styles.jobs} data-under-sky>
              {jobs.map(({ id, company, role, period, result }) => (
                <li key={id}><a href={`#${id}`}>{company}</a><span>{result}</span><span className="muted">{role}</span><span className="muted">{period}</span></li>
              ))}
            </ul>
          </section>
          {jobs.map(({ id, Content, company, site, role, period, place, drawings: [first, ...rest] = [], work, stack }) => (
            <section key={id} className="wrap entry" id={id}>
              <h3>{company}</h3>
              <p className="note">{role}, {period}, {place}, <a href={site}>{new URL(site).host}</a></p>
              <div className="lead"><Content /></div>
              {first && <Drawing data={first} />}
              <Rows rows={work} />
              <p className="stack">{stack.join(", ")}</p>
              {rest.map((data) => <Drawing key={data.kind} data={data} />)}
            </section>
          ))}
        </div>

        <div className="section" id="projects">
          <div className="wrap"><h2>Projects</h2></div>
          <section className={`wrap ${styles.main}`} id={main.id}>
            <div className="row"><h3><ProjectLink id={main.id}>{main.name}</ProjectLink></h3><ProjectLink id={main.id}>{words.project.more}</ProjectLink></div>
            <p className="lead">{main.summary}</p>
            {main.drawing && <Night data={main.drawing} />}
            <p className="lead">{main.result}</p>
            <Rows rows={reasons(main)} />
            <p className="stack">{main.stack.join(", ")}</p>
          </section>
          <div className={`wrap ${styles.others}`}>
            {others.map(({ id, name, summary, result, stack }) => (
              <section key={id} id={id}>
                <h3><ProjectLink id={id}>{name}</ProjectLink></h3>
                <p className="lead">{summary} {result}</p>
                <p className="stack">{stack.join(", ")}</p>
              </section>
            ))}
          </div>
        </div>

        <section className="wrap section" id="skills">
          <h2>Skills</h2>
          <Rows rows={skills} />
        </section>
        <Contact flown />
        <Journey />
      </main>
    </>
  );
}
