import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Locale } from '@/types';

export function PerformanceChartHeading({ locale, currency, basis, optionsOpen = false, optionsId, onToggle, children }: {
  locale: Locale;
  currency?: 'USD' | 'ILS';
  basis?: string;
  optionsOpen?: boolean;
  optionsId?: string;
  onToggle?: () => void;
  children: ReactNode;
}) {
  const he = locale === 'he';
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
      <div className="min-w-0">
        <h2 className="text-lg font-bold tracking-tight sm:text-xl">{he ? 'ביצועים מול היעד' : 'Performance vs. target'}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          {he ? 'רווח והפסד מצטבר' : 'Cumulative profit & loss'} · {currency ?? <span aria-hidden className="inline-block h-2.5 w-[3ch] rounded bg-slate-400/20" />}
          {' · '}{basis ?? <span aria-hidden className="inline-block h-2.5 w-24 rounded bg-slate-400/20" />}
        </p>
      </div>
      <div className="col-span-2 row-start-2 min-w-0 md:col-span-1 md:row-auto">{children}</div>
      <button
        aria-label={he ? 'אפשרויות חישוב' : 'Calculation options'} aria-expanded={optionsOpen} aria-controls={optionsId}
        onClick={onToggle} disabled={!onToggle}
        className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:px-3 ${optionsOpen ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
      >
        <SlidersHorizontal aria-hidden className="h-4 w-4" />
        <span className="hidden sm:inline">{he ? 'חישוב' : 'Calculation'}</span>
        <ChevronDown aria-hidden className={`hidden h-3 w-3 transition-transform motion-reduce:transition-none sm:block ${optionsOpen ? 'rotate-180' : ''}`} />
      </button>
    </header>
  );
}

export function PerformanceChartLegend({ locale }: { locale: Locale }) {
  const he = locale === 'he';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)] sm:gap-x-5">
      <span className="sr-only font-medium sm:not-sr-only">{he ? 'רווח / הפסד' : 'Profit / loss'}</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-red-600" />{he ? 'הפסד' : 'Loss'}</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-blue-600" />{he ? 'מתחת ליעד' : 'Below target'}</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-2 rounded-full bg-emerald-600" />{he ? 'מעל היעד' : 'Above target'}</span>
      <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-4 border-t-2 border-dashed border-[var(--text-tertiary)]" />{he ? 'יעד אישי' : 'Personal target'}</span>
    </div>
  );
}
