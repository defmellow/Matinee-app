// Studios (production companies). Sources spell the same company in different ways (TMDB "Warner Bros. Pictures", Wikidata
// "Warner Bros.", a Letterboxd page "Warner Bros. Pictures Inc."), so studios are matched by a folded key and shown under
// the spelling most films use. Pure; the Library filter, its chips and Insights all use these.
import { foldSearch } from './tags.js';

// Company-form words at the END of a name that say nothing about which company it is. Only these: words like
// "Animation" or "Studio" in the middle tell companies apart (Walt Disney Pictures vs Walt Disney Animation Studios).
const TAIL = new Set(['pictures', 'picture', 'films', 'film', 'productions', 'production', 'studios', 'entertainment', 'company', 'co',
  'inc', 'incorporated', 'llc', 'ltd', 'limited', 'corporation', 'corp', 'gmbh', 'plc', 'sa', 'srl', 'spa', 'ag', 'bv', 'pty', 'kk']);
const SAME = { brothers: 'bros', twentieth: '20th', and: '&' };

/** The key two spellings of one studio share ('' when the name is empty). */
export function studioKey(name) {
  const words = foldSearch(String(name ?? ''))
    .replace(/&/g, ' & ')
    .replace(/[.,'’"()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(w => SAME[w] || w);
  if (words[0] === 'the' && words.length > 1) words.shift();
  while (words.length > 1 && TAIL.has(words[words.length - 1])) words.pop();
  return words.join(' ');
}

/**
 * Studios across films with how many films each is on: [{ name, count }], most films first. A film counts once per
 * studio however it is spelt; the name shown is the spelling most films use (the shorter one on a tie).
 * @param items   anything (summaries)
 * @param get     item -> studio names
 */
export function countStudios(items, get = s => s.studios) {
  const map = new Map();
  for (const item of items || []) {
    const seen = new Set();
    for (const name of get(item) || []) {
      const key = studioKey(name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const e = map.get(key) || { count: 0, names: new Map() };
      e.count++;
      e.names.set(name, (e.names.get(name) || 0) + 1);
      map.set(key, e);
    }
  }
  return [...map.values()].map(e => ({ name: bestName(e.names), count: e.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** The spelling used most (the shorter one on a tie). */
export function bestName(names) {
  let best = null, n = -1;
  for (const [name, c] of names) if (c > n || (c === n && name.length < best.length)) { best = name; n = c; }
  return best;
}
