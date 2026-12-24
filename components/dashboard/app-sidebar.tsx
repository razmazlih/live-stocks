'use client';

import Link from 'next/link';
import { Wordmark } from '@/components/branding/wordmark';
import { cn } from '@/lib/utils';
import type { AppRouteItem, AppRouteKey } from './navigation';

interface AppSidebarProps {
  items: AppRouteItem[];
  activeKey: AppRouteKey;
  locale: 'he' | 'en';
}

const PRIMARY_KEYS: AppRouteKey[] = ['dashboard', 'positions', 'portfolio', 'watchlist'];

export function AppSidebar({ items, activeKey, locale }: AppSidebarProps) {
  const dashboardLabel = locale === 'he' ? 'ניווט ראשי' : 'Primary navigation';
  const primaryItems = PRIMARY_KEYS.flatMap((key) => items.filter((item) => item.key === key));
  const settings = items.find((item) => item.key === 'settings');

  function navigationLink(item: AppRouteItem, mobile = false) {
    const Icon = item.icon;
    const isActive = item.key === activeKey;
    return (
      <Link key={item.key} href={item.href} aria-current={isActive ? 'page' : undefined} data-active={isActive ? 'true' : undefined}
        className={cn('glass-navigation-link group flex min-h-[44px] min-w-0 items-center rounded-xl font-medium transition-[color,background-color,box-shadow,transform] duration-200 active:scale-[.98] motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', mobile ? 'flex-col justify-center gap-1 px-0.5 py-1.5 text-[10px] min-[350px]:text-xs' : 'gap-3 px-4 py-3 text-[15px]')}>
        <Icon aria-hidden="true" className="h-5 w-5 shrink-0 stroke-[1.8]" />
        <span className="max-w-full truncate">{item.label}</span>
      </Link>
    );
  }

  return <>
    <aside className="workspace-rail hidden w-[204px] shrink-0 lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col">
      <Link href="/" aria-label="LiveStocks" className="flex h-[84px] shrink-0 items-center border-b border-white/10 px-6 text-white">
        <Wordmark />
      </Link>
      <nav className="flex-1 space-y-2 overflow-y-auto px-3.5 py-6" aria-label={dashboardLabel}>
        {primaryItems.map((item) => navigationLink(item))}
      </nav>
      {settings ? <div className="border-t border-white/10 px-3.5 py-4">{navigationLink(settings)}</div> : null}
    </aside>
    <nav className="glass-navigation workspace-dock fixed inset-x-0 bottom-0 z-40 px-2 pt-1.5 pb-[max(.375rem,env(safe-area-inset-bottom))] lg:hidden" aria-label={dashboardLabel}>
      <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">{primaryItems.map((item) => navigationLink(item, true))}</div>
    </nav>
  </>;
}
