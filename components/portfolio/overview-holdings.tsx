'use client';

import { AnimatedNumber } from '@/components/ui/animated-number';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Circle, ListFilter, Plus, Search } from 'lucide-react';
import { inspectLink, useStockInspector } from './stock-inspector';
import { useApp } from '@/lib/context';
import { useUrlState } from '@/hooks/use-url-state';
import { buildStockHref, buildTransactionHref, rememberReturnContext } from '@/lib/navigation-context';
import { DashboardSurface } from '@/components/dashboard/page-primitives';
import { Input } from '@/components/ui/input';
import { StockMiniChart } from './stock-mini-chart';
import { StockLogo } from '@/components/ui/stock-logo';
import { OverviewHoldingCard } from './overview-holding-card';
import { getHoldingTarget } from '@/lib/holding-display';
import type { HistoricalPoint, Position, PositionMetrics } from '@/types';

const FILTERS = ['all', 'winners', 'losers', 'ahead', 'lagging'] as const;
function parseHoldings(params: URLSearchParams) {
  const filter = params.get('filter');
  return { q: (params.get('q') ?? '').slice(0, 200), filter: FILTERS.includes(filter as typeof FILTERS[number]) ? filter as typeof FILTERS[number] : 'all' };
}

export function OverviewHoldings({ metrics, sparklineData = {}, contextSparklineData = {}, positions }: { metrics: PositionMetrics[]; sparklineData?: Record<string, HistoricalPoint[]>; contextSparklineData?: Record<string, HistoricalPoint[]>; positions?: Position[] }) {
  const { locale, settings } = useApp();
  const inspect = useStockInspector();
  const he = locale === 'he';
  const [state, patch, sourceUrl] = useUrlState(parseHoldings);
  const [expandedHolding, setExpandedHolding] = useState<string | null>(null);
  // Old shared links must no longer reopen a holding or retain its state in the URL.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('holding')) patch({ holding: null });
  }, [sourceUrl, patch]);
  const [sourcePath, sourceQuery] = sourceUrl.split('?');
  const returnParams = new URLSearchParams(sourceQuery);
  returnParams.delete('holding');
  const returnUrl = `${sourcePath || '/'}${returnParams.size ? `?${returnParams}` : ''}`;
  const historyBySymbol = useMemo(() => {
    const grouped = new Map<string, Position[]>();
    for (const position of positions ?? metrics.map(metric => metric.position)) {
      const symbol = position.symbol.trim().toUpperCase();
      grouped.set(symbol, [...(grouped.get(symbol) ?? []), position]);
    }
    return grouped;
  }, [positions, metrics]);
  const labels = he ? ['הכל', 'ברווח', 'בהפסד', 'מעל היעד', 'מתחת ליעד'] : ['All', 'In profit', 'In loss', 'Above target', 'Below target'];
  const filtered = useMemo(() => metrics.filter((m) => {
    if (m.position.quantity <= 0 || !`${m.position.symbol} ${m.position.display}`.toLowerCase().includes(state.q.trim().toLowerCase())) return false;
    if (state.filter === 'winners') return m.positionPnLUsd > 0.01;
    if (state.filter === 'losers') return m.positionPnLUsd < -0.01;
    if (state.filter === 'ahead') return getHoldingTarget(m).difference > 0.01;
    if (state.filter === 'lagging') return getHoldingTarget(m).difference < -0.01;
    return true;
  }).sort((a, b) => { const left = getHoldingTarget(a); const right = getHoldingTarget(b); return (left.distancePercent !== undefined ? Math.sign(left.difference) * left.distancePercent : Infinity) - (right.distancePercent !== undefined ? Math.sign(right.difference) * right.distancePercent : Infinity); }), [metrics, state.q, state.filter]);
  const currency = settings.currency;
  const activeValues = metrics.filter((metric) => metric.position.quantity > 0).map((metric) => currency === 'ILS' ? metric.currentValueIls : metric.currentValue);
  const portfolioValue = activeValues.every(Number.isFinite) ? activeValues.reduce((sum, value) => sum + value, 0) : Number.NaN;
  const tone = (value: number) => value > 0.01 ? 'text-emerald-700' : value < -0.01 ? 'text-rose-600' : 'text-slate-600';
  const gapLabel = (difference: number) => !Number.isFinite(difference) ? (he ? 'עלייה ליעד' : 'Rise to target') : difference < -0.001 ? (he ? 'עלייה ליעד' : 'Rise to target') : difference > 0.001 ? (he ? 'מעל היעד' : 'Above target') : (he ? 'ביעד' : 'On target');
  const columns = he ? ['מניה', 'מחיר כעת · USD', 'מכירה ליעד · USD', 'מרחק מהיעד', 'שווי', 'רווח / הפסד', 'מגמת המחיר'] : ['Stock', 'Current · USD', 'Sell for target · USD', 'Distance to target', 'Value', 'Profit / loss', 'Price trend'];
  const activeFilter = Boolean(state.q || state.filter !== 'all');
  return <DashboardSurface className="p-3 sm:p-5">
    <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-center">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 md:justify-start">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-slate-950 sm:text-xl">{he ? 'החזקות פעילות' : 'Active holdings'}</h2>
          <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-semibold tabular-nums text-blue-700" role="status">
            {filtered.length}<span className="sr-only"> {he ? 'החזקות' : 'holdings'}</span>
          </span>
          <bdi className="text-xs font-medium text-slate-500">{currency}</bdi>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 md:border-s md:border-slate-200 md:ps-4">
          <span className="inline-flex items-center gap-1.5"><Circle aria-hidden className="h-2.5 w-2.5 fill-emerald-50 text-emerald-700" />{he ? 'כניסה' : 'Entry'}</span>
          <span className="inline-flex items-center gap-1.5"><Circle aria-hidden className="h-2.5 w-2.5 fill-rose-50 text-rose-700" />{he ? 'יציאה' : 'Exit'}</span>
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-2 md:shrink-0">
        <div className="relative min-w-0 flex-1 md:w-52 md:flex-none">
          <Search aria-hidden className="pointer-events-none absolute start-3 top-3.5 h-4 w-4 text-slate-500" />
          <Input aria-label={he ? 'חיפוש בהחזקות' : 'Search holdings'} placeholder={he ? 'חיפוש מניה' : 'Search stocks'} value={state.q} onChange={(event) => patch({ q: event.target.value })} className="rounded-xl border-slate-200 ps-9" />
        </div>
        <label className="relative shrink-0">
          <ListFilter aria-hidden className="pointer-events-none absolute start-3 top-3.5 hidden h-4 w-4 text-slate-500 min-[380px]:block" />
          <select aria-label={he ? 'סינון החזקות' : 'Filter holdings'} value={state.filter} onChange={(event) => patch({ filter: event.target.value === 'all' ? null : event.target.value })} className="h-11 cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white pe-8 ps-2 text-sm font-medium focus-visible:ring-2 focus-visible:ring-blue-500 min-[380px]:ps-9">
            {FILTERS.map((filter, index) => <option key={filter} value={filter}>{labels[index]}</option>)}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute end-2.5 top-3.5 h-4 w-4 text-slate-500" />
        </label>
      </div>
    </div>
    {filtered.length ? <>
      <table aria-label={he ? 'החזקות פעילות' : 'Active holdings'} className="hidden w-full text-sm xl:table">
        <thead>
          <tr className="bg-slate-50 text-xs text-slate-600">
            {columns.map((column, index) => <th key={column} scope="col" className={`px-3 py-3 font-semibold first:rounded-s-xl ${index === 0 ? 'text-start' : index === columns.length - 1 ? 'text-center' : 'text-end'}`}>{column}</th>)}
            <th scope="col" className="rounded-e-xl"><span className="sr-only">{he ? 'פעולות' : 'Actions'}</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filtered.map((m) => {
            const key = m.position.activationId ?? m.position.id ?? m.position.symbol;
            const id = `overview-${key}`;
            const pnl = currency === 'ILS' ? m.positionPnLIls : m.positionPnLUsd;
            const target = getHoldingTarget(m);
            const stock = { symbol: m.position.symbol, source: m.position.location };
            return <tr key={id} className={`transition-colors hover:bg-slate-50/70 focus-within:bg-slate-50/70 ${inspect ? 'cursor-pointer' : ''}`}
              onClick={event => {
                if (!inspect || (event.target as Element).closest('a,button')) return;
                const trigger = event.currentTarget.querySelector<HTMLElement>('[data-inspect-stock]');
                if (trigger) inspect(stock, trigger);
              }}>
              <td className="px-3 py-3">
                <Link id={id} data-inspect-stock href={buildStockHref(m.position.symbol, returnUrl)} onClick={event => {
                  if (!inspectLink(event, inspect, stock)) rememberReturnContext(id);
                }} className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl text-start">
                  <StockLogo symbol={m.position.symbol} display={m.position.display} imageUrl={m.position.imageUrl} className="h-9 w-9" />
                  <span className="flex min-w-0 max-w-36 flex-col">
                    <bdi className="truncate text-[15px] font-bold text-slate-950">{m.position.symbol}</bdi>
                    <span className="truncate text-xs text-slate-500" title={m.position.display}>{m.position.display}</span>
                  </span>
                </Link>
              </td>
              <td className="px-3 py-3 text-end tabular-nums">
                <AnimatedNumber className="font-semibold text-slate-950" value={m.currentPrice} locale={locale} identity={id} />
                <span className={`mt-1 block text-xs font-medium ${tone(m.dailyChangePercent ?? 0)}`}>
                  <AnimatedNumber value={m.dailyChangePercent} locale={locale} kind="percent" signed identity={id} /> <span className="font-normal text-slate-500">{he ? 'יומי' : 'today'}</span>
                </span>
              </td>
              <td className="px-3 py-3 text-end font-semibold tabular-nums text-blue-700">
                <AnimatedNumber value={target.salePrice} locale={locale} identity={id} />
              </td>
              <td className={`px-3 py-3 text-end font-semibold tabular-nums ${tone(target.difference)}`}>
                <AnimatedNumber value={target.distancePercent} locale={locale} kind="percent" identity={id} />
                <span className="mt-1 block text-xs font-normal">{gapLabel(target.difference)}</span>
              </td>
              <td className="px-3 py-3 text-end font-semibold tabular-nums">
                <AnimatedNumber value={currency === 'ILS' ? m.currentValueIls : m.currentValue} locale={locale} currency={currency} identity={id} />
              </td>
              <td className={`px-3 py-3 text-end font-semibold tabular-nums ${tone(pnl)}`}>
                <AnimatedNumber value={pnl} locale={locale} currency={currency} identity={id} />
                <span className="mt-1 block text-xs font-medium">
                  <AnimatedNumber value={m.roiPercent} locale={locale} kind="percent" signed identity={id} /> <span className="font-normal text-slate-500">{he ? 'מהקנייה' : 'since entry'}</span>
                </span>
              </td>
              <td className="w-36 px-3 py-3">
                <StockMiniChart metric={m} points={sparklineData[key] ?? []} compact targetPrice={target.salePrice ?? null} />
              </td>
              <td className="w-11 text-end">
                <Link onClick={event => { inspectLink(event, inspect, { ...stock, side: 'BUY' }); }} href={buildTransactionHref(m.position.symbol, m.position.location)} className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-blue-700 hover:bg-blue-100 focus-visible:ring-2 focus-visible:ring-blue-500" aria-label={he ? `הוספת עסקה עבור ${m.position.symbol}` : `Add transaction for ${m.position.symbol}`} title={he ? 'הוספת עסקה' : 'Add transaction'}>
                  <Plus aria-hidden className="h-8 w-8 rounded-[10px] bg-blue-50 p-2" />
                </Link>
              </td>
            </tr>;
          })}
        </tbody>
      </table>
      <div className="space-y-3 xl:hidden">{filtered.map((metric) => {
        const key = metric.position.activationId ?? metric.position.id ?? metric.position.symbol;
        return <OverviewHoldingCard key={key} metric={metric} points={sparklineData[key] ?? []} contextPoints={contextSparklineData[key] ?? []} expanded={expandedHolding === key} onToggle={() => setExpandedHolding(current => current === key ? null : key)} sourceUrl={returnUrl} portfolioValue={portfolioValue} historyPositions={historyBySymbol.get(metric.position.symbol.trim().toUpperCase()) ?? []} />;
      })}</div>
    </> : <div className="py-8 text-center text-sm text-slate-500">
      <p>{he ? 'אין החזקות פעילות התואמות לסינון.' : 'No active holdings match your filters.'}</p>
      {activeFilter && <button type="button" className="mt-2 rounded-xl bg-blue-50 px-4 font-semibold text-blue-700 hover:bg-blue-100" onClick={() => patch({ q: null, filter: null })}>
        {he ? 'ניקוי הסינון' : 'Clear filters'}
      </button>}
    </div>}
  </DashboardSurface>;
}
