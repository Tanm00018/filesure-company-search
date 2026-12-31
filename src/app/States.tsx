import { Component, type ReactNode } from 'react';

/* Shared by the loading, failure and missing-record screens. Keep free of data imports. */
export function Screen({ title, children, busy }: { title: string; children?: ReactNode; busy?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[78rem] px-5 py-24 sm:px-8" role={busy ? 'status' : undefined}>
      <h1 className="max-w-2xl font-display text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1>
      {busy && <div className="mt-8 h-0.5 w-64 max-w-full overflow-hidden bg-rule"><div className="sweep h-full w-1/3 bg-cobalt" /></div>}
      {children}
    </div>
  );
}

export const Failure = () => (
  <main role="alert">
    <Screen title="The search could not load">
      <p className="mt-4 max-w-lg text-muted">Check your connection and reload the page. Your search is kept in the address bar.</p>
      <button type="button" onClick={() => window.location.reload()} className="mt-8 min-h-11 bg-ink px-6 text-sm font-semibold text-paper hover:bg-cobalt">Reload page</button>
    </Screen>
  </main>
);

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Failure /> : this.props.children; }
}
