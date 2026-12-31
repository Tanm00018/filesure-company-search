import type { Company } from '../search';
import { words } from '../search/normalize';
import { formatDate, formatRupees, lookalikes } from './data';
import { ArrowIcon } from './Icons';

const fullName = (c: Company) => words(c.name).join(' ');
const suffix = (c: Company) => (words(c.name).includes('private') ? 'Private Limited' : 'Limited');
const india = (c: Company) => (words(c.name).includes('india') ? 'Includes “India”' : 'No “India”');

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

export function Comparison({ base, other, onOpen }: { base: Company; other: Company; onOpen: (cin: string) => void }) {
  const identical = fullName(base) === fullName(other);
  const rows: [string, (c: Company) => string][] = [
    ...(suffix(base) !== suffix(other) ? [['Legal suffix', suffix] as [string, typeof suffix]] : []),
    ...(india(base) !== india(other) ? [['Wording', india] as [string, typeof india]] : []),
    ['State', (c) => c.state],
    ['Incorporated', (c) => formatDate(c.incorporated)],
    ['Status', (c) => c.status],
    ['Paid-up capital', (c) => formatRupees(c.paidUpCapital)],
    ['CIN', (c) => c.cin],
  ];
  return (
    <div role="group" aria-label={`Comparison with ${other.cin}`} className="grid gap-x-10 gap-y-4 border-b border-rule py-7 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <div>
        <h3 className="font-display text-xl leading-tight font-semibold">{other.name}</h3>
        <p className="mt-2 text-sm text-muted">
          {identical ? 'Why similar: identical registered name' : 'Why similar: same name apart from the wording shown'}
        </p>
        <button type="button" onClick={() => onOpen(other.cin)} aria-label={`Open this record: ${other.name}, ${other.cin}`}
          className="mt-3 inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-cobalt hover:underline">
          Open this record <ArrowIcon className="size-4" />
        </button>
      </div>
      <table className="w-full table-fixed text-left text-[13px] sm:text-sm">
        <thead>
          <tr className="border-b border-ink text-[13px] text-muted">
            <th scope="col" className="w-[31%] py-1.5 font-semibold sm:w-[28%]">Field</th>
            <th scope="col" className="py-1.5 pr-3 font-semibold">That company</th>
            <th scope="col" className="py-1.5 font-semibold">This record</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => {
            const differs = value(base) !== value(other);
            const mono = label === 'CIN' ? 'font-mono text-xs break-all' : 'break-words';
            return (
              <tr key={label} className="border-b border-rule align-top last:border-0">
                <th scope="row" className="py-2 pr-2 font-normal text-muted">{label}<span className="sr-only">{differs ? ', differs' : ', same'}</span></th>
                <td className={`py-2 pr-3 ${mono}`}>{differs ? <mark className="bg-[#fbe8b8] font-semibold text-ink sm:px-1">{value(other)}</mark> : value(other)}</td>
                <td className={`py-2 ${mono}`}>{value(base)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
