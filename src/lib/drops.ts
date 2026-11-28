import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface Pick {
  rank: number;
  title: string;
  creator: { handle: string; name?: string };
  why: string;
  stats: { likes?: number; views?: number; reposts?: number; views_delta_24h?: number };
  post_id: string;
  post_url: string;
  post_date?: string;
  image?: string | null;
  artifact_url?: string;
  artifact_label?: string;
  repo_url?: string;
  prompt?: string;
  prompt_url?: string;
  model?: string;
  category?: string;
  from_hamza?: 'liked' | 'bookmarked' | null;
  note?: string;
}

export interface Drop {
  date: string;
  title?: string;
  intro?: string;
  picks: Pick[];
}

export interface CollectionItem {
  id: string;
  title: string;
  handle: string;
  creatorName?: string;
  why: string;
  views: number;
  likes: number;
  reposts: number;
  viewsDelta?: number;
  postUrl: string;
  postDate: string;
  addedDate: string;
  image?: string;
  artifactUrl?: string;
  artifactLabel?: string;
  repoUrl?: string;
  prompt?: string;
  promptUrl?: string;
  model: string;
  category: string;
  fromHamza?: 'liked' | 'bookmarked' | null;
  note?: string;
  hotScore: number;
  trending: boolean;
}

export interface CollectionData {
  items: CollectionItem[];
  categories: { name: string; count: number }[];
  lastUpdated: string;
  totalDays: number;
}

const DATA_DIR = join(process.cwd(), 'data');
const DAY_FILE = /^\d{4}-\d{2}-\d{2}\.json$/;

function load(file: string): Drop {
  let drop: Drop;
  try {
    drop = JSON.parse(readFileSync(join(DATA_DIR, file), 'utf-8')) as Drop;
  } catch (e) {
    throw new Error(`${file}: ${(e as Error).message}`);
  }
  if (!drop || typeof drop !== 'object') throw new Error(`${file}: must be a JSON object`);
  if (drop.date !== file.replace('.json', '')) {
    throw new Error(`${file}: "date" must match the filename`);
  }
  if (!Array.isArray(drop.picks)) throw new Error(`${file}: "picks" must be a list`);
  drop.picks = drop.picks
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p && typeof p.title === 'string' && p.title.trim())
    .sort((a, b) => rankOf(a.p) - rankOf(b.p) || a.i - b.i)
    .map(({ p }, i) => ({ ...p, rank: i + 1 }));
  return drop;
}

const rankOf = (p: Pick) => (Number.isFinite(p.rank) ? p.rank : Infinity);

let cache: Drop[] | undefined;

/** Every day, oldest first. featured.json and other files in data/ are ignored. */
export function getDrops(): Drop[] {
  cache ??= readdirSync(DATA_DIR).filter((f) => DAY_FILE.test(f)).sort().map(load);
  return cache;
}

export function getLatest(): Drop {
  const drops = getDrops();
  if (!drops.length) throw new Error('No days found in data/');
  return drops[drops.length - 1];
}

export function getNeighbours(date: string) {
  const dates = getDrops().map((d) => d.date);
  const i = dates.indexOf(date);
  return { prev: dates[i - 1], next: i >= 0 ? dates[i + 1] : undefined };
}

/** Only http(s) links reach the page; anything else in the data is dropped. */
export function safeUrl(url?: string | null): string | undefined {
  return url && /^https?:\/\//i.test(url) ? url : undefined;
}

function inferCategory(pick: Pick): string {
  if (pick.category && pick.category.trim()) return pick.category.trim();
  const text = `${pick.title} ${pick.why} ${pick.model ?? ''}`.toLowerCase();
  if (/\b(slide|slideshow|presentation|deck)\b/.test(text)) return 'Slides';
  if (/\b(map|hex|counties|districts|civ-style|civilization)\b/.test(text)) return 'Maps';
  if (/\b(blender|anatomy|spine|3d|shader|mesh)\b/.test(text) && !/\b(sim|game|mmo)\b/.test(text)) return '3D';
  if (/\b(game|mmo|parade|sim|empire|playable|play the game)\b/.test(text)) return 'Games';
  if (/\b(animat|video|pelican|storyboard|ad|motion|film)\b/.test(text)) return 'Motion';
  return 'Apps';
}

function shortModel(model?: string): string {
  if (!model || !model.trim()) return 'Claude';
  return model.trim();
}

function computeHotScore(views: number, likes: number, reposts: number, postDateIso: string, refDateIso: string, viewsDelta?: number): number {
  const engagement = Math.max(1, views + likes * 15 + reposts * 30);
  const base = Math.log10(engagement);
  const postMs = Date.parse(postDateIso);
  const refMs = Date.parse(refDateIso);
  const ageHours = Number.isFinite(postMs) && Number.isFinite(refMs)
    ? Math.max(1, (refMs - postMs) / 3_600_000)
    : 24;
  // Gentle gravity so viral builds stay near the top while fresh high-velocity builds rise quickly.
  const recencyBoost = 1 / Math.pow((ageHours + 24) / 24, 0.35);
  const deltaBoost = viewsDelta && viewsDelta > 0 ? Math.log10(viewsDelta + 10) * 0.25 : 0;
  return Number((base * recencyBoost + deltaBoost).toFixed(4));
}

export function buildCollectionFromDrops(drops: Drop[]): CollectionData {
  const lastUpdated = drops.length ? drops[drops.length - 1].date : new Date().toISOString().slice(0, 10);
  const refIso = `${lastUpdated}T23:59:59Z`;

  const byId = new Map<string, CollectionItem>();

  for (const drop of drops) {
    for (const pick of drop.picks) {
      const id = pick.post_id || `${drop.date}-${pick.rank}`;
      const prev = byId.get(id);
      const views = pick.stats?.views ?? 0;
      const likes = pick.stats?.likes ?? 0;
      const reposts = pick.stats?.reposts ?? 0;
      const computedDelta =
        pick.stats?.views_delta_24h ??
        (prev && views > prev.views ? views - prev.views : prev?.viewsDelta);
      const postDate = pick.post_date ?? `${drop.date}T12:00:00Z`;
      const hotScore = computeHotScore(views, likes, reposts, postDate, refIso, computedDelta);

      byId.set(id, {
        id,
        title: pick.title.trim(),
        handle: pick.creator?.handle ? `@${pick.creator.handle.replace(/^@/, '')}` : '@unknown',
        creatorName: pick.creator?.name,
        why: pick.why?.trim() ?? '',
        views,
        likes,
        reposts,
        viewsDelta: computedDelta,
        postUrl: safeUrl(pick.post_url) ?? 'https://x.com',
        postDate,
        addedDate: prev?.addedDate ?? drop.date,
        image: safeUrl(pick.image),
        artifactUrl: safeUrl(pick.artifact_url),
        artifactLabel: pick.artifact_label?.trim() || (pick.artifact_url ? 'Open live' : undefined),
        repoUrl: safeUrl(pick.repo_url),
        prompt: pick.prompt?.trim(),
        promptUrl: safeUrl(pick.prompt_url),
        model: shortModel(pick.model),
        category: inferCategory(pick),
        fromHamza: pick.from_hamza ?? prev?.fromHamza ?? null,
        note: pick.note?.trim(),
        hotScore,
        trending: false,
      });
    }
  }

  const items = Array.from(byId.values()).sort((a, b) => b.hotScore - a.hotScore || b.views - a.views);

  // Mark top trending builds (high velocity or top hot tier)
  const trendingLimit = Math.min(3, Math.max(1, Math.ceil(items.length * 0.3)));
  items.forEach((item, idx) => {
    item.trending = idx < trendingLimit || (item.viewsDelta != null && item.viewsDelta >= 25_000);
  });

  const catCounts = new Map<string, number>();
  for (const item of items) {
    catCounts.set(item.category, (catCounts.get(item.category) ?? 0) + 1);
  }
  const categories = Array.from(catCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));

  return {
    items,
    categories,
    lastUpdated,
    totalDays: drops.length,
  };
}

export function getCollection(): CollectionData {
  return buildCollectionFromDrops(getDrops());
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Fixed names, never Intl, so output is the same on every machine. */
export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]} ${y}`;
}

export function shortDate(iso: string): string {
  const clean = iso.slice(0, 10);
  const [, m, d] = clean.split('-').map(Number);
  if (!m || !d) return clean;
  return `${SHORT_MONTHS[m - 1]} ${d}`;
}

/** 12504227 -> 12.5M, 40949 -> 41K, 812 -> 812 */
export function compact(n?: number): string {
  if (n == null || !Number.isFinite(n)) return '0';
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}K`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}
