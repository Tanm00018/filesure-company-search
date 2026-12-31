/* One family: 20px grid, 1.6 stroke, square-ish caps. */
const Svg = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <svg viewBox="0 0 20 20" className={`shrink-0 ${/(^| )size-/.test(className) ? '' : 'size-5'} ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
);
type P = { className?: string };
export const SearchIcon = (p: P) => <Svg {...p}><circle cx="8.5" cy="8.5" r="5.5" /><path d="m12.7 12.7 4.6 4.6M6 8.5A2.5 2.5 0 0 1 8.5 6" /></Svg>;
export const ArrowIcon = (p: P) => <Svg {...p}><path d="M3.5 10h12M11 5.500 15.5 10 11 14.5" /></Svg>;
export const BackIcon = (p: P) => <Svg {...p}><path d="M16.500 10h-12M9 5.500 4.500 10 9 14.500" /></Svg>;
export const CloseIcon = (p: P) => <Svg {...p}><path d="m5 5 10 10M15 5 5 15" /></Svg>;
export const ChevronIcon = (p: P) => <Svg {...p}><path d="m5.500 8 4.500 4.500L14.500 8" /></Svg>;
export const CopyIcon = (p: P) => <Svg {...p}><path d="M7 7h9.500v9.500H7zM13 7V3.500H3.500V13H7" /></Svg>;
export const CheckIcon = (p: P) => <Svg {...p}><path d="m4 10.500 4 4 8-9" /></Svg>;
export const ForkIcon = (p: P) => <Svg {...p}><path d="M10 17v-6M10 11 4.500 5.500V3M10 11l5.500-5.500V3" /></Svg>;
export const HistoryIcon = (p: P) => <Svg {...p}><path d="M3.500 10a6.500 6.500 0 1 0 2-4.700L3.500 7.500M3.500 3.500v4h4M10 6.500V10l2.500 1.500" /></Svg>;
export const AlertIcon = (p: P) => <Svg {...p}><path d="M10 3 18 17H2zM10 8.500v3.500M10 14.500v.01" /></Svg>;

export const Mark = () => (
  <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
    <path d="M3 2h13l5 5v15H3z" fill="var(--color-ink)" />
    <path d="M7 9h8M7 13h10" stroke="var(--color-paper)" strokeWidth="1.8" />
    <path d="M7 17h6" stroke="#8ea2ff" strokeWidth="1.8" />
  </svg>
);
