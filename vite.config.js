import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { merge } from "./src/merge.js";

// Local-only stand-in for api/project.js so teamwork and syncing work in `npm run dev`.
// On Vercel the real api/project.js (Upstash Redis) is used.
function devApi() {
  const store = {};
  return {
    name: "dev-api", apply: "serve",
    configureServer(server) {
      server.middlewares.use("/api/project", (req, res) => {
        const send = (c, b) => { res.statusCode = c; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(b)); };
        const code = new URL(req.url, "http://x").searchParams.get("code");
        if (!code) return send(400, { error: "Bad project code" });
        if (req.method === "GET") return store[code] ? send(200, { project: store[code] }) : send(404, { error: "Project not found" });
        let raw = ""; req.on("data", (c) => (raw += c));
        req.on("end", () => {
          try { store[code] = merge(store[code], JSON.parse(raw).project); send(200, { project: store[code] }); }
          catch { send(400, { error: "Bad project" }); }
        });
      });
      server.middlewares.use("/api/guide", (req, res) => {
        res.statusCode = 503; res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "The AI guide runs on Vercel. Deploy, then add ANTHROPIC_API_KEY." }));
      });
    },
  };
}
export default defineConfig({ plugins: [react(), devApi()], server: { host: true, port: 5173 } });
