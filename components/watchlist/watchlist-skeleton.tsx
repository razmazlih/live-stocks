import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import { DashboardContainer } from '@/components/dashboard/page-primitives';
import { PageHeader } from '@/components/dashboard/page-header';
import { translations } from '@/lib/translations';
import type { Locale } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

export function WatchlistHeader({ locale, actions }: { locale: Locale; actions?: ReactNode }) {
  const he = locale === 'he';
  return <PageHeader compact title={he ? 'המעקב שלי' : 'My watchlist'} icon={Eye}
    actions={actions ?? <><Skeleton className="h-11 w-11 rounded-xl min-[380px]:w-28" /><Skeleton className="h-11 w-11 rounded-xl" /></>} />;
}

export function WatchlistGroupSkeleton({ label }: { label: string }) {
  return <div aria-busy="true" aria-label={label} className="flex h-11 items-center gap-2 px-3"><Skeleton className="h-9 w-24 rounded-lg" /><Skeleton className="h-9 w-16 rounded-lg" /></div>;
}

export function WatchlistRouteSkeleton({ locale }: { locale: Locale }) {
  const label = translations[locale].watchlist.groups.loading;
  return <DashboardContainer>
    <WatchlistHeader locale={locale} />
    <main className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
      <div className="flex items-center justify-between"><WatchlistGroupSkeleton label={label} /><Skeleton className="h-11 w-24 rounded-lg" /></div>
      <WatchlistSkeleton label={label} />
    </main>
  </DashboardContainer>;
}

export function WatchlistSkeleton({ label }: { label: string }) {
  return <section data-page-loading="true" aria-busy="true" aria-label={label} className="glass-surface overflow-hidden">
    <div className="grid grid-cols-[1fr_auto] items-center gap-2 border-b border-slate-200 p-3 sm:gap-3 sm:p-4 xl:grid-cols-[1fr_auto_14rem]">
      <Skeleton className="h-11 w-full rounded-xl xl:col-start-3 xl:row-start-1" />
      <Skeleton className="h-11 w-11 rounded-xl sm:w-28 xl:col-start-2 xl:row-start-1" />
      <div className="col-span-2 grid h-[100px] grid-cols-4 items-center gap-1 rounded-xl bg-slate-100 p-1 sm:h-[52px] sm:grid-cols-8 xl:col-span-1 xl:row-start-1">
        {Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="mx-auto h-3 w-1/2" />)}
      </div>
    </div>
    <div className="grid xl:grid-cols-[1.12fr_1fr]">
      <div className="min-h-[340px] xl:min-h-[610px]">
        <div className="flex h-[60px] items-center px-4 sm:px-5"><Skeleton className="h-5 w-40" /></div>
        <div className="hidden h-9 items-center justify-between border-b border-slate-100 px-4 sm:flex">{[0, 1, 2, 3, 4].map(col => <Skeleton key={col} className="h-3 w-12" />)}</div>
        {[0, 1, 2, 3].map(row => <div key={row} className="flex h-[84px] items-center gap-3 border-t border-slate-100 px-4 sm:h-[76px]">
          <Skeleton className="h-10 w-10 rounded-xl" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-14" /><Skeleton className="h-3 w-24" /></div>
          <Skeleton className="h-4 w-14" /><Skeleton className="hidden h-4 w-16 sm:block" />
        </div>)}
      </div>
      <div className="hidden space-y-5 border-s border-slate-200 p-6 xl:block"><Skeleton className="h-8 w-32" /><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-[200px] rounded-xl" /></div>
    </div>
  </section>;
}
