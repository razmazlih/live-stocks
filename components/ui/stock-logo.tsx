'use client';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { StockAvatarImage } from '@/components/ui/stock-avatar-image';
import { cn } from '@/lib/utils';

const COMPANY_MARKS: Record<string, string> = { CAPR: '/stock-logos/CAPR.png' };
// Keep the same fallback in every list, independent of the day's price movement.
const MONOGRAM_COLORS = [
  'bg-[var(--violet-soft)] text-[var(--violet-text)]',
  'bg-slate-100 text-slate-800',
  'bg-cyan-50 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200',
  'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200',
  'bg-blue-50 text-blue-700',
];

export function StockLogo({ symbol, display, imageUrl, className, suppliedOnly = false }: {
  symbol: string;
  display: string;
  imageUrl?: string | null;
  className?: string;
  suppliedOnly?: boolean;
}) {
  const ticker = symbol.trim().toUpperCase();
  const colorIndex = [...ticker].reduce((sum, char) => sum + char.charCodeAt(0), 0) % MONOGRAM_COLORS.length;
  return <Avatar aria-hidden="true" className={cn('holding-monogram h-11 w-11 shrink-0 rounded-xl', className)}>
    {(!suppliedOnly || imageUrl) && <StockAvatarImage symbol={symbol} display={display} imageUrl={imageUrl} sourceOverride={COMPANY_MARKS[ticker]} plain className="rounded-[inherit] border border-slate-200/80 bg-[#fff] p-1.5" />}
    <AvatarFallback dir="ltr" className={cn('rounded-[inherit] text-xs font-bold tracking-tight', MONOGRAM_COLORS[colorIndex])}>{ticker.slice(0, 2)}</AvatarFallback>
  </Avatar>;
}
