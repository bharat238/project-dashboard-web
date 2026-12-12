import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = "lodgelink:done";
const PEOPLE = ["Bharat", "Abhishek", "Akash"];

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!url || !token) return res.status(503).json({ error: "Database is not connected" });
  const redis = new Redis({ url, token });
  try {
    if (req.method === "GET") {
      const done = (await redis.hgetall(KEY)) || {};
      return res.status(200).json({ done });
    }
    if (req.method === "POST") {
      const { id, done, by } = req.body || {};
      if (typeof id !== "string" || !/^[a-z0-9-]{2,24}$/i.test(id) || !PEOPLE.includes(by)) {
        return res.status(400).json({ error: "Invalid request" });
      }
      if (done) await redis.hset(KEY, { [id]: { by, at: Date.now() } });
      else await redis.hdel(KEY, id);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: "Database error" });
  }
}
