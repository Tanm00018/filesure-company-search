import { nameParts, words, type NameParts } from './normalize';
import { parseQuery } from './query';
import { editDistance, matchWord } from './words';
import { Tier, type Company, type Filters, type Hit, type Notice, type Outcome, type SearchResult } from './types';

const CIN = /^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;

interface Indexed { company: Company; name: NameParts; old: NameParts | null }

interface Scored extends Hit {
  cost: number;     // spelling corrections needed
  mismatch: number; // "India" / legal suffix disagreement
  fullExact: boolean;
  contradicts: boolean; // the user typed "India" or "Private" and this name lacks it
}

export function createSearch(companies: Company[]) {
  const index: Indexed[] = companies.map((company) => ({
    company,
    name: nameParts(words(company.name)),
    old: company.oldName ? nameParts(words(company.oldName)) : null,
  }));
  const states = [...new Set(companies.map((c) => c.state))];
  const vocabulary = new Set(index.flatMap((r) => [...r.name.core, ...(r.old?.core ?? [])]));

  return function search(raw: string, filters: Filters = {}): SearchResult {
    const passes = (c: Company) =>
      (!filters.state || c.state === filters.state) && (!filters.status || c.status === filters.status);

    // Pasted numbers often carry a "CIN:" label, brackets or a full stop.
    const compact = raw.replace(/^\s*cin\b/i, '').replace(/[\s\-()[\].,:;#"']/g, '').toUpperCase();
    if (/^([UL]\d{5,}[A-Z0-9]*|\d{6})$/.test(compact)) return searchCin(compact, passes);

    const { tokens, state, status } = parseQuery(raw, states);
    const parts = nameParts(tokens);
    const understood = { name: parts.full, state, status };
    const done = (outcome: Outcome, hits: Hit[] = [], notices: Notice[] = [], bestMatch: Company | null = null): SearchResult =>
      ({ outcome, bestMatch, hits, notices, understood });

    if (!raw.trim()) {
      const hits = companies.filter(passes)
        .map((company): Hit => ({ company, tier: Tier.PartialCurrentName, matchedOn: 'name', corrections: [] }));
      return done('browse', hits);
    }
    // At least one distinctive word of 3+ letters, otherwise we would be matching noise.
    if (!parts.core.some((w) => w.length >= 3)) return done('none', [], [{ kind: 'query-too-general' }]);

    const readings = segmentations(parts.core, vocabulary);
    let scored: Scored[] = [];
    for (const record of index) {
      const best = readings.flatMap((core) => [
        score(record.company, record.name, { ...parts, core }, 'name'),
        record.old ? score(record.company, record.old, { ...parts, core }, 'oldName') : null,
      ]).filter((s): s is Scored => s !== null).sort(compare)[0];
      if (best) scored.push(best);
    }

    // A state or status typed into the box narrows results, but never to nothing.
    const notices: Notice[] = [];
    let hintFailed = false;
    if ((state || status) && scored.length) {
      const narrowed = scored.filter((s) =>
        (!state || s.company.state === state) && (!status || s.company.status === status));
      if (narrowed.length) scored = narrowed;
      else { hintFailed = true; notices.push({ kind: 'hint-not-applied', state, status }); }
    }

    // Show only the strongest kind of evidence, plus weaker-but-legitimate name matches.
    const exactExists = scored.some((s) => s.tier <= Tier.ExactOldName);
    // An exact hit makes spelling guesses noise.
    if (exactExists) scored = scored.filter((s) => s.cost === 0);

    const visible = scored.filter((s) => passes(s.company)).sort(compare);
    const top = scored.reduce((t, s) => Math.min(t, s.tier), Infinity);
    // With exact hits, count current AND old-name holders: neither may disappear silently.
    const hidden = scored.filter((s) =>
      (exactExists ? s.tier <= Tier.ExactOldName : s.tier === top) && !passes(s.company)).length;
    if (hidden) notices.push({ kind: 'hidden-by-filters', count: hidden });

    const hits: Hit[] = visible.map(({ company, tier, matchedOn, corrections }) => ({ company, tier, matchedOn, corrections }));
    if (!visible.length) return done('none', [], notices);

    const exact = visible.filter((s) => s.tier <= Tier.ExactOldName);
    if (exact.length) {
      const winner = soleClaimant(exact);
      // If a filter or a failed hint is involved, do not overstate certainty.
      if (winner && !winner.contradicts && !hintFailed && !hidden) return done('match', hits, notices, winner.company);
      return done(exact.length > 1 ? 'ambiguous' : 'suggestion', hits, notices);
    }
    if (visible[0]!.tier <= Tier.CorrectedOldName) {
      const corrected = visible.filter((s) => s.tier <= Tier.CorrectedOldName);
      return done(corrected.length > 1 ? 'ambiguous' : 'suggestion', hits, notices);
    }
    return done('partial', hits, notices);
  };

  function searchCin(q: string, passes: (c: Company) => boolean): SearchResult {
    const hit = (company: Company, tier: Tier): Hit => ({ company, tier, matchedOn: 'cin', corrections: [] });
    const result = (outcome: Outcome, found: Company[], tier: Tier): SearchResult => {
      const shown = found.filter(passes);
      const hidden = found.length - shown.length;
      return {
        outcome: shown.length ? outcome : 'none',
        bestMatch: outcome === 'match' ? shown[0] ?? null : null,
        hits: shown.map((c) => hit(c, tier)),
        notices: hidden ? [{ kind: 'hidden-by-filters', count: hidden }] : [],
        understood: { name: q },
      };
    };
    const exact = companies.filter((c) => c.cin === q);
    if (exact.length) return result('match', exact, Tier.Cin);
    if (CIN.test(q)) {
      // A complete but unknown number: offer one-character neighbours, never as a match.
      return result('suggestion', companies.filter((c) => editDistance(c.cin, q) === 1), Tier.CinFragment);
    }
    const partial = companies.filter((c) => (/^\d{6}$/.test(q) ? c.cin.endsWith(q) : c.cin.startsWith(q)));
    return result('partial', partial, Tier.CinFragment);
  }
}

/** Alternative word splits: "blue peak" -> "bluepeak", "manthanlogistics" -> "manthan logistics". */
function segmentations(core: string[], vocabulary: Set<string>): string[][] {
  const out = [core];
  for (let i = 0; i + 1 < core.length; i++) {
    const joined = core[i]! + core[i + 1]!;
    if (vocabulary.has(joined)) out.push([...core.slice(0, i), joined, ...core.slice(i + 2)]);
  }
  core.forEach((w, i) => {
    for (let k = 3; k <= w.length - 3; k++) {
      const [a, b] = [w.slice(0, k), w.slice(k)];
      if (vocabulary.has(a) && vocabulary.has(b)) out.push([...core.slice(0, i), a, b, ...core.slice(i + 1)]);
    }
  });
  return out;
}

/** Every typed word must account for a different word of the company name. */
function score(company: Company, target: NameParts, query: NameParts, field: 'name' | 'oldName'): Scored | null {
  const used = new Set<number>();
  const corrections: Hit['corrections'] = [];
  let cost = 0;
  let prefix = false;
  for (const typed of query.core) {
    let best: { i: number; kind: string; cost: number } | null = null;
    target.core.forEach((actual, i) => {
      const m = used.has(i) ? null : matchWord(typed, actual);
      if (m && (!best || m.cost < best.cost || (m.kind === 'exact' && best.kind !== 'exact'))) best = { i, ...m };
    });
    if (!best) return null;
    const { i, kind, cost: c } = best as { i: number; kind: string; cost: number };
    used.add(i);
    cost += c;
    if (kind === 'prefix') prefix = true;
    if (kind === 'typo' || kind === 'variant') corrections.push({ typed, readAs: target.core[i]! });
  }
  const complete = !prefix && used.size === target.core.length;
  const current = field === 'name';
  const tier = !complete
    ? current ? Tier.PartialCurrentName : Tier.PartialOldName
    : cost > 0
      ? current ? Tier.CorrectedCurrentName : Tier.CorrectedOldName
      : current ? Tier.ExactCurrentName : Tier.ExactOldName;
  const typedLegal = /\b(private|limited)\b/.test(query.full);
  const legalForm = (s: string) => (s.includes('private') ? 'private' : 'public');
  const mismatch = (query.india !== target.india ? 1 : 0) +
    (typedLegal && legalForm(query.full) !== legalForm(target.full) ? 1 : 0);
  const contradicts = (query.india && !target.india) ||
    (/\bprivate\b/.test(query.full) && !/\bprivate\b/.test(target.full));
  return { company, tier, matchedOn: field, corrections, cost, mismatch, contradicts, fullExact: query.full === target.full };
}

/** Status is deliberately not a ranking signal: a struck-off company may be the one wanted. */
function compare(a: Scored, b: Scored): number {
  return a.tier - b.tier
    || Number(b.fullExact) - Number(a.fullExact)
    || a.cost - b.cost
    || a.mismatch - b.mismatch
    || a.company.name.localeCompare(b.company.name)
    || a.company.state.localeCompare(b.company.state)
    || a.company.incorporated.localeCompare(b.company.incorporated);
}

/**
 * Who, if anyone, can be called the match among exact hits?
 *  - only one company matches at all, or
 *  - exactly one carries this full name today and nobody else carried that full name before.
 */
function soleClaimant(exact: Scored[]): Scored | null {
  if (exact.length === 1) return exact[0]!;
  const full = exact.filter((s) => s.fullExact);
  return full.length === 1 && full[0]!.matchedOn === 'name' ? full[0]! : null;
}
