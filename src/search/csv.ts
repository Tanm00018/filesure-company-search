import type { Company, Status } from './types';

const HEADER = 'company_number,name,old_name,state,incorporated,status,paid_up_capital_inr';
const STATUSES: readonly string[] = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation'];

/** The supplied file has no quoted fields, so we reject quotes instead of half-supporting them. */
export function parseCompanies(text: string): Company[] {
  const [header, ...lines] = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  if (header !== HEADER) throw new Error(`Unexpected CSV header: ${header}`);
  const seen = new Set<string>();
  return lines.map((line, i) => {
    const f = line.split(',');
    const fail = (why: string) => new Error(`CSV line ${i + 2}: ${why}`);
    if (line.includes('"') || f.length !== 7) throw fail('expected 7 unquoted fields');
    const [cin, name, oldName, state, incorporated, status, capital] = f as [string, string, string, string, string, string, string];
    if (!cin || !name || !state) throw fail('missing required value');
    if (seen.has(cin)) throw fail(`duplicate company number ${cin}`);
    if (!STATUSES.includes(status)) throw fail(`unknown status ${status}`);
    seen.add(cin);
    return {
      cin, name, oldName: oldName || null, state, incorporated,
      status: status as Status, paidUpCapital: Number(capital),
    };
  });
}
