import { useState } from 'react';
import { Tier, type Hit, type SearchResult } from '../search';
import { sharedNameNote, similarNamesNote } from './compare';
import { lookalikes } from './data';
import { AlertIcon, CheckIcon, ForkIcon, HistoryIcon, SearchIcon } from './Icons';
import { RecordRow, RegisterHead } from './Record';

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
  good: ['bg-cobalt text-white', CheckIcon],
  warn: ['bg-[#f6e7c4] text-amber', ForkIcon],
  info: ['bg-wash text-cobalt', SearchIcon],
  note: ['bg-[#f6e7c4] text-amber', AlertIcon],
  plain: ['bg-sand text-ink', HistoryIcon],
} as const;

/** What happened, said before the records: an icon tile, a headline and one line of guidance. */
function Banner({ tone, title, children, small }: { tone: keyof typeof TONE; title: string; children?: React.ReactNode; small?: boolean }) {
  const [style, Icon] = TONE[tone];
  return (
    <div className="flex items-start gap-4">
      <span className={`grid shrink-0 place-items-center ${small ? 'size-8' : 'size-11'} ${style}`}><Icon className={small ? 'size-4' : 'size-6'} /></span>
      <div className="min-w-0">
        <h2 className={`font-display font-bold tracking-tight ${small ? 'pt-1 text-base' : 'text-2xl sm:text-3xl'}`}>{title}</h2>
        {children && <div className="mt-1 max-w-2xl text-[15px] text-muted">{children}</div>}
      </div>
    </div>
  );
}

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

/** Says which fields actually separate the candidates, so the eye knows where to look. */
function spread(lead: Hit[]): string {
  const values = (f: (h: Hit) => string) => new Set(lead.map(f));
  const states = values((h) => h.company.state);
  const years = [...values((h) => h.company.incorporated.slice(0, 4))].sort();
  const where = states.size === 1 ? `All are in ${[...states][0]}` : `They are registered in ${states.size} states`;
  return years.length === 1 ? `${where}, incorporated in ${years[0]}.` : `${where}, incorporated between ${years[0]} and ${years.at(-1)}.`;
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
          <Banner small tone="note" title={`Similar names exist: ${plural(similar)}`}>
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
        We have not picked one. {sharedNameNote(lead.map((h) => h.company))}{spread(lead)} Compare the CIN before you choose.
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
    <div>
      <RegisterHead />
      <ul className="settle max-xl:border-t max-xl:border-ink">
        {hits.slice(0, shown).map((h) => (
          <li key={h.company.cin}><RecordRow company={h.company} hit={h} highlight={highlight} onOpen={onOpen} /></li>
        ))}
      </ul>
      {hits.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)}
          className="mt-5 w-full border border-ink py-3 text-sm font-semibold transition-colors hover:bg-ink hover:text-paper">
          Show more ({hits.length - shown} remaining)
        </button>
      )}
    </div>
  );
}

export function Results({ listKey, result, filtered, onOpen, onClearFilters }: Props) {
  const { outcome, hits, notices, understood } = result;
  const [lead, rest] = split(result);
  const hidden = notices.find((n) => n.kind === 'hidden-by-filters');
  const fallback = notices.find((n) => n.kind === 'hint-not-applied');
  const general = notices.some((n) => n.kind === 'query-too-general');

  return (
    <div className="space-y-7">
      <p role="status" className="border-t border-rule pt-4 text-sm text-muted">
        {hits.length === 0 ? 'No results' : `${plural(hits.length)} shown${filtered ? ' with filters applied' : ''}`}
        {(understood.state || understood.status) && `. Read from your search: ${[understood.state, understood.status].filter(Boolean).join(', ')}`}
      </p>

      {hidden && (
        <Banner small tone="note" title={`${hidden.count} matching ${hidden.count === 1 ? 'company is' : 'companies are'} hidden by your filters`}>
          <button type="button" onClick={onClearFilters} className="min-h-8 font-semibold text-cobalt underline underline-offset-4">Clear filters to see everything</button>
        </Banner>
      )}
      {fallback && (
        <Banner small tone="note" title={`No company by that name is ${[fallback.state && `in ${fallback.state}`, fallback.status && `marked ${fallback.status}`].filter(Boolean).join(' and ')}`}>
          Showing companies with a matching name that do not meet that condition.
        </Banner>
      )}

      {outcome === 'none' ? (
        <div className="settle grid gap-8 border-y border-ink py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:py-16">
          <div>
            <h2 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">{general ? 'Tell us a little more' : 'No company found'}</h2>
            <p className="mt-4 max-w-lg text-muted">
              {general
                ? 'Enter at least three letters of the distinctive part of a name, in English letters, or a CIN. Words like “India” or “Limited” alone are too broad.'
                : 'We do not show loose look-alikes, because a wrong company is worse than none.'}
            </p>
            {filtered && <button type="button" onClick={onClearFilters} className="mt-6 min-h-11 bg-ink px-5 text-sm font-semibold text-paper hover:bg-cobalt">Clear filters</button>}
          </div>
          <ul className="divide-y divide-rule border-y border-rule text-[15px]">
            {['Check the spelling of the brand word', 'Use fewer words', 'Try a previous name', 'Enter the CIN', 'Leave out cities and years'].map((tip) => <li key={tip} className="py-2.5">{tip}</li>)}
          </ul>
        </div>
      ) : (
        <>
          <Headline result={result} lead={lead} />
          <List key={`lead ${listKey}`} hits={lead} highlight={outcome === 'match'} onOpen={onOpen} />
          {rest.length > 0 && (
            <section className="space-y-4 pt-8">
              <h2 className="font-display text-xl font-bold">Other related names ({rest.length}), weaker matches</h2>
              <List key={`rest ${listKey}`} hits={rest} onOpen={onOpen} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
