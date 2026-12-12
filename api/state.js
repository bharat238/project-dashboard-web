import { Redis } from "@upstash/redis";

// Vercel may add a custom prefix to the names (for example STORAGE_KV_REST_API_URL),
// so find the variables by their ending instead of one fixed name.
const names = Object.keys(process.env);
const find = (re) => process.env[names.find((n) => re.test(n) && !/READ_ONLY/.test(n))];
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || find(/(REST_API_URL|REDIS_REST_URL)$/);
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || find(/(REST_API_TOKEN|REDIS_REST_TOKEN)$/);
const KEY = "lodgelink:done";
const PEOPLE = ["Bharat", "Abhishek", "Akash"];

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!url || !token) {
    // names only, never values
    const seen = names.filter((n) => /KV|REDIS|UPSTASH|STORAGE/i.test(n));
    return res.status(503).json({ error: "Database is not connected", seen });
  }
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
    return res.status(500).json({ error: "Database error: " + String(e && e.message || e).slice(0, 120) });
  }
}
