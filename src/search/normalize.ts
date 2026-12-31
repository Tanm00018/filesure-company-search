export interface NameParts {
  /** Distinctive words, without legal suffix or "India". */
  core: string[];
  india: boolean;
  /** Canonical full form, e.g. "yashodeep agro india private limited". */
  full: string;
}

const EXPAND = new Map([['pvt', 'private'], ['ltd', 'limited']]);
const LEGAL = new Set(['private', 'limited']);
const FILLER = new Set(['the', 'and', 'co', 'company']);

export function words(text: string): string[] {
  return text
    .normalize('NFKD').toLowerCase()
    .replace(/^\s*(m\/s|messrs)\b\.?/, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ').filter(Boolean)
    .map((w) => EXPAND.get(w) ?? w);
}

export function nameParts(tokens: string[]): NameParts {
  return {
    core: tokens.filter((w) => !LEGAL.has(w) && !FILLER.has(w) && w !== 'india'),
    india: tokens.includes('india'),
    full: tokens.join(' '),
  };
}
