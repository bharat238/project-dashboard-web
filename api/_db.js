import { Redis } from "@upstash/redis";

// Finds the Upstash variables whatever prefix Vercel used.
const names = Object.keys(process.env);
const find = (re) => process.env[names.find((n) => re.test(n) && !/READ_ONLY/.test(n))];
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || find(/(REST_API_URL|REDIS_REST_URL)$/);
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || find(/(REST_API_TOKEN|REDIS_REST_TOKEN)$/);

export const db = url && token ? new Redis({ url, token }) : null;
export const CODE = /^[a-z0-9]{8,24}$/;
