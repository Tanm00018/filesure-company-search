import { useCallback, useEffect, useState } from 'react';
import type { Status } from '../search';
import { states, statuses } from './data';

export const MAX_QUERY = 120;

export interface Route { q: string; state: string; status: Status | ''; company: string; all: boolean }

export const HOME: Route = { q: '', state: '', status: '', company: '', all: false };

/** The address bar is user input: ignore values we do not recognise. */
function read(): Route {
  const p = new URLSearchParams(window.location.search);
  const state = p.get('state') ?? '';
  const status = (p.get('status') ?? '') as Status;
  return {
    q: (p.get('q') ?? '').slice(0, MAX_QUERY),
    state: states.includes(state) ? state : '',
    status: statuses.includes(status) ? status : '',
    company: p.get('company') ?? '',
    all: p.get('all') === '1',
  };
}

export function hrefFor(r: Route): string {
  const p = new URLSearchParams();
  if (r.q) p.set('q', r.q);
  if (r.state) p.set('state', r.state);
  if (r.status) p.set('status', r.status);
  if (r.company) p.set('company', r.company);
  if (r.all) p.set('all', '1');
  const s = p.toString();
  return s ? `?${s}` : window.location.pathname;
}

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onPop = () => setRoute(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  /** "replace" for typing and filtering, "push" for moving between pages. */
  const go = useCallback((next: Route, mode: 'push' | 'replace' = 'replace') => {
    window.history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', hrefFor(next));
    setRoute(next);
    if (mode === 'push') window.scrollTo?.(0, 0);
  }, []);
  return [route, go] as const;
}
