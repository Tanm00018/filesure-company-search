import { useState } from 'react';
import { Tier, type Hit, type SearchResult } from '../search';
import { sharedNameNote, similarNamesNote } from './compare';
import { lookalikes } from './data';
import { RecordCard } from './Record';

const PAGE = 20;

interface Props {
  /** Changes with each search so that paging starts again. */
  listKey: string;
  result: SearchResult;
  filtered: boolean;
  onOpen: (cin: string) => void;
  onClearFilters: () => void;
}

const TONE = {
  good: 'border-brand/30 bg-brand-soft',
  warn: 'border-amber-300 bg-amber-50',
  info: 'border-sky-200 bg-sky-50',
  plain: 'border-line bg-white',
};

const Banner = ({ tone, title, children }: { tone: keyof typeof TONE; title: string; children?: React.ReactNode }) => (
  <div className={`rounded-xl border px-4 py-3 ${TONE[tone]}`}>
    <h2 className="font-semibold">{title}</h2>
    {children && <div className="mt-0.5 text-sm text-muted">{children}</div>}
  </div>
);

const plural = (n: number) => `${n} ${n === 1 ? 'company' : 'companies'}`;

/** Splits hits into the ones the headline is about and the weaker rest. */
function split({ outcome, hits, bestMatch }: SearchResult): [Hit[], Hit[]] {
  let lead: (h: Hit) => boolean = () => true;
  if (outcome === 'match') lead = (h) => h.company === bestMatch;
  else if (outcome === 'ambiguous' || outcome === 'suggestion') {
    const top = hits[0]?.tier ?? Tier.Cin;
    const limit = top <= Tier.ExactOldName ? Tier.ExactOldName : top <= Tier.CorrectedOldName ? Tier.CorrectedOldName : top;
    lead = (h) => h.tier <= limit;
  }
  return [hits.filter(lead), hits.filter((h) => !lead(h))];
}

function Headline({ result, lead }: { result: SearchResult; lead: Hit[] }) {
  const count = lead.length;
  const { outcome, hits, bestMatch, understood } = result;
  const first = hits[0];
  if (outcome === 'match' && bestMatch) {
    const similar = lookalikes(bestMatch).length;
    return (
      <>
        <Banner tone="good" title={first?.matchedOn === 'cin' ? 'Exact CIN match' : first?.matchedOn === 'oldName' ? 'Match on a previous name' : 'Match found'}>
          Check the CIN before relying on this record.
        </Banner>
        {similar > 0 && first?.matchedOn !== 'cin' && (
          <Banner tone="warn" title={`Similar names exist: ${plural(similar)}`}>
            {similarNamesNote(bestMatch)} Open the record to compare them.
          </Banner>
        )}
      </>
    );
  }
  if (outcome === 'ambiguous') {
    const corrected = first && first.tier > Tier.ExactOldName;
    return (
      <Banner tone="warn" title={corrected ? `Did you mean one of these ${plural(count)}?` : `${plural(count)} could be the one you mean`}>
        We have not picked one. {sharedNameNote(lead.map((h) => h.company))}Compare state, incorporation date, status and CIN.
      </Banner>
    );
  }
  if (outcome === 'suggestion') {
    if (first?.matchedOn === 'cin') {
      return <Banner tone="info" title="No company has this exact CIN">The record below differs by one character. Please check the number.</Banner>;
    }
    return first?.corrections.length
      ? <Banner tone="info" title="Did you mean this company?">Your spelling differs from the registered name, so this is a suggestion and not a confirmed match.</Banner>
      : <Banner tone="info" title="Possible company, not a confirmed match">Something in your search or filters does not fully agree with this record.</Banner>;
  }
  if (outcome === 'browse') return <Banner tone="plain" title="Browsing companies">Type a name or CIN to narrow this list.</Banner>;
  return (
    <Banner tone="plain" title={understood.name && /^[UL]?\d/.test(understood.name) ? 'Partial CIN' : 'Partial matches'}>
      These contain what you typed. Add more of the name, a state or the CIN to narrow it.
    </Banner>
  );
}

function List({ hits, highlight, onOpen }: { hits: Hit[]; highlight?: boolean; onOpen: (cin: string) => void }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <ul className="space-y-3">
        {hits.slice(0, shown).map((h) => (
          <li key={h.company.cin}><RecordCard company={h.company} hit={h} highlight={highlight} onOpen={onOpen} /></li>
        ))}
      </ul>
      {hits.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)}
          className="w-full rounded-xl border border-line bg-white py-3 text-sm font-semibold hover:border-brand">
          Show more ({hits.length - shown} remaining)
        </button>
      )}
    </>
  );
}

export function Results({ listKey, result, filtered, onOpen, onClearFilters }: Props) {
  const { outcome, hits, notices, understood } = result;
  const [lead, rest] = split(result);
  const hidden = notices.find((n) => n.kind === 'hidden-by-filters');
  const fallback = notices.find((n) => n.kind === 'hint-not-applied');
  const general = notices.some((n) => n.kind === 'query-too-general');

  return (
    <div className="space-y-3">
      <p role="status" className="text-sm text-muted">
        {hits.length === 0 ? 'No results' : `${plural(hits.length)} shown${filtered ? ' with filters applied' : ''}`}
        {(understood.state || understood.status) && ` · Read from your search: ${[understood.state, understood.status].filter(Boolean).join(', ')}`}
      </p>

      {hidden && (
        <Banner tone="warn" title={`${hidden.count} matching ${hidden.count === 1 ? 'company is' : 'companies are'} hidden by your filters`}>
          <button type="button" onClick={onClearFilters} className="min-h-8 font-semibold text-brand underline">Clear filters to see everything</button>
        </Banner>
      )}
      {fallback && (
        <Banner tone="warn" title={`No company by that name is ${[fallback.state && `in ${fallback.state}`, fallback.status && `marked ${fallback.status}`].filter(Boolean).join(' and ')}`}>
          Showing companies with a matching name that do not meet that condition.
        </Banner>
      )}

      {outcome === 'none' ? (
        <div className="rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
          <h2 className="font-serif text-2xl font-semibold">{general ? 'Tell us a little more' : 'No company found'}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {general
              ? 'Enter at least three letters of the distinctive part of a name, in English letters, or a CIN. Words like “India” or “Limited” alone are too broad.'
              : 'We do not show loose look-alikes. Check the spelling, try fewer words or a previous name, or enter the CIN. Cities and years are not searched.'}
          </p>
          {filtered && <button type="button" onClick={onClearFilters} className="mt-4 min-h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-white">Clear filters</button>}
        </div>
      ) : (
        <>
          <Headline result={result} lead={lead} />
          <List key={`lead ${listKey}`} hits={lead} highlight={outcome === 'match'} onOpen={onOpen} />
          {rest.length > 0 && (
            <section className="space-y-3 pt-5">
              <h2 className="text-sm font-semibold text-muted">Other related names ({rest.length}), weaker matches</h2>
              <List key={`rest ${listKey}`} hits={rest} onOpen={onOpen} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
