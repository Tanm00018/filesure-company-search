import { describe, expect, it } from 'vitest';
import { byCin, cins, companies, search } from './helpers';

const LONE_OLD = 'U91543WB1991PTC100411'; // Quillon Agro India, formerly Everline Foods
const RENAMED_FROM_UDAYAN = 'U86586MH2014PLC102740'; // Vasundhra Packaging, formerly Udayan Healthcare Limited

describe('data', () => {
  it('loads all 600 records', () => expect(companies).toHaveLength(600));
});

describe('CIN', () => {
  const cin = 'U16488TG1997PTC100685';
  it.each([cin, cin.toLowerCase(), 'U16488 TG 1997 PTC 100685'])('matches %s', (q) => {
    expect(search(q).bestMatch?.cin).toBe(cin);
  });
  it('never calls a mistyped number a match', () => {
    const r = search('U16488TG1997PTC100686');
    expect(r.outcome).toBe('suggestion');
    expect(r.bestMatch).toBeNull();
    expect(cins('U16488TG1997PTC100686')).toEqual([cin]);
  });
  it('treats fragments as partial', () => {
    for (const q of ['U16488TG', '100685']) {
      expect(search(q).outcome).toBe('partial');
      expect(cins(q)).toContain(cin);
    }
  });
  it('returns nothing for an unknown number', () => {
    expect(search('L99999ZZ2000PLC999999').outcome).toBe('none');
  });
});

describe('identical and near-identical names', () => {
  it('refuses to pick among companies sharing a name', () => {
    const r = search('Manthan Logistics Private Limited');
    expect(r.outcome).toBe('ambiguous');
    expect(r.bestMatch).toBeNull();
    expect(r.hits.filter((h) => h.tier === 2).length).toBeGreaterThanOrEqual(5);
  });
  it('stays ambiguous when name and state are both shared', () => {
    const r = search('manthan logistics telangana');
    expect(r.outcome).toBe('ambiguous');
    expect(r.hits.map((h) => h.company.cin).sort()).toEqual(['U16488TG1997PTC100685', 'U98736TG2000PTC157129']);
  });
  it('resolves with a state when that leaves one company', () => {
    expect(search('manthan logistics karnataka').bestMatch?.cin).toBe('U41667KA1994PTC104110');
    expect(search('Manthan Logistics, KA').bestMatch?.cin).toBe('U41667KA1994PTC104110');
  });
  it('a full legal name picks the public company but still lists the private ones', () => {
    const r = search('Yashodeep Agro Limited');
    expect(r.bestMatch?.cin).toBe('U54185TN2012PLC152745');
    expect(r.hits.length).toBeGreaterThan(1);
  });
  it('omitting the suffix keeps every variant in play', () => {
    expect(search('yashodeep agro').outcome).toBe('ambiguous');
  });
});

describe('old names', () => {
  it('finds a company by a former name nobody else uses', () => {
    const r = search('Everline Foods Pvt Ltd');
    expect(r.bestMatch?.cin).toBe(LONE_OLD);
    expect(r.hits[0]?.matchedOn).toBe('oldName');
  });
  it('lists current holders first, then the renamed company, and picks none', () => {
    const r = search('Udayan Healthcare Limited');
    expect(r.outcome).toBe('ambiguous');
    expect(r.hits[0]?.matchedOn).toBe('name');
    expect(r.hits.find((h) => h.company.cin === RENAMED_FROM_UDAYAN)?.matchedOn).toBe('oldName');
  });
  it('a state hint can point to the renamed company', () => {
    expect(search('udayan healthcare maharashtra').bestMatch?.cin).toBe(RENAMED_FROM_UDAYAN);
  });
});

describe('spelling and partial input', () => {
  it.each([
    'Qillon Agro India', 'Quilon Agro India', 'Quillon Agor India', 'quillonagro india',
  ])('%s is offered, not asserted', (q) => {
    const r = search(q);
    expect(r.bestMatch).toBeNull();
    expect(r.hits.map((h) => h.company.cin)).toContain(LONE_OLD);
  });
  it('explains what it corrected', () => {
    expect(search('Manthen Logistics').hits[0]?.corrections).toEqual([{ typed: 'manthen', readAs: 'manthan' }]);
  });
  it('handles spelling variants and split words', () => {
    expect(cins('wasundhra chemicals').length).toBeGreaterThan(1);
    expect(cins('blue peak software').length).toBeGreaterThan(1);
  });
  it('marks incomplete names as partial', () => {
    for (const q of ['manthan', 'manth logis', 'logistics']) {
      expect(search(q).outcome).toBe('partial');
      expect(search(q).bestMatch).toBeNull();
    }
  });
});

describe('should return nothing', () => {
  it.each([
    'Tata Motors', 'Reliance Industries', 'Infosys', 'xyzzy', 'aaaaaaa',
    'Everest Logistics',        // looks a bit like Everline
    'Manthan Exports',          // real brand, unknown sector
    'Sunrise Chemicals',        // unknown brand, real sector
    'Mantri Logistics',
    'Manthan Logistics Holdings', // an extra word we cannot account for
    'Girnar Girnar',
  ])('%s', (q) => {
    const r = search(q);
    expect(r.outcome).toBe('none');
    expect(r.hits).toEqual([]);
  });
  it.each(['pvt ltd', 'India Private Limited', 'ma', 'kerala', '!!!'])('%s is too general', (q) => {
    expect(search(q).outcome).toBe('none');
  });
});

describe('qualifiers, hints and filters', () => {
  it('does not match when the typed qualifiers contradict the only candidate', () => {
    const r = search('Everline Foods India Private Limited');
    expect(r.bestMatch).toBeNull();
  });
  it('says so when the typed state has no such company', () => {
    const r = search('Everline Foods Kerala');
    expect(r.notices[0]?.kind).toBe('hint-not-applied');
    expect(r.bestMatch).toBeNull();
    expect(r.hits.map((h) => h.company.cin)).toContain(LONE_OLD);
  });
  it('reads a status from the query', () => {
    const r = search('manthan logistics amalgamated');
    expect(r.hits.every((h) => h.company.status === 'Amalgamated')).toBe(true);
  });
  it('reports exact matches hidden by filters', () => {
    const r = search('U16488TG1997PTC100685', { state: 'Kerala' });
    expect(r.outcome).toBe('none');
    expect(r.notices).toEqual([{ kind: 'hidden-by-filters', count: 1 }]);
    const n = search('Manthan Logistics Private Limited', { state: 'Karnataka' });
    expect(n.notices[0]).toMatchObject({ kind: 'hidden-by-filters' });
    expect(n.bestMatch).toBeNull();
  });
  it('browses with filters alone', () => {
    const r = search('', { state: 'Delhi', status: 'Active' });
    expect(r.outcome).toBe('browse');
    expect(r.hits.every((h) => byCin(h.company.cin).state === 'Delhi' && h.company.status === 'Active')).toBe(true);
  });
});

describe('known misses: strict on purpose', () => {
  it.each([
    'Quillon Arco India',       // two mistakes in a four-letter word
    'Uillon Agro India',        // first letter missing
    'Manthan Logistics 1997',   // years are not understood
    'Manthan Logistics Hyderabad', // nor are cities
  ])('%s returns nothing', (q) => expect(search(q).outcome).toBe('none'));
});

describe('legal writing and filters', () => {
  it('ignores an "M/s" prefix', () => {
    expect(cins('M/s Manthan Trading')).toEqual(cins('Manthan Trading'));
    expect(cins('M/s Manthan Trading').length).toBeGreaterThan(0);
  });
  it('counts hidden old-name holders and withholds "match"', () => {
    const r = search('Udayan Healthcare Limited', { state: 'Delhi' });
    expect(r.bestMatch).toBeNull();
    expect(r.notices).toEqual([{ kind: 'hidden-by-filters', count: 4 }]);
  });
});

describe('unusual input', () => {
  it.each(['constructor', 'Manthan constructor', 'constructor logistics'])('%s is read as plain words', (q) => {
    expect(search(q).understood.name).toBe(q.toLowerCase());
    expect(search(q).outcome).toBe('none');
  });
  it.each(['U16488TG1997PTC100685.', 'CIN: U16488TG1997PTC100685', '(U16488TG1997PTC100685)', 'cin no match'])('pasted %s', (q) => {
    expect(search(q).bestMatch?.cin).toBe(q.includes('U1') ? 'U16488TG1997PTC100685' : undefined);
  });
});
