import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import type { Status } from '../search';
import { CompanyPage } from './CompanyPage';
import { byCin, companies, search, states, statuses } from './data';
import { Results } from './Results';
import { HOME, hrefFor, MAX_QUERY, useRoute } from './url';

const EXAMPLES = [
  { label: 'Company name', q: 'Manthan Logistics' },
  { label: 'Previous name', q: 'Everline Foods Pvt Ltd' },
  { label: 'CIN', q: 'U16488TG1997PTC100685' },
  { label: 'Misspelling', q: 'Qillon Agro India' },
];

function Select({ label, value, options, all, onChange }: { label: string; value: string; options: string[]; all: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col rounded-xl border border-line bg-white px-3 pt-1.5 text-left sm:flex-row sm:items-center sm:gap-2 sm:pt-0">
      <span className="text-xs font-semibold text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full min-w-0 bg-transparent text-base font-medium sm:h-11 sm:w-auto sm:text-sm">
        <option value="">{all}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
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
    document.title = company ? `${company.name} · Company Search` : 'Company Search · FileSure assignment prototype';
  }, [company]);

  const open = (cin: string) => go({ ...route, company: cin }, 'push');
  const clearFilters = () => go({ ...route, state: '', status: '' });

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-4">
          <a href={hrefFor(HOME)} onClick={(e) => { e.preventDefault(); go(HOME, 'push'); }} className="font-serif text-lg font-semibold whitespace-nowrap">
            FileSure <span className="font-sans text-sm font-normal text-teal-200 max-[419px]:hidden">Company Search</span>
          </a>
          <span className="rounded-full border border-white/25 px-3 py-1 text-center text-[11px] text-white/80"><span className="max-sm:hidden">Assignment prototype · </span><span className="sm:hidden">Prototype · </span>fictional data</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-16">
        {route.company ? (
          <div className="pt-6">
            {company
              ? <CompanyPage company={company} onOpen={open} onBack={() => go({ ...route, company: '' }, 'push')} />
              : (
                <div className="py-16 text-center">
                  <h1 className="font-serif text-2xl font-semibold">We could not find that record</h1>
                  <button type="button" onClick={() => go(HOME, 'push')} className="mt-4 font-semibold text-brand underline">Go to search</button>
                </div>
              )}
          </div>
        ) : (
          <>
            <section className={active ? 'pt-6 pb-4' : 'pt-14 pb-8 text-center sm:pt-24'}>
              <h1 className={active ? 'sr-only' : 'mx-auto max-w-2xl font-serif text-4xl leading-tight font-semibold sm:text-5xl'}>
                Find the right company, not just a similar name.
              </h1>
              {!active && <p className="mx-auto mt-4 max-w-xl text-muted">Search by registered name, previous name or CIN. Small spelling mistakes are fine.</p>}

              <form role="search" className={active ? '' : 'mt-8'} onSubmit={(e) => { e.preventDefault(); if (!route.q.trim()) input.current?.focus(); else input.current?.blur(); }}>
                <div className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2 shadow-xl shadow-ink/5 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
                  <input ref={input} type="search" value={route.q} maxLength={MAX_QUERY} autoComplete="off" spellCheck={false}
                    aria-label="Search by company name, previous name or CIN"
                    placeholder="Name, old name or CIN"
                    onChange={(e) => go({ ...route, q: e.target.value, all: false })}
                    className="h-12 min-w-0 flex-1 bg-transparent px-3 text-base outline-none sm:text-lg" />
                  {route.q && (
                    <button type="button" aria-label="Clear search" onClick={() => { go({ ...route, q: '' }); input.current?.focus(); }}
                      className="size-10 shrink-0 rounded-lg text-xl text-muted hover:bg-paper">×</button>
                  )}
                  <button type="submit" aria-label="Search" className="flex h-12 min-w-12 shrink-0 items-center justify-center rounded-xl bg-ink text-sm font-semibold text-white hover:bg-brand sm:px-7">
                    <svg viewBox="0 0 24 24" className="size-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" strokeLinecap="round" /></svg>
                    <span className="max-sm:hidden">Search</span>
                  </button>
                </div>
              </form>

              <div className={`mt-3 grid grid-cols-2 gap-2 sm:flex ${active ? '' : 'sm:justify-center'}`}>
                <Select label="State" all="All states" value={route.state} options={states} onChange={(state) => go({ ...route, state })} />
                <Select label="Status" all="All statuses" value={route.status} options={statuses} onChange={(s) => go({ ...route, status: s as Status | '' })} />
                {filtered && <button type="button" onClick={clearFilters} className="col-span-2 min-h-11 px-2 text-sm font-semibold text-brand hover:underline">Clear filters</button>}
              </div>
            </section>

            {result ? (
              <Results listKey={`${query}|${route.state}|${route.status}`} result={result} filtered={filtered} onOpen={open} onClearFilters={clearFilters} />
            ) : (
              <section className="rise">
                <h2 className="text-center text-xs font-semibold tracking-wider text-muted uppercase">Try an example</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {EXAMPLES.map((x) => (
                    <li key={x.label}>
                      <button type="button" onClick={() => go({ ...route, q: x.q }, 'push')}
                        className="w-full rounded-xl border border-line bg-white px-4 py-3 text-left transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
                        <span className="block text-xs font-semibold text-muted">{x.label}</span>
                        <span className="block font-medium break-all">{x.q}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-8 text-center text-sm text-muted">
                  {companies.length} companies · {states.length} states ·{' '}
                  <button type="button" onClick={() => go({ ...route, all: true }, 'push')} className="min-h-8 font-semibold text-brand underline">Browse all</button>
                </p>
              </section>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-line px-4 py-6 text-center text-xs text-muted">
        Built as a hiring assignment. Not an official FileSure service or government register. All company data is fictional.
      </footer>
    </div>
  );
}
