import type { Company } from '../search';
import { words } from '../search/normalize';
import { formatDate, formatRupees, lookalikes } from './data';

const fullName = (c: Company) => words(c.name).join(' ');
const suffix = (c: Company) => (words(c.name).includes('private') ? 'Private Limited' : 'Limited');
const hasIndia = (c: Company) => (words(c.name).includes('india') ? 'with “India”' : 'without “India”');

/** How many look-alikes are exact namesakes, and how many differ in wording. */
export function similarNamesNote(c: Company): string {
  const all = lookalikes(c);
  const same = all.filter((o) => fullName(o) === fullName(c)).length;
  const worded = all.length - same;
  return [
    same && `${same} ${same === 1 ? 'has' : 'have'} the identical registered name.`,
    worded && `${worded} ${worded === 1 ? 'differs' : 'differ'} in “India” or “Private Limited” / “Limited”.`,
  ].filter(Boolean).join(' ');
}

export const sharedNameNote = (list: Company[]) =>
  list.length > 1 && new Set(list.map(fullName)).size === 1
    ? 'Their registered names are identical, so the name cannot tell them apart. '
    : '';

export function Comparison({ base, other }: { base: Company; other: Company }) {
  const wording = [
    suffix(other) !== suffix(base) && `legal suffix (${suffix(other)}, this record ${suffix(base)})`,
    hasIndia(other) !== hasIndia(base) && `“India” (${hasIndia(other)}, this record ${hasIndia(base)})`,
  ].filter(Boolean);
  const rows: [string, (c: Company) => string][] = [
    ['State', (c) => c.state],
    ['Incorporation date', (c) => formatDate(c.incorporated)],
    ['Status', (c) => c.status],
    ['Paid-up capital', (c) => formatRupees(c.paidUpCapital)],
  ];
  return (
    <div role="group" aria-label={`Comparison with ${other.cin}`} className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
      <p className="font-semibold">
        {fullName(base) === fullName(other)
          ? 'Why similar: identical registered name'
          : `Why similar: same name apart from ${wording.length ? 'the wording below' : 'punctuation or word order'}`}
      </p>
      <ul className="mt-1 space-y-0.5 text-muted">
        {wording.map((w) => <li key={String(w)}>Different {w}</li>)}
        {rows.map(([label, value]) => (
          <li key={label}>
            {value(base) === value(other)
              ? `Same ${label.toLowerCase()} (${value(base)})`
              : <><strong className="text-ink">Different {label.toLowerCase()}:</strong> {value(other)}, this record {value(base)}</>}
          </li>
        ))}
        <li>Different CIN, so these are separate records</li>
      </ul>
    </div>
  );
}
