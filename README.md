# Frank Bosire

My website, live at https://frank-bosire.vercel.app: a bus ride through a 3D Nairobi that stops at my work. Built with Vite, React, TypeScript, Tailwind CSS and three.js.

## Change the site

- `src/content.ts` holds all the text, the projects and the contact details. To add a billboard, add an entry to `projects` and a stop with the same `id` to `stops`.
- `src/prs.json` holds the merged pull requests, one for each lit window. A GitHub Action runs `scripts/update-prs.mjs` every day and publishes any new ones.
- `src/journey.ts` turns scrolling into the drive, and `src/sky.ts` holds the colours for each time of day.
- `src/world/` builds the 3D city, road and bus in code, so there are no model files to download. `route.ts` decides what stands where. The billboards stay ordinary HTML, and `view.ts` lines the 3D world up with them.
- `src/scene/` holds a drawn version of the same scene, for devices that can't show the 3D one or are too slow for it.
- People who ask for less motion, and very short screens, get the same stops as a normal page (`StillPage` in `src/App.tsx`).

The build writes the first screen and all the text into the page (`scripts/prerender.mjs`), so it shows before the scripts load.

## Run it

    npm install
    npm run dev

## Publish it

Push to `main` and Vercel publishes the site. Other branches get their own preview link.
