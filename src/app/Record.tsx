import { useState } from 'react';
import type { Company, Hit, Status } from '../search';
import { formatDate, formatRupees, lookalikes } from './data';

const STATUS_STYLE: Record<Status, string> = {
  Active: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
  Amalgamated: 'bg-indigo-50 text-indigo-800 ring-indigo-600/25',
  'Strike Off': 'bg-rose-50 text-rose-800 ring-rose-600/25',
  'Under Liquidation': 'bg-amber-50 text-amber-900 ring-amber-600/30',
};

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status]}`}>
    <span className="size-1.5 rounded-full bg-current" aria-hidden />{status}
  </span>
);

export function CopyCin({ cin }: { cin: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label={`Copy CIN ${cin}`}
      className="min-h-8 rounded-md px-2 text-xs font-medium text-brand hover:bg-brand-soft"
      onClick={() => navigator.clipboard?.writeText(cin).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }, () => {})}>
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export const Field = ({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) => (
  <div className={`min-w-0 ${className}`}>
    <dt className="text-[11px] font-semibold tracking-wider text-muted uppercase">{label}</dt>
    <dd className="mt-1 text-sm break-words">{children}</dd>
  </div>
);

interface Props {
  company: Company;
  hit?: Hit;
  highlight?: boolean;
  onOpen: (cin: string) => void;
}

/** One record. Fields sit in the same columns on every card so similar names can be scanned downwards. */
export function RecordCard({ company: c, hit, highlight, onOpen }: Props) {
  const similar = lookalikes(c).length;
  return (
    <article aria-label={`${c.name}, ${c.state}, ${c.cin}`}
      className={`rise rounded-2xl border bg-white p-5 transition-shadow hover:shadow-lg hover:shadow-ink/5 sm:p-6 ${highlight ? 'border-brand ring-1 ring-brand' : 'border-line'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="min-w-0 font-serif text-xl leading-snug font-semibold break-words">
          <button type="button" onClick={() => onOpen(c.cin)} className="text-left hover:text-brand hover:underline">{c.name}</button>
        </h3>
        <StatusBadge status={c.status} />
      </div>

      {hit?.matchedOn === 'oldName' && (
        <p className="mt-3 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900">
          Found by its <strong>previous name</strong>. It is now registered as shown above.
        </p>
      )}
      {!!hit?.corrections.length && (
        <p className="mt-3 text-sm text-muted">
          {hit.corrections.map((x) => `Read “${x.typed}” as “${x.readAs}”`).join(' · ')}
        </p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 md:grid-cols-4">
        <Field label="CIN" className="col-span-2 md:col-span-4">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="font-mono font-medium break-all">{c.cin}</span><CopyCin cin={c.cin} />
          </span>
        </Field>
        <Field label="State"><span className="font-semibold">{c.state}</span></Field>
        <Field label="Incorporated"><span className="font-semibold">{formatDate(c.incorporated)}</span></Field>
        <Field label="Paid-up capital"><span className="tabular-nums">{formatRupees(c.paidUpCapital)}</span></Field>
        <Field label="Previous name">{c.oldName ?? <span className="text-muted">None recorded</span>}</Field>
      </dl>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p className="text-xs text-muted">
          {similar > 0 ? `${similar} other ${similar === 1 ? 'company has' : 'companies have'} a very similar name` : ''}
        </p>
        <button type="button" onClick={() => onOpen(c.cin)} className="min-h-8 text-sm font-semibold text-brand hover:underline">
          View record →
        </button>
      </div>
    </article>
  );
}
