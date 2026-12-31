# TanStack Start on Bun

- Run everything with Bun.
- Content lives in `src/content` and `src/data`. Sizes, colours and timings live in `src/styles/tokens.css`: use a variable, not a number.
- Place things with CSS, not with scripts, so the first frame is already right.
- Everything hand-drawn uses `src/lib/pen.ts`. A drawing in a section uses `useSketch`, which makes it as the page scrolls to it and then leaves it alone. three.js scenes use `src/scenes/stage.ts`.
- One visitor on the sky at a time, never over the words. The ship on the way down the page stays off the words too: `tests/journey.test.ts` checks it.
- One library moves one element. The README says which does what.
- Keep facts to what the resume and the project repositories say. Never put the phone number on the site.
