import type { MDXContent } from "mdx/types";
import type { Job, Project } from "./schema";

interface File<T> { default: MDXContent; frontmatter: T }

const read = <T extends { order: number }>(files: Record<string, File<T>>) =>
  Object.entries(files)
    .map(([path, file]) => ({ id: path.replace(/^.*\/|\.mdx?$/g, ""), Content: file.default, ...file.frontmatter }))
    .sort((a, b) => a.order - b.order);

export const jobs = read(import.meta.glob<File<Job>>("./jobs/*.md", { eager: true }));
export const projects = read(import.meta.glob<File<Project>>("./projects/*.mdx", { eager: true }));

/** The entries that carry a star, ready for the sky. */
export const marks = [
  ...jobs.map(({ id, company, star, note }) => ({ id, name: company, star, note })),
  ...projects.map(({ id, name, star, note }) => ({ id, name, star, note })),
].flatMap(({ star, ...mark }) => (star ? [{ ...mark, star }] : []));
