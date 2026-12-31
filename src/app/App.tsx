import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import type { Status } from '../search';
import { CompanyPage } from './CompanyPage';
import { ArrowIcon, ChevronIcon, CloseIcon, Mark, SearchIcon } from './Icons';
import { StatusBadge } from './Record';
import { byCin, companies, search, states, statuses } from './data';
import { Results } from './Results';
import { Screen } from './States';
import { HOME, hrefFor, MAX_QUERY, useRoute } from './url';

const EXAMPLES = [
  { label: 'By name', q: 'Manthan Logistics' },
  { label: 'By previous name', q: 'Everline Foods Pvt Ltd' },
  { label: 'By CIN', q: 'U16488TG1997PTC100685' },
  { label: 'With a typo', q: 'Qillon Agro India' },
];

/** Two real records that share a name, state and status: the reason this search never guesses. */
const TWINS = ['U16488TG1997PTC100685', 'U98736TG2000PTC157129'].map((cin) => byCin.get(cin)!);

function Twins({ onSearch }: { onSearch: () => void }) {
  return (
    <aside aria-labelledby="twins" className="hidden self-start border-t-2 border-ink lg:block">
      <h2 id="twins" className="py-3 font-display text-lg font-bold">Same name, two companies</h2>
      <div className="grid grid-cols-2 divide-x divide-rule border-y border-rule bg-white">
        {TWINS.map((c) => (
          <div key={c.cin} className="p-5">
            <p className="font-display text-xl leading-tight font-semibold">{c.name}</p>
            <p className="mt-4 text-sm text-muted">{c.state}, incorporated</p>
            <p className="font-display text-5xl font-bold tracking-tight text-cobalt">{c.incorporated.slice(0, 4)}</p>
            <p className="mt-4 font-mono text-[11px] break-all text-muted">{c.cin}</p>
            <div className="mt-2"><StatusBadge status={c.status} /></div>
          </div>
        ))}
      </div>
      <button type="button" onClick={onSearch} className="group flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left text-sm font-semibold hover:text-cobalt">
        See how the search handles them <ArrowIcon className="size-4 transition-transform group-hover:translate-x-1" />
      </button>
    </aside>
  );
}

function Select({ label, value, options, all, onChange }: { label: string; value: string; options: string[]; all: string; onChange: (v: string) => void }) {
  return (
    <label className={`relative flex min-w-0 flex-col border-b-2 transition-colors sm:flex-row sm:items-center sm:gap-2 ${value ? 'border-cobalt text-cobalt-deep' : 'border-rule hover:border-ink'}`}>
      <span className="pt-1 text-xs text-muted sm:pt-0 sm:text-sm">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-full min-w-0 cursor-pointer appearance-none bg-transparent pr-7 text-base font-semibold sm:w-auto sm:text-sm">
        <option value="">{all}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      <ChevronIcon className="pointer-events-none absolute right-0 bottom-3 size-4" />
    </label>
  );
}

export function App() {
  const [route, go] = useRoute();
  const input = useRef<HTMLInputElement>(null);
  const query = useDeferredValue(route.q);
  const filtered = !!(route.state || route.status);
  const active = !!query.trim() || filtered || route.all;
  const company = byCin.get(route.company);
  const result = useMemo(
    () => (active ? search(query, { state: route.state || undefined, status: route.status || undefined }) : null),
    [active, query, route.state, route.status],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    document.title = company ? `${company.name} · FileSure Company Search` : 'FileSure Company Search';
  }, [company]);

  const open = (cin: string) => go({ ...route, company: cin }, 'push');
  const clearFilters = () => go({ ...route, state: '', status: '' });

  const wrap = 'mx-auto w-full max-w-[78rem] px-5 sm:px-8';
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-rule">
        <div className={`${wrap} flex h-16 items-center justify-between gap-3`}>
          <a href={hrefFor(HOME)} onClick={(e) => { e.preventDefault(); go(HOME, 'push'); }} className="flex min-h-11 items-center gap-2.5">
            <Mark />
            <span className="font-display text-xl font-bold tracking-tight">FileSure</span>
            <span className="border-l border-rule pl-2.5 text-sm text-muted">Company Search</span>
          </a>
          {!company && <span className="hidden text-sm text-muted md:block">Press <kbd className="mx-1 border border-rule bg-white px-2 py-0.5 font-mono text-xs">/</kbd> to search</span>}
        </div>
      </header>

      <main className={`${wrap} flex-1 pb-24`}>
        {route.company ? (
          <div className="pt-6">
            {company
              ? <CompanyPage company={company} onOpen={open} onBack={() => go({ ...route, company: '' }, 'push')} />
              : (
                <div className="-mx-5 sm:-mx-8"><Screen title="We could not find that record">
                  <p className="mt-4 text-muted">The link may be incomplete or mistyped.</p>
                  <button type="button" onClick={() => go(HOME, 'push')} className="mt-8 min-h-11 bg-ink px-6 text-sm font-semibold text-paper hover:bg-cobalt">Go to search</button>
                </Screen></div>
              )}
          </div>
        ) : (
          <>
            <section className={active ? 'pt-8 pb-8' : 'grid gap-x-16 pt-12 pb-14 sm:pt-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'}>
              <h1 className={active ? 'sr-only' : 'font-display text-[2.75rem] leading-[0.98] font-bold tracking-[-0.035em] sm:text-6xl lg:col-span-2 lg:mb-10 xl:text-[5.25rem]'}>
                Find the right company, <span className="xl:block">not just a similar name.</span>
              </h1>
              <div className="min-w-0">
                {!active && <p className="mt-6 max-w-xl text-lg text-muted lg:mt-0">Search {companies.length} companies by registered name, previous name or CIN. Small spelling mistakes are fine.</p>}

                <form role="search" className={active ? '' : 'mt-9'} onSubmit={(e) => { e.preventDefault(); if (!route.q.trim()) input.current?.focus(); else input.current?.blur(); }}>
                  <div className={`flex items-center border-2 border-ink bg-white transition-shadow focus-within:border-cobalt focus-within:shadow-[0_0_0_4px_var(--color-wash),0_18px_40px_-20px_rgb(28_29_32/0.35)] ${active ? '' : 'shadow-[0_18px_40px_-24px_rgb(28_29_32/0.35)]'}`}>
                    <SearchIcon className="ml-4 size-5 text-muted max-sm:hidden" />
                    <input ref={input} type="search" value={route.q} maxLength={MAX_QUERY} autoComplete="off" spellCheck={false}
                      aria-label="Search by company name, previous name or CIN"
                      placeholder="Name, old name or CIN"
                      onChange={(e) => go({ ...route, q: e.target.value, all: false })}
                      className={`min-w-0 flex-1 bg-transparent px-4 text-base font-medium outline-none sm:text-xl ${active ? 'h-14' : 'h-16 sm:h-[4.5rem]'}`} />
                    {route.q && (
                      <button type="button" aria-label="Clear search" onClick={() => { go({ ...route, q: '' }); input.current?.focus(); }}
                        className="grid size-11 shrink-0 place-items-center text-muted hover:text-ink"><CloseIcon className="size-4" /></button>
                    )}
                    <button type="submit" aria-label="Search" className="flex shrink-0 items-center justify-center self-stretch bg-cobalt px-4 font-semibold text-white transition-colors hover:bg-cobalt-deep sm:px-8">
                      <SearchIcon className="sm:hidden" /><span className="max-sm:hidden">Search</span>
                    </button>
                  </div>
                </form>

                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:gap-x-8">
                  <Select label="State" all="All states" value={route.state} options={states} onChange={(state) => go({ ...route, state })} />
                  <Select label="Status" all="All statuses" value={route.status} options={statuses} onChange={(s) => go({ ...route, status: s as Status | '' })} />
                  {filtered && <button type="button" onClick={clearFilters} className="col-span-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-cobalt hover:underline"><CloseIcon className="size-3.5" />Clear filters</button>}
                </div>
              </div>
              {!active && <Twins onSearch={() => go({ ...route, q: 'manthan logistics telangana' }, 'push')} />}
            </section>

            {result ? (
              <Results listKey={`${query}|${route.state}|${route.status}`} result={result} filtered={filtered} onOpen={open} onClearFilters={clearFilters} />
            ) : (
              <section aria-labelledby="examples" className="border-t-2 border-ink">
                <div className="flex flex-wrap items-baseline justify-between gap-2 py-4">
                  <h2 id="examples" className="font-display text-lg font-bold">Try a search</h2>
                  <button type="button" onClick={() => go({ ...route, all: true }, 'push')} className="min-h-9 text-sm font-semibold text-cobalt hover:underline">Browse all {companies.length} companies</button>
                </div>
                <ul className="grid border-t border-rule sm:grid-cols-2 xl:grid-cols-4">
                  {EXAMPLES.map((x) => (
                    <li key={x.label} className="border-b border-rule xl:border-r xl:last:border-r-0">
                      <button type="button" onClick={() => go({ ...route, q: x.q }, 'push')} className="group flex w-full items-center justify-between gap-3 px-3 py-5 text-left transition-colors hover:bg-white">
                        <span className="min-w-0">
                          <span className="block text-sm text-muted">{x.label}</span>
                          <span className="mt-1 block font-semibold break-all group-hover:text-cobalt">{x.q}</span>
                        </span>
                        <ArrowIcon className="size-4 text-muted transition group-hover:translate-x-1 group-hover:text-cobalt" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-rule">
        <p className={`${wrap} py-6 text-sm text-muted`}>Demonstration dataset · All company records are fictional.</p>
      </footer>
    </div>
  );
}
