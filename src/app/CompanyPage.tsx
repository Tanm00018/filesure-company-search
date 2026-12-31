import { useEffect, useRef } from 'react';
import type { Company } from '../search';
import { Comparison } from './compare';
import { formatDate, formatRupees, holdersOfOldName, lookalikes } from './data';
import { BackIcon, HistoryIcon } from './Icons';
import { CopyCin, RecordRow, RegisterHead, StatusBadge } from './Record';

/** A CIN is structured; splitting it shows where two similar numbers part ways. */
function CinAnatomy({ cin }: { cin: string }) {
  const m = /^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/.exec(cin);
  if (!m) return null;
  const [, listing, industry, state, year, type, number] = m as unknown as string[];
  const parts = [
    [listing!, listing === 'U' ? 'Unlisted' : 'Listed'],
    [industry!, 'Industry code'],
    [state!, 'State code'],
    [year!, 'Year registered'],
    [type!, type === 'PTC' ? 'Private company' : type === 'PLC' ? 'Public company' : 'Company type'],
    [number!, 'Registration number'],
  ];
  return (
    <section aria-labelledby="anatomy">
      <h2 id="anatomy" className="font-display text-xl font-bold">How to read this CIN</h2>
      <ol className="mt-3 border-t-2 border-ink">
        {parts.map(([code, meaning]) => (
          <li key={meaning} className="flex items-baseline justify-between gap-4 border-b border-rule py-2.5">
            <span className="font-mono text-lg font-medium">{code}</span>
            <span className="text-right text-sm text-muted">{meaning}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function CompanyPage({ company: c, onBack, onOpen }: { company: Company; onBack: () => void; onOpen: (cin: string) => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  // Tell keyboard and screen reader users that the page changed.
  useEffect(() => title.current?.focus({ preventScroll: true }), [c.cin]);
  const similar = lookalikes(c);
  const holders = holdersOfOldName(c).filter((h) => !similar.includes(h));
  const facts: [string, React.ReactNode][] = [
    ['Registered name', c.name],
    ['Previous name', c.oldName ?? 'None recorded'],
    ['State of registration', c.state],
    ['Incorporation date', formatDate(c.incorporated)],
    ['Company status', c.status],
    ['Paid-up capital', formatRupees(c.paidUpCapital)],
  ];
  return (
    <div className="settle">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-cobalt">
        <BackIcon className="size-4" /> Back to search
      </button>

      <header className="mt-6 border-b-2 border-ink pb-8">
        <StatusBadge status={c.status} />
        <h1 ref={title} tabIndex={-1} className="mt-3 max-w-4xl font-display text-4xl leading-[1.02] font-bold tracking-tight break-words outline-none sm:text-6xl">{c.name}</h1>
        {c.oldName && <p className="mt-4 flex items-start gap-2 text-muted"><HistoryIcon className="mt-0.5" /><span>Previously registered as <strong className="font-semibold text-ink">{c.oldName}</strong></span></p>}
        <p className="mt-6 inline-flex max-w-full items-center gap-2 border border-rule bg-white py-1 pr-1 pl-4">
          <span className="text-sm text-muted">CIN</span><span className="font-mono text-[13px] font-medium break-all sm:text-base">{c.cin}</span><CopyCin cin={c.cin} />
        </p>
      </header>

      <div className="grid gap-12 py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <section aria-labelledby="record">
          <h2 id="record" className="font-display text-xl font-bold">Company record</h2>
          <dl className="mt-3">
            {facts.map(([label, value]) => (
              <div key={label} className="grid gap-1 border-b border-rule py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <CinAnatomy cin={c.cin} />
      </div>

      {similar.length > 0 && (
        <section className="pt-6">
          <h2 className="font-display text-3xl font-bold tracking-tight">Similarly named companies ({similar.length})</h2>
          <p className="mt-2 text-muted">These are separate records. Highlighted values differ from the company above.</p>
          <div className="mt-4 border-t-2 border-ink">{similar.map((o) => <Comparison key={o.cin} base={c} other={o} onOpen={onOpen} />)}</div>
        </section>
      )}
      {holders.length > 0 && (
        <section className="pt-14">
          <h2 className="font-display text-3xl font-bold tracking-tight">Now using this company’s previous name ({holders.length})</h2>
          <p className="mt-2 mb-6 text-muted">Older documents quoting that name may refer to either.</p>
          <RegisterHead />
          <ul className="max-xl:border-t max-xl:border-ink">{holders.map((o) => <li key={o.cin}><RecordRow company={o} onOpen={onOpen} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}
