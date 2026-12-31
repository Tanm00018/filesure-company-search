import { readFileSync } from 'node:fs';
import { createSearch, parseCompanies } from '../src/search';

export const companies = parseCompanies(readFileSync(new URL('../data/companies.csv', import.meta.url), 'utf8'));
export const search = createSearch(companies);
export const byCin = (cin: string) => companies.find((c) => c.cin === cin)!;
export const cins = (q: string) => search(q).hits.map((h) => h.company.cin);
