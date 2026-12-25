import { db, CODE } from "./_db.js";
import { merge } from "../src/merge.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!db) return res.status(503).json({ error: "Database is not connected" });
  const code = String(req.query.code || "");
  if (!CODE.test(code)) return res.status(400).json({ error: "Bad project code" });
  const key = `pm:${code}`;
  try {
    if (req.method === "GET") {
      const project = await db.get(key);
      return project ? res.status(200).json({ project }) : res.status(404).json({ error: "Project not found" });
    }
    if (req.method === "PUT") {
      const incoming = req.body && req.body.project;
      if (!incoming || !incoming.meta || JSON.stringify(incoming).length > 400000) return res.status(400).json({ error: "Bad project" });
      const stored = await db.get(key);
      const project = merge(stored, incoming);
      await db.set(key, project);
      return res.status(200).json({ project });
    }
    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: "Database error: " + String((e && e.message) || e).slice(0, 120) });
  }
}
