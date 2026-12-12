# LodgeLink Team Dashboard

React + Vite. Shared ticks are stored in Upstash Redis through `api/state.js`.

## Deploy on Vercel
1. Push this folder to a GitHub repo.
2. Vercel: Add New > Project > import the repo (Vite is detected).
3. In the project, open Storage > Marketplace > Upstash Redis > create and connect it to the project (adds the REST URL and token variables).
4. Redeploy. Every member opens the same link and picks their name top right.

## Run locally
`npm install`, then `npx vercel dev` (needs the env vars; `vercel env pull`). Plain `npm run dev` works too, but ticks are saved only in your browser.

## Update tasks
Edit the vault, then run `python3 scripts/build_data.py` (change the vault path inside) to rebuild `src/data.json` (tasks, prompts, learn topics).
