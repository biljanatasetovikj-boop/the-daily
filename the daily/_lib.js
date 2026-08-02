import { FEEDS, TOPIC_KEYWORDS } from "./_feeds.js";
import { FALLBACK } from "./_fallback.js";

const EDITION_SIZE = 5;

// ---- tiny dependency-free RSS/Atom parser ----
// Handles both <item> (RSS) and <entry> (Atom). Good enough for well-formed feeds.
function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  if (!m) return "";
  return decode(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).trim();
}
function attrLink(block) {
  // Atom: <link href="..."/>
  const m = block.match(/<link[^>]*href=["']([^"']+)["']/i);
  return m ? m[1] : "";
}
function decode(s) {
  return s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"')
          .replace(/&#39;/g,"'").replace(/&#8217;/g,"\u2019").replace(/&#8216;/g,"\u2018")
          .replace(/&#8220;/g,"\u201c").replace(/&#8221;/g,"\u201d").replace(/&amp;/g,"&")
          .replace(/<[^>]+>/g,"").replace(/\s+/g," ");
}
function parseFeed(xml, feed) {
  const items = [];
  const blocks = xml.match(/<(item|entry)[\s\S]*?<\/(item|entry)>/gi) || [];
  for (const b of blocks) {
    const title = tag(b, "title");
    if (!title) continue;
    let link = tag(b, "link") || attrLink(b);
    const desc = tag(b, "description") || tag(b, "summary") || tag(b, "content");
    const date = tag(b, "pubDate") || tag(b, "updated") || tag(b, "published");
    items.push({
      topic: feed.topic, source: feed.source, kind: "Article",
      title: title.slice(0, 120),
      by: feed.source,
      blurb: (desc || "").slice(0, 240),
      url: link, published: date ? new Date(date).getTime() || 0 : 0,
    });
  }
  return items;
}

function onTopic(item) {
  const hay = (item.title + " " + item.blurb).toLowerCase();
  const kws = TOPIC_KEYWORDS[item.topic] || [];
  // broad publications must match a keyword; niche feeds pass automatically
  return kws.length === 0 || kws.some(k => hay.includes(k));
}

async function fetchFeed(feed) {
  try {
    const res = await fetch(feed.url, {
      headers: { "User-Agent": "StacksReader/1.0 (+daily edition)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return parseFeed(xml, feed).filter(onTopic);
  } catch { return []; }
}

// Pull the current candidate pool: try live feeds, fall back to curated pool.
export async function buildPool() {
  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  let pool = results.flatMap(r => r.status === "fulfilled" ? r.value : []);
  // de-dupe by url
  const seen = new Set();
  pool = pool.filter(i => i.url && !seen.has(i.url) && seen.add(i.url));
  // require enough per topic; otherwise blend in fallback so editions stay balanced
  const byTopic = t => pool.filter(i => i.topic === t);
  ["culture","remote","hcn"].forEach(t => {
    if (byTopic(t).length < 2) {
      pool = pool.concat(FALLBACK.filter(f => f.topic === t));
    }
  });
  if (pool.length < EDITION_SIZE) pool = FALLBACK.slice();
  return pool;
}

// ---- deterministic daily selection ----
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export function dayKey(d = new Date()) {
  return d.toISOString().slice(0,10); // YYYY-MM-DD (UTC)
}
function daySeed(key) {
  return key.split("-").reduce((a,p)=>a*100+(+p),0) % 2147483647;
}

export function pickEdition(pool, key = dayKey()) {
  const rnd = mulberry32(daySeed(key));
  const idx = pool.map((_,i)=>i);
  for (let i=idx.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]];}
  const picked=[]; const seen={culture:0,remote:0,hcn:0};
  for (const i of idx){const t=pool[i].topic;if(picked.length<EDITION_SIZE && (seen[t]||0)<2){picked.push(pool[i]);seen[t]++;}if(picked.length===EDITION_SIZE)break;}
  if (picked.length<EDITION_SIZE){for(const i of idx){if(!picked.includes(pool[i]))picked.push(pool[i]);if(picked.length===EDITION_SIZE)break;}}
  return { date: key, items: picked };
}
