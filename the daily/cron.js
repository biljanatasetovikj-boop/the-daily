import { buildPool, pickEdition, dayKey } from "./_lib.js";

// Triggered daily by Vercel Cron (see vercel.json). Freezes today's edition
// from the freshest feed pull, so every visitor that day sees the same set
// and yesterday's stays untouched in the archive.
const ARCHIVE = globalThis.__STACKS_ARCHIVE__ ||= new Map();

export default async function handler(req, res) {
  const key = dayKey();
  const pool = await buildPool();
  const edition = pickEdition(pool, key);
  ARCHIVE.set(key, edition);
  return res.status(200).json({ frozen: key, count: edition.items.length });
}
