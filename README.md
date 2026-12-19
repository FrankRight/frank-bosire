# Frank Bosire

My website, live at https://frank-bosire.vercel.app: a bus ride through Nairobi that stops at my work. Built with Vite, React, TypeScript and Tailwind CSS.

## Change the site

- `src/content.ts` holds all the text, the projects and the contact details. To add a billboard, add an entry to `projects` and a stop with the same `id` to `stops`.
- `src/prs.json` holds the merged pull requests, one for each lit window. A GitHub Action runs `scripts/update-prs.mjs` every day and publishes any new ones.
- `src/journey.ts` turns scrolling into the drive, and `src/sky.ts` holds the colours for each time of day.
- People who ask for less motion, and very short screens, get the same stops as a normal page (`StillPage` in `src/App.tsx`).

The build writes the first screen and all the text into the page (`scripts/prerender.mjs`), so it shows before the scripts load.

## Run it

    npm install
    npm run dev

## Publish it

Push to `main` and Vercel publishes the site. Other branches get their own preview link.
