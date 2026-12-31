export type Status = 'Active' | 'Amalgamated' | 'Strike Off' | 'Under Liquidation';

export interface Company {
  cin: string;
  name: string;
  oldName: string | null;
  state: string;
  incorporated: string;
  status: Status;
  paidUpCapital: number;
}

export interface Filters {
  state?: string;
  status?: Status;
}

/** Lower number = stronger evidence. A weaker tier never outranks a stronger one. */
export enum Tier {
  Cin = 1,
  ExactCurrentName = 2,
  ExactOldName = 3,
  CorrectedCurrentName = 4,
  CorrectedOldName = 5,
  PartialCurrentName = 6,
  PartialOldName = 7,
  CinFragment = 8,
}

export interface Hit {
  company: Company;
  tier: Tier;
  matchedOn: 'cin' | 'name' | 'oldName';
  /** Words we read differently from what was typed. */
  corrections: { typed: string; readAs: string }[];
}

export type Outcome =
  | 'match'       // exactly one company has a claim to this query
  | 'ambiguous'   // several do; the user must choose
  | 'suggestion'  // one candidate, not certain (spelling, filters, or a qualifier disagrees)
  | 'partial'     // incomplete name; these contain what was typed
  | 'browse'      // no query, filters only
  | 'none';

export type Notice =
  | { kind: 'hint-not-applied'; state?: string; status?: Status } // nothing there; showing elsewhere
  | { kind: 'hidden-by-filters'; count: number }
  | { kind: 'query-too-general' };

export interface SearchResult {
  outcome: Outcome;
  /** Non-null only when outcome is 'match'. The UI must not invent one otherwise. */
  bestMatch: Company | null;
  hits: Hit[];
  notices: Notice[];
  understood: { name: string; state?: string; status?: Status };
}
