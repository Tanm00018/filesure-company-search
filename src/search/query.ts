import { words } from './normalize';
import { editDistance } from './words';
import type { Status } from './types';

const STATUS_PHRASES: [string, Status][] = [
  ['under liquidation', 'Under Liquidation'], ['strike off', 'Strike Off'], ['struck off', 'Strike Off'],
  ['amalgamated', 'Amalgamated'], ['active', 'Active'],
];
/** Short codes are only read as states when they are the last word. */
const STATE_CODES: Record<string, string> = {
  dl: 'Delhi', gj: 'Gujarat', ka: 'Karnataka', kl: 'Kerala', mh: 'Maharashtra', rj: 'Rajasthan',
  tn: 'Tamil Nadu', tg: 'Telangana', up: 'Uttar Pradesh', wb: 'West Bengal',
};

export function parseQuery(raw: string, states: string[]) {
  const tokens = words(raw);
  let state: string | undefined;
  let status: Status | undefined;

  const take = (phrase: string[], typos: number): boolean => {
    for (let i = 0; i + phrase.length <= tokens.length; i++) {
      const slice = tokens.slice(i, i + phrase.length).join(' ');
      if (editDistance(slice, phrase.join(' ')) <= typos) {
        tokens.splice(i, phrase.length);
        return true;
      }
    }
    return false;
  };

  for (const s of states) {
    const phrase = words(s);
    if (take(phrase, s.length >= 7 ? 1 : 0)) { state = s; break; }
  }
  for (const [phrase, value] of STATUS_PHRASES) {
    if (take(phrase.split(' '), 0)) { status = value; break; }
  }
  const last = tokens.at(-1);
  if (!state && tokens.length > 1 && last && Object.hasOwn(STATE_CODES, last)) {
    state = STATE_CODES[last];
    tokens.pop();
  }
  return { tokens, state, status };
}
