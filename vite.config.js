import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local-only stand-in for api/state.js so ticking and syncing work in `npm run dev`
// without any database. On Vercel the real api/state.js (Upstash Redis) is used.
function devApi() {
  const store = {};
  const PEOPLE = ["Bharat", "Abhishek", "Akash"];
  return {
    name: "lodgelink-dev-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/api/state", (req, res) => {
        const send = (code, body) => {
          res.statusCode = code;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(body));
        };
        if (req.method === "GET") return send(200, { done: store });
        if (req.method === "POST") {
          let raw = "";
          req.on("data", (c) => (raw += c));
          req.on("end", () => {
            try {
              const { id, done, by } = JSON.parse(raw || "{}");
              if (typeof id !== "string" || !PEOPLE.includes(by)) return send(400, { error: "Invalid request" });
              if (done) store[id] = { by, at: Date.now() };
              else delete store[id];
              send(200, { ok: true });
            } catch {
              send(400, { error: "Invalid JSON" });
            }
          });
          return;
        }
        send(405, { error: "Method not allowed" });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi()],
  server: { host: true, port: 5173 },
});
