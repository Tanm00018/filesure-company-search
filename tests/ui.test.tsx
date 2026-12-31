// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { ErrorBoundary } from '../src/app/States';

beforeEach(() => window.history.replaceState(null, '', '/'));
afterEach(cleanup);

const open = (url: string) => { window.history.replaceState(null, '', url); render(<App />); };
const query = (q: string, extra = '') => open(`/?q=${encodeURIComponent(q)}${extra}`);
const heading = (name: RegExp) => screen.getByRole('heading', { name });
const cards = () => screen.queryAllByRole('article');

describe('interface', () => {
  it('starts on a landing page with no results', () => {
    open('/');
    heading(/find the right company/i);
    expect(cards()).toHaveLength(0);
  });
  it('searches as the user types and records it in the address', async () => {
    open('/');
    await userEvent.type(screen.getByRole('searchbox'), 'Everline Foods Pvt Ltd');
    heading(/match on a previous name/i);
    expect(window.location.search).toContain('q=Everline');
  });
  it('shows every company field on a match', () => {
    query('U16488TG1997PTC100685');
    heading(/exact cin match/i);
    const card = within(cards()[0]!);
    for (const text of ['U16488TG1997PTC100685', 'Telangana', '23 Oct 1997', '₹4,29,00,000', 'Harbourly Electricals Private Limited', 'Active']) card.getByText(text);
  });
  it('presents ambiguity without picking a winner', () => {
    query('manthan logistics telangana');
    heading(/2 companies could be the one/i);
    expect(screen.queryByText(/match found/i)).toBeNull();
    expect(cards()).toHaveLength(2);
  });
  it('presents a misspelling as a suggestion', () => {
    query('Evreline Foods');
    heading(/did you mean this company/i);
  });
  it('warns about similar names beside a match', () => {
    query('Manthan Infra Limited');
    heading(/match found/i);
    heading(/similar names exist/i);
  });
  it.each(['Tata Motors', '!!!', '😀', 'कंपनी', '<script>alert(1)</script>', 'x'.repeat(5000)])('handles %s safely', (q) => {
    query(q);
    expect(cards()).toHaveLength(0);
    screen.getByRole('heading', { name: /no company found|tell us a little more/i });
    expect((screen.getByRole('searchbox') as HTMLInputElement).value.length).toBeLessThanOrEqual(120);
  });
  it('treats a blank search as the landing page', () => {
    query('    ');
    heading(/find the right company/i);
  });
  it('filters, reports hidden matches and clears', async () => {
    query('Udayan Healthcare Limited', '&state=Delhi');
    heading(/4 matching companies are hidden/i);
    expect(cards()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    heading(/could be the one/i);
    expect(window.location.search).not.toContain('state');
  });
  it('applies the status dropdown', async () => {
    query('manthan logistics');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Amalgamated');
    expect(cards().length).toBeGreaterThan(0);
    for (const c of cards()) within(c).getByText('Amalgamated');
  });
  it('ignores invalid filter values in the address', () => {
    query('manthan logistics', '&state=Narnia&status=Gone');
    expect(cards().length).toBeGreaterThan(0);
  });
  it('pages long lists', async () => {
    open('/?all=1');
    expect(cards()).toHaveLength(20);
    await userEvent.click(screen.getByRole('button', { name: /show more/i }));
    expect(cards()).toHaveLength(40);
  });
  it('opens a record with its look-alikes and returns to the search', async () => {
    query('U16488TG1997PTC100685');
    await userEvent.click(screen.getByRole('button', { name: /view record/i }));
    heading(/similarly named companies \(6\)/i);
    await userEvent.click(screen.getByRole('button', { name: /back to search/i }));
    heading(/exact cin match/i);
  });
  it('explains why a look-alike is similar and what differs', () => {
    open('/?company=U16488TG1997PTC100685');
    const twin = within(screen.getByRole('group', { name: /comparison with U98736TG2000PTC157129/i }));
    twin.getByText(/identical registered name/i);
    const row = (g: typeof twin, name: RegExp) => g.getByRole('row', { name }).textContent;
    expect(row(twin, /^State, same/)).toBe('State, sameTelanganaTelangana');
    expect(row(twin, /^Incorporated, differs/)).toContain('5 Dec 200023 Oct 1997');
    const plc = within(screen.getByRole('group', { name: /comparison with U10105KL2018PLC137675/i }));
    expect(row(plc, /^Legal suffix, differs/)).toContain('LimitedPrivate Limited');
  });
  it('breaks a CIN into its parts', () => {
    open('/?company=U16488TG1997PTC100685');
    const parts = within(screen.getByRole('region', { name: 'How to read this CIN' }));
    for (const text of ['16488', 'TG', '1997', 'Private company', '100685']) parts.getByText(text);
  });
  it('keeps only the dataset notice in header and footer', () => {
    open('/');
    screen.getByText('Demonstration dataset · All company records are fictional.');
    expect(document.body.textContent).not.toMatch(/assignment|prototype|hiring/i);
  });
  it('shows a recovery screen when rendering fails', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = (): never => { throw new Error('boom'); };
    render(<ErrorBoundary><Broken /></ErrorBoundary>);
    screen.getByRole('button', { name: 'Reload page' });
    log.mockRestore();
  });
  it('does not claim identical names differ by suffix', () => {
    query('manthan logistics karnataka');
    expect(screen.queryByText(/differ only by/i)).toBeNull();
    screen.getByText(/4 have the identical registered name/i);
  });
  it('keeps the same live region while the search changes', async () => {
    query('manthan');
    const status = screen.getByRole('status');
    await userEvent.type(screen.getByRole('searchbox'), ' logistics');
    expect(screen.getByRole('status')).toBe(status);
  });
  it('handles an unknown record link', () => {
    open('/?company=nope');
    heading(/could not find that record/i);
  });
});
