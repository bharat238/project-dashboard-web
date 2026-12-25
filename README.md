# Student Project Manager

Guided project management for final year students. See `docs/ARCHITECTURE.md` for the full design and the AI guide system prompt.

## Run on your computer
```bash
npm install
npm run dev
```
Open http://localhost:5173 . Teamwork sync works locally in memory (resets when you stop the server). The AI guide needs the deployed version.

## Deploy
1. Push this folder to a new GitHub repository (package.json must be at the repo root).
2. Vercel: Add New, Project, import the repo.
3. Project, Storage, Marketplace, Upstash Redis: create it and connect it to the project (free plan is enough).
4. Project, Settings, Environment Variables: add `ANTHROPIC_API_KEY` (your key from console.anthropic.com). Optional: `GUIDE_MODEL` to change the model (default `claude-sonnet-5-5`).
5. Redeploy. Open the site, create a project, and share the link from Settings with your team.

## Check it works
- Open `/api/project?code=abcdefgh12` on your site. `{"error":"Project not found"}` means the database works. "Database is not connected" means step 3 is missing.
- The top right of the app says "Live, shared with team" when syncing works.
- Guide: ask "What should I do next?". If it says the guide is not switched on, step 4 is missing.

## Cost
Redis free plan covers a small team. Each guide question costs a small amount on your Anthropic account. The server limits each project to 60 questions a day.
