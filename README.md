# Portfolio

The site at [www.mobasir-portfolio.in](https://www.mobasir-portfolio.in). React on TanStack Start, built and run with Bun. Every page is built ahead of time, so any static host can serve it.

```bash
bun install
bun run dev      # http://localhost:4321
bun run check    # types and tests
bun run build    # writes dist/client/
```

## Changing things

| To change | Edit |
|---|---|
| Colours, fonts, sizes, gaps, speeds | `src/styles/tokens.css` |
| Name, intro, links, menu, skills, and all other words | `src/data/site.ts` |
| A job, its drawings and the numbers in them | one file in `src/content/jobs/`. Words between `**` stand out |
| A project and its page | one file in `src/content/projects/` |
| Which star a name sits on | `src/data/sky.ts` |
| Where the Moon and stars are on the page | the top of `src/components/Sky.module.css` |
| Who flies past, how often and how fast | `src/scenes/visitors.ts` |
| What the ship, Moon and the others look like | `src/scenes/cast.ts` and `src/scenes/moon.ts` |
| Loading, not found and error pages | `src/components/Status.tsx`, one design for all three |
| Resume | `public/Mobasir_Sarkar_resume.pdf` (a copy without the phone number) |

The build checks every job and project file, so a missing field stops it with the file's name.

## What moves what

| Library | Used for |
|---|---|
| three.js | The stars, loaded after the page shows |
| GSAP | The visitors on the sky, one at a time, the ship in a release, and the route and car in dispatch |
| Motion | The pencil line under a choice, and changing sentences |
| anime.js | Writing the tally marks |

Everything hand-drawn is drawn in code with `src/lib/pen.ts`. The drawings in the sections make themselves as the page scrolls to them, with `src/lib/sketch.ts`. The ship that flies down the home page follows `src/lib/journey.ts`, which keeps it in the margins and in the gaps between sections. It moves only when the page does, at a capped speed. On the light page the pen draws in pencil, with grain and shading. `src/lib/route.ts` makes up a new path for each visitor and keeps it off the words. With reduced motion on, nothing moves.

## Data

Star positions come from the Yale Bright Star Catalogue.
