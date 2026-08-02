import { buildPool, pickEdition, dayKey } from "./_lib.js";

// Simple in-memory archive. On Vercel this persists per warm instance; for a
// durable archive across cold starts, swap ARCHIVE for Vercel KV / Upstash Redis
// (one get/set call — see README). For a founding prototype this is plenty.
const ARCHIVE = globalThis.__STACKS_ARCHIVE__ ||= new Map();

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");

  const url = new URL(req.url, `http://${req.headers.host}`);
  const wantDate = url.searchParams.get("date"); // YYYY-MM-DD or null
  const list = url.searchParams.get("list");      // "1" -> return archive index

  if (list) {
    const dates = [...ARCHIVE.keys()].sort().reverse();
    return res.status(200).json({ editions: dates });
  }

  const key = wantDate || dayKey();

  // serve from archive if we already froze this day
  if (ARCHIVE.has(key)) {
    return res.status(200).json(ARCHIVE.get(key));
  }

  // build fresh, freeze it into the archive
  const pool = await buildPool();
  const edition = pickEdition(pool, key);
  ARCHIVE.set(key, edition);
  // keep archive bounded (last 30 editions)
  if (ARCHIVE.size > 30) {
    const oldest = [...ARCHIVE.keys()].sort()[0];
    ARCHIVE.delete(oldest);
  }
  return res.status(200).json(edition);
}
