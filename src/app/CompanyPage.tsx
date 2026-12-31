import { useEffect, useRef } from 'react';
import type { Company } from '../search';
import { Comparison } from './compare';
import { formatDate, formatRupees, holdersOfOldName, lookalikes } from './data';
import { CopyCin, Field, RecordCard, StatusBadge } from './Record';

export function CompanyPage({ company: c, onBack, onOpen }: { company: Company; onBack: () => void; onOpen: (cin: string) => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  // Tell keyboard and screen reader users that the page changed.
  useEffect(() => title.current?.focus({ preventScroll: true }), [c.cin]);
  const similar = lookalikes(c);
  const holders = holdersOfOldName(c).filter((h) => !similar.includes(h));
  const related = (title: string, note: string, list: Company[], compare = false) => list.length > 0 && (
    <section className="space-y-3">
      <div>
        <h2 className="font-serif text-xl font-semibold">{title} ({list.length})</h2>
        <p className="text-sm text-muted">{note}</p>
      </div>
      {list.map((o) => (
        <div key={o.cin} className="space-y-2">
          {compare && <Comparison base={c} other={o} />}
          <RecordCard company={o} onOpen={onOpen} />
        </div>
      ))}
    </section>
  );
  return (
    <div className="rise space-y-8">
      <button type="button" onClick={onBack} className="min-h-10 text-sm font-semibold text-brand hover:underline">← Back to search</button>
      <article className="rounded-2xl border border-line bg-white p-6 sm:p-8">
        <StatusBadge status={c.status} />
        <h1 ref={title} tabIndex={-1} className="mt-3 font-serif text-3xl font-semibold break-words sm:text-4xl">{c.name}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-2"><span className="font-mono text-sm break-all">{c.cin}</span><CopyCin cin={c.cin} /></p>
        <dl className="mt-6 grid gap-6 border-t border-line pt-6 sm:grid-cols-2">
          <Field label="Registered name">{c.name}</Field>
          <Field label="Previous name">{c.oldName ?? 'None recorded'}</Field>
          <Field label="State">{c.state}</Field>
          <Field label="Status">{c.status}</Field>
          <Field label="Incorporation date">{formatDate(c.incorporated)}</Field>
          <Field label="Paid-up capital">{formatRupees(c.paidUpCapital)}</Field>
        </dl>
      </article>
      {related('Similarly named companies', 'Separate records. Do not confuse them with the one above.', similar, true)}
      {related('Now using this company’s previous name', 'Older documents quoting that name may refer to either.', holders)}
    </div>
  );
}
