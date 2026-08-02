// The curated wells. Each feed is tagged with one of your three topics.
// To tune the app, edit THIS list — add/remove feeds, retag, done.
// Feeds chosen for signal over volume: publications and handbooks that
// actually publish on intercultural work, remote/async work, and global mobility.

export const FEEDS = [
  // ---- intercultural competence at work ----
  { topic: "culture", source: "HBR — Managing People", url: "https://feeds.hbr.org/harvardbusiness/managing-people" },
  { topic: "culture", source: "Deel Blog",            url: "https://www.deel.com/blog/rss.xml" },
  { topic: "culture", source: "Knowledge at Wharton", url: "https://knowledge.wharton.upenn.edu/feed/" },

  // ---- remote & async work ----
  { topic: "remote",  source: "GitLab Blog",          url: "https://about.gitlab.com/atom.xml" },
  { topic: "remote",  source: "Doist — Ambition & Balance", url: "https://blog.doist.com/feed/" },
  { topic: "remote",  source: "Remote.com Blog",      url: "https://remote.com/blog/rss.xml" },

  // ---- non-relocating professionals / global mobility ----
  { topic: "hcn",     source: "SHRM — All Things Work", url: "https://www.shrm.org/rss/pages/rss.aspx" },
  { topic: "hcn",     source: "Harvard Business Review", url: "https://feeds.hbr.org/harvardbusiness" },
];

export const TOPIC_META = {
  culture: { label: "Across cultures", color: "#e08a5b" },
  remote:  { label: "Remote work",     color: "#6fb3a8" },
  hcn:     { label: "Non-relocating",  color: "#8f8ad6" },
};

// Keywords used to keep only on-topic items from broad feeds (HBR etc.),
// and to route mixed feeds to the right topic.
export const TOPIC_KEYWORDS = {
  culture: ["cultur", "cross-cultural", "intercultural", "global team", "diversity", "inclusion", "communication style", "culture map"],
  remote:  ["remote", "async", "asynchronous", "distributed team", "work from home", "hybrid", "digital nomad", "time zone"],
  hcn:     ["expat", "host country", "global mobility", "international assignment", "relocation", "multinational", "local talent", "global workforce"],
};
