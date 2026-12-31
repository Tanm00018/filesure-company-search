import csv from '../../data/companies.csv?raw';
import { createSearch, parseCompanies, type Company, type Status } from '../search';
import { nameParts, words } from '../search/normalize';

export const companies = parseCompanies(csv);
export const search = createSearch(companies);
export const states = [...new Set(companies.map((c) => c.state))].sort();
export const statuses: Status[] = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation'];
export const byCin = new Map(companies.map((c) => [c.cin, c]));

const nameKey = (name: string) => nameParts(words(name)).core.join(' ');
const groups = new Map<string, Company[]>();
for (const c of companies) {
  const k = nameKey(c.name);
  groups.set(k, [...(groups.get(k) ?? []), c]);
}

/** Companies whose current name differs at most by "India", "Private" or "Limited". */
export const lookalikes = (c: Company) => (groups.get(nameKey(c.name)) ?? []).filter((o) => o !== c);
/** Companies currently using this company's former name. */
export const holdersOfOldName = (c: Company) =>
  c.oldName ? (groups.get(nameKey(c.oldName)) ?? []).filter((o) => o !== c) : [];

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${iso}T00:00:00Z`));
export const formatRupees = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
