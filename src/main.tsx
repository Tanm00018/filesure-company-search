import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary, Failure, Screen } from './app/States';
import './app/styles.css';

const root = createRoot(document.getElementById('root')!);
root.render(<Screen busy title="Opening the company register" />);

// Loaded separately so that a failed download or a bad data file shows a message, not a blank page.
import('./app/App').then(
  ({ App }) => root.render(<StrictMode><ErrorBoundary><App /></ErrorBoundary></StrictMode>),
  () => root.render(<Failure />),
);
