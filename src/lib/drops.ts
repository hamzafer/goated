import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface Pick {
  rank: number;
  title: string;
  creator: { handle: string; name?: string };
  why: string;
  stats: { likes?: number; views?: number; reposts?: number };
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
  from_hamza?: 'liked' | 'bookmarked' | null;
  note?: string;
}

export interface Drop {
  date: string;
  title?: string;
  intro?: string;
  picks: Pick[];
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
  // A pick without a title cannot be shown; skip it instead of failing the whole site.
  // Order by rank (missing ranks last, ties keep file order), then number them 1..n
  // so the chart always reads as a clean countdown.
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

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Fixed names, never Intl, so output is the same on every machine. */
export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** 12504227 -> 12.5M, 40949 -> 41K, 812 -> 812 */
export function compact(n?: number): string | undefined {
  if (n == null) return undefined;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}K`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}
