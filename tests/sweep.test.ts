import { describe, expect, it } from 'vitest';
import { words } from '../src/search/normalize';
import { companies, search } from './helpers';
import type { Company } from '../src/search';

const key = (name: string) =>
  words(name).filter((w) => !['private', 'limited', 'india'].includes(w)).join(' ');
const claimants = (name: string) =>
  companies.filter((c) => key(c.name) === key(name) || (c.oldName && key(c.oldName) === key(name)));
const has = (q: string, c: Company) => search(q).hits.some((h) => h.company.cin === c.cin);

/** Deterministic one-letter mistakes in the first word, never touching its first letter. */
function typos(name: string): string[] {
  const [first, ...rest] = name.split(' ') as [string, ...string[]];
  const i = Math.floor(first.length / 2);
  return [
    first.slice(0, i) + first.slice(i + 1),                                   // dropped
    first.slice(0, i) + first[i] + first.slice(i),                            // doubled
    first.slice(0, i) + 'x' + first.slice(i + 1),                             // wrong
    first.slice(0, i) + first[i + 1] + first[i] + first.slice(i + 2),         // swapped
  ].filter((w) => w !== first).map((w) => [w, ...rest].join(' '));
}

describe('every record in the CSV', () => {
  it('is the best match for its own CIN', () => {
    for (const c of companies) expect(search(c.cin).bestMatch).toBe(c);
  });

  it('is listed for its full name, and never loses to another company', () => {
    for (const c of companies) {
      const r = search(c.name);
      expect(has(c.name, c), c.name).toBe(true);
      if (r.bestMatch) expect(r.bestMatch, c.name).toBe(c);
    }
  });

  it('is never picked for a shortened name that others also answer to', () => {
    for (const c of companies) {
      const q = key(c.name);
      if (claimants(c.name).length > 1) expect(search(q).bestMatch, q).toBeNull();
      expect(has(q, c), q).toBe(true);
    }
  });

  it('is listed for its old name, without beating a current holder', () => {
    for (const c of companies.filter((x) => x.oldName)) {
      expect(has(c.oldName!, c), c.oldName!).toBe(true);
      const current = companies.some((x) => x !== c && key(x.name) === key(c.oldName!));
      if (current) expect(search(c.oldName!).bestMatch, c.oldName!).toBeNull();
    }
  });

  it('never asserts a match when the sector word is misspelled', () => {
    for (const c of companies) {
      const [first, sector, ...rest] = c.name.split(' ') as [string, string, ...string[]];
      for (const typed of typos(sector)) {
        const q = [first, typed, ...rest].join(' ');
        const r = search(q);
        expect(r.bestMatch, q).toBeNull();
        if (sector.length >= 5) expect(has(q, c), q).toBe(true); // "Agro" is too short for every slip
      }
    }
  });

  it('survives a one-letter typo, and a typo is never asserted as a match', () => {
    for (const c of companies) {
      for (const q of typos(c.name)) {
        expect(has(q, c), q).toBe(true);
        expect(search(q).bestMatch, q).toBeNull();
      }
    }
  });
});
