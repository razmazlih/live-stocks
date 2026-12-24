'use client';

import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { WATCHLIST_TIME_RANGES } from '@/lib/display/time-ranges';
import { cn } from '@/lib/utils';
import type { TimeRange } from '@/types';

interface TimeRangeTabsProps {
  value: TimeRange;
  onChange: (range: TimeRange) => void;
  ranges?: readonly TimeRange[];
  labels?: Partial<Record<TimeRange, string>>;
  className?: string;
  dir?: 'rtl' | 'ltr';
}

const DEFAULT_RANGES: readonly TimeRange[] = [...WATCHLIST_TIME_RANGES, 'All'];

export function TimeRangeTabs({ value, onChange, ranges = DEFAULT_RANGES, labels, className, dir = 'ltr' }: TimeRangeTabsProps) {
  return <Tabs dir={dir} value={value} onValueChange={(next) => onChange(next as TimeRange)} className={cn('min-w-0 max-w-full', className)}>
    <div className="max-w-full overflow-x-auto overscroll-x-contain rounded-xl [scrollbar-width:thin]">
      <TabsList aria-label={dir === 'rtl' ? 'טווח ההשוואה' : 'Comparison period'} className="grid h-auto w-full min-w-0 grid-cols-4 gap-1 rounded-xl !border-0 !shadow-none sm:flex sm:w-max sm:min-w-full sm:flex-nowrap sm:justify-start">
        {ranges.map((range) => <TabsTrigger key={range} value={range} className="min-h-11 min-w-0 flex-1 shrink-0 rounded-[9px] px-1 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-white/70 hover:text-slate-900 focus-visible:ring-inset focus-visible:ring-offset-0 data-[state=active]:!bg-[var(--control-strong)] data-[state=active]:font-bold data-[state=active]:!text-white data-[state=active]:shadow-sm sm:min-w-11 sm:px-2 sm:text-[13px]">
          {labels?.[range] ?? range}
        </TabsTrigger>)}
      </TabsList>
    </div>
  </Tabs>;
}
