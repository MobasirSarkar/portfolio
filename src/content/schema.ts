import { basename, dirname } from "node:path";
import type { Root } from "mdast";
import type { VFile } from "vfile";
import { parse } from "yaml";
import { z } from "zod";
import { starNames } from "../data/sky.ts";

/** `star` puts an entry on the sky at the top of the home page, with `note` under its name. */
const shared = {
  order: z.number(),
  star: z.enum(starNames).optional(),
  note: z.string().optional(),
  stack: z.array(z.string()),
};
const clock = z.string().regex(/^\d\d:\d\d$/);
const count = z.strictObject({ label: z.string(), writes: z.number(), speed: z.string() });

const title = z.string();
const ending = z.strictObject({ title, text: z.string() });

const release = z.object({
  kind: z.literal("release"),
  title,
  // `scenes/release.ts` draws one planet for each, and catches a bad release at the fifth.
  stops: z.array(z.strictObject({ name: z.string(), text: z.string() })).length(6),
  works: ending,
  breaks: ending,
});
const tally = z.object({ kind: z.literal("tally"), title, audience: z.string(), source: z.string(), before: count, after: count });
const dispatch = z.object({ kind: z.literal("dispatch"), title });
const fleet = z.object({ kind: z.literal("fleet"), title, perSecond: z.number() });
const night = z.object({
  kind: z.literal("night"),
  from: clock,
  to: clock,
  // `scenes/night.ts` draws each of them.
  steps: z.array(z.strictObject({ at: clock, text: z.string() })).length(7),
});

const job = z.strictObject({
  ...shared,
  company: z.string(),
  /** The company's own website. */
  site: z.url(),
  role: z.string(),
  period: z.string(),
  place: z.string(),
  result: z.string(),
  /** The first stands above the work, the others below it. */
  drawings: z.array(z.discriminatedUnion("kind", [release, tally, dispatch, fleet])).default([]),
  /** Words between ** and ** stand out. */
  work: z.array(z.object({ title, points: z.array(z.string()) })),
});

const project = z.strictObject({
  ...shared,
  name: z.string(),
  summary: z.string(),
  result: z.string(),
  repo: z.url(),
  /** Why it was built, and what it had to do. */
  why: z.string().optional(),
  needs: z.array(z.string()).optional(),
  drawing: night.optional(),
  video: z
    .object({ src: z.url(), poster: z.string(), width: z.number(), height: z.number(), alt: z.string(), size: z.string() })
    .optional(),
});

export type Job = z.infer<typeof job>;
export type Project = z.infer<typeof project>;
export type ReleaseData = z.infer<typeof release>;
export type TallyData = z.infer<typeof tally>;
export type FleetData = z.infer<typeof fleet>;
export type NightData = z.infer<typeof night>;

const schemas: Record<string, z.ZodType> = { jobs: job, projects: project };

/** Checks the top of every content file while it is built, so zod itself never reaches the browser. */
export function checkContent() {
  return (tree: Root, file: VFile) => {
    const top = tree.children.find((node) => node.type === "yaml");
    const result = schemas[basename(dirname(file.path))].safeParse(parse(top?.value ?? ""));
    if (!result.success) file.fail(z.prettifyError(result.error));
  };
}
