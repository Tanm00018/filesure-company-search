import { useState } from 'react';
import type { Company, Hit, Status } from '../search';
import { formatDate, formatRupees, lookalikes } from './data';
import { ArrowIcon, CheckIcon, CopyIcon, HistoryIcon } from './Icons';

/* Each status has its own shape as well as its own colour. */
const STATUS: Record<Status, [string, string]> = {
  Active: ['text-[#1d6b43]', 'rounded-full bg-current'],
  Amalgamated: ['text-[#5b3f99]', 'rotate-45 bg-current'],
  'Strike Off': ['text-[#a3312a]', 'rounded-full border-2 border-current'],
  'Under Liquidation': ['text-amber', 'bg-current'],
};

export const StatusBadge = ({ status }: { status: Status }) => (
  <span className={`inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap ${STATUS[status][0]}`}>
    <span className={`size-2 ${STATUS[status][1]}`} aria-hidden />{status}
  </span>
);

export function CopyCin({ cin }: { cin: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label={`Copy CIN ${cin}`} title={copied ? 'Copied' : 'Copy CIN'}
      className="relative z-10 grid size-8 shrink-0 place-items-center text-muted transition-colors hover:bg-wash hover:text-cobalt"
      onClick={() => navigator.clipboard?.writeText(cin).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }, () => {})}>
      {copied ? <CheckIcon className="size-4 text-cobalt" /> : <CopyIcon className="size-4" />}
      <span className="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </button>
  );
}

const Cell = ({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) => (
  <div className={`min-w-0 ${className}`}>
    <dt className="text-xs text-muted xl:sr-only">{label}</dt>
    <dd className="text-sm break-words">{children}</dd>
  </div>
);

interface Props {
  company: Company;
  hit?: Hit;
  highlight?: boolean;
  onOpen: (cin: string) => void;
}

export function RecordRow({ company: c, hit, highlight, onOpen }: Props) {
  const similar = lookalikes(c).length;
  return (
    <article aria-label={`${c.name}, ${c.state}, ${c.cin}`}
      className={`register group relative grid grid-cols-2 gap-x-4 gap-y-3 border-b border-rule px-3 py-5 transition-colors md:grid-cols-4 xl:items-start ${highlight ? 'bg-wash shadow-[inset_3px_0_0_var(--color-cobalt)]' : 'hover:bg-white'}`}>
      <div className="col-span-2 min-w-0 pr-12 md:col-span-4 xl:col-span-1 xl:pr-0">
        <h3 className="font-display text-lg leading-tight font-semibold break-words">
          <button type="button" onClick={() => onOpen(c.cin)} className="text-left decoration-cobalt decoration-2 underline-offset-4 group-hover:text-cobalt-deep hover:underline">{c.name}</button>
        </h3>
        {c.oldName && (
          <p className={`mt-1.5 flex items-start gap-1.5 text-[13px] ${hit?.matchedOn === 'oldName' ? 'font-semibold text-cobalt-deep' : 'text-muted'}`}>
            <HistoryIcon className="mt-0.5 size-3.5" />
            <span>{hit?.matchedOn === 'oldName' ? 'Found by previous name ' : 'Previously '}<span>{c.oldName}</span></span>
          </p>
        )}
        {!!hit?.corrections.length && (
          <p className="mt-1.5 text-[13px] text-amber">{hit.corrections.map((x) => `Read “${x.typed}” as “${x.readAs}”`).join(', ')}</p>
        )}
        {similar > 0 && <p className="mt-1.5 text-[13px] text-muted">{similar} other {similar === 1 ? 'company has' : 'companies have'} a similar name</p>}
      </div>
      <dl className="contents">
        <Cell label="CIN" className="col-span-2 xl:col-span-1">
          <span className="-mt-1.5 flex items-center gap-1"><span className="font-mono text-[13px] break-all">{c.cin}</span><CopyCin cin={c.cin} /></span>
        </Cell>
        <Cell label="State">{c.state}</Cell>
        <Cell label="Incorporated">{formatDate(c.incorporated)}</Cell>
        <Cell label="Status"><StatusBadge status={c.status} /></Cell>
        <Cell label="Paid-up capital" className="xl:text-right">{formatRupees(c.paidUpCapital)}</Cell>
      </dl>
      <div className="absolute top-4 right-3 xl:static xl:-mt-2 xl:flex xl:justify-end">
        <button type="button" aria-label={`View record for ${c.name}, ${c.cin}`} onClick={() => onOpen(c.cin)}
          className="grid size-10 place-items-center border border-rule bg-paper transition group-hover:border-cobalt group-hover:bg-cobalt group-hover:text-white">
          <ArrowIcon className="size-4" />
        </button>
      </div>
    </article>
  );
}

export const RegisterHead = () => (
  <div aria-hidden className="register hidden border-b border-ink px-3 pb-2 text-[13px] font-semibold text-muted">
    <span>Company</span><span>CIN</span><span>State</span><span>Incorporated</span><span>Status</span><span className="text-right">Paid-up capital</span><span />
  </div>
);
