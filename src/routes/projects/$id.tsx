import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Contact } from "@/components/Contact";
import { Diagram } from "@/components/Diagram";
import { Menu } from "@/components/Menu";
import { Night } from "@/components/Night";
import { Rows } from "@/components/Rows";
import { projects } from "@/content";
import { site, words } from "@/data/site";
import { head } from "@/lib/head";
import styles from "./project.module.css";

const find = (id: string) => projects.find((project) => project.id === id);

export const Route = createFileRoute("/projects/$id")({
  loader: ({ params }) => { if (!find(params.id)) throw notFound(); },
  head: ({ params }) => {
    const project = find(params.id);
    return project ? head(`/projects/${project.id}`, `${project.name}, by ${site.name}`, project.summary) : {};
  },
  component: Project,
});

function Project() {
  const { id } = Route.useParams(), index = projects.findIndex((project) => project.id === id);
  const { Content, name, summary, result, repo, stack, video, drawing, why } = projects[index], next = projects[(index + 1) % projects.length];
  return (
    <>
      <Menu current="projects" />
      <main>
        <article className={`wrap ${styles.project}`} key={id}>
          <h1>{name}</h1>
          <p className="lead">{summary}</p>
          <p className="lead">{result}</p>
          <p className={styles.links}><a href={repo}>{words.project.source}</a>{video && <a href="#demo">{words.project.watch}</a>}</p>
          <p className="stack">{stack.join(", ")}</p>
          {why && <Rows rows={[{ title: words.project.why, points: [why] }]} />}
          {drawing && <Night data={drawing} />}
          <div className={styles.text}><Content components={{ Diagram }} /></div>
          {video && (
            <section id="demo">
              <h2>{words.project.demo}</h2>
              <video controls preload="none" playsInline poster={video.poster} width={video.width} height={video.height} aria-label={video.alt}>
                <source src={video.src} type="video/mp4" />
              </video>
              <p className="stack">{words.project.size(video.size)}</p>
            </section>
          )}
          <p className={styles.next}>{words.project.next} <Link to="/projects/$id" params={{ id: next.id }}>{next.name}</Link></p>
        </article>
        <Contact />
      </main>
    </>
  );
}
