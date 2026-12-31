/** Edit distance where swapping two neighbouring letters counts as one mistake. */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

/** Folds common variant spellings of Indian names (Vasundhra/Wasundhara-style). */
export function soundKey(w: string): string {
  return w
    .replace(/w/g, 'v').replace(/ee/g, 'i').replace(/oo/g, 'u')
    .replace(/([bdgkpst])h/g, '$1')
    .replace(/(.)\1+/g, '$1');
}

export const allowedEdits = (len: number) => (len <= 3 ? 0 : len <= 7 ? 1 : 2);

export type WordMatch = 'exact' | 'variant' | 'typo' | 'prefix';

type Match = { kind: WordMatch; cost: number } | null;
const cache = new Map<string, Match>();

/** Cached: the data has few distinct words, so most pairs repeat across companies. */
export function matchWord(typed: string, actual: string): Match {
  const key = `${typed} ${actual}`;
  let hit = cache.get(key);
  if (hit === undefined) {
    if (cache.size > 20_000) cache.clear();
    cache.set(key, (hit = compareWords(typed, actual)));
  }
  return hit;
}

function compareWords(typed: string, actual: string): Match {
  if (typed === actual) return { kind: 'exact', cost: 0 };
  if (typed.length >= 3 && actual.startsWith(typed)) return { kind: 'prefix', cost: 0 };
  if (typed.length < 4) return null;
  if (soundKey(typed) === soundKey(actual)) return { kind: 'variant', cost: 1 };
  const dist = editDistance(typed, actual);
  // Typos rarely change the first letter; requiring it blocks look-alike names.
  const sameStart = typed[0] === actual[0] || (typed[0] === actual[1] && typed[1] === actual[0]);
  if (sameStart && dist <= allowedEdits(Math.min(typed.length, actual.length))) return { kind: 'typo', cost: 1 + dist };
  return null;
}
