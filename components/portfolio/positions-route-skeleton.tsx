import { CalendarClock, Layers } from 'lucide-react';
import { DashboardContainer, DashboardMain } from '@/components/dashboard/page-primitives';
import { PageHeader } from '@/components/dashboard/page-header';
import type { DashboardQuickAction } from '@/components/dashboard/quick-actions';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { translations } from '@/lib/translations';
import type { Locale } from '@/types';

export function PositionsHeader({ locale, count, quantity, quickActions }: {
  locale: Locale;
  count?: string;
  quantity?: string;
  quickActions?: DashboardQuickAction[];
}) {
  const t = translations[locale];
  return <PageHeader
    title={locale === 'he' ? 'פעילות' : 'Activity'}
    subtitle={locale === 'he' ? 'ניהול העסקאות וההחזקות שלך במקום אחד.' : 'Manage your transactions and holdings in one place.'}
    icon={Layers}
    metaBadges={[
      { key: 'positions', icon: Layers, label: `${t.positions.overviewActivePositions}: ${count ?? '—'}`, loading: count === undefined },
      { key: 'quantity', icon: CalendarClock, label: `${t.positions.overviewTotalQuantity}: ${quantity ?? '—'}`, loading: quantity === undefined },
    ]}
    quickActions={quickActions}
    actions={quickActions ? undefined : <><Skeleton className="h-11 w-28 rounded-lg" /><Skeleton className="h-11 w-10 rounded-lg sm:w-20" /></>}
  />;
}

export const activityFilterGrid = 'grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]';

export function PositionsSkeleton({ label }: { label: string }) {
  return <div aria-label={label} aria-busy="true" data-page-loading="true" className="space-y-4">
    <Card>
      <CardContent className="p-3 sm:p-4">
        <div className={activityFilterGrid}>
          <Skeleton className="col-span-2 h-11 rounded-xl md:col-span-1" />
          <Skeleton className="h-11 rounded-xl" /><Skeleton className="h-11 rounded-xl" />
        </div>
      </CardContent>
    </Card>
    <div className="grid gap-3 md:grid-cols-2 xl:hidden">
      {[0, 1].map(index => <Card key={index}>
        <CardHeader className="space-y-4 p-4 pb-3">
          <div className="flex h-11 items-center gap-3"><Skeleton className="h-11 w-11 rounded-xl" /><div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-16" /></div></div>
          <Skeleton className="h-[106px] w-full rounded-xl" />
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0"><Skeleton className="h-6 w-48" /><div className="grid grid-cols-2 gap-2 pt-3"><Skeleton className="h-11 rounded-xl" /><Skeleton className="h-11 rounded-xl" /></div><Skeleton className="ms-auto h-11 w-20 min-[380px]:hidden" /></CardContent>
      </Card>)}
    </div>
    <Card className="hidden overflow-hidden xl:block">
      {[0, 1, 2, 3].map(row => <div key={row} className={`grid grid-cols-7 items-center gap-5 border-b border-slate-100 px-4 ${row ? 'h-20' : 'h-11 bg-slate-50'}`}>{[0, 1, 2, 3, 4, 5, 6].map(col => <Skeleton key={col} className="h-3 w-3/4" />)}</div>)}
    </Card>
  </div>;
}

export function PositionsRouteSkeleton({ locale }: { locale: Locale }) {
  return <DashboardContainer>
    <PositionsHeader locale={locale} />
    <DashboardMain><section><PositionsSkeleton label={translations[locale].common.loading} /></section></DashboardMain>
  </DashboardContainer>;
}
