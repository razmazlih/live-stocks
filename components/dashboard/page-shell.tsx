import * as React from "react";
import Link from "next/link";
import { Wordmark } from "@/components/branding/wordmark";
import { Settings } from "lucide-react";

import { cn } from "@/lib/utils";

import { AppSidebar } from "./app-sidebar";
import type { AppRouteItem, AppRouteKey } from "./navigation";

export interface DashboardPageShellProps
  extends React.HTMLAttributes<HTMLDivElement> {
  direction?: "ltr" | "rtl";
  contentClassName?: string;
  navigationItems?: AppRouteItem[];
  initialEnglishNavigation?: AppRouteItem[];
  activeKey?: AppRouteKey;
  locale?: "he" | "en";
}

export const DashboardPageShell = React.forwardRef<
  HTMLDivElement,
  DashboardPageShellProps
>(
  (
    {
      direction = "ltr",
      className,
      contentClassName,
      navigationItems,
      initialEnglishNavigation,
      activeKey,
      locale = "he",
      children,
      ...props
    },
    ref,
  ) => {
    const hasNavigation = Boolean(navigationItems?.length && activeKey);

    return (
      <div
        ref={ref}
        lang={locale}
        dir={direction}
        data-entry-shell={initialEnglishNavigation ? true : undefined}
        className={cn(
          "app-canvas relative min-h-[100dvh] overflow-x-clip text-[var(--text-primary)]",
          className,
        )}
        {...props}
      >
        {hasNavigation && <a href="#dashboard-content" className="skip-content">{locale === 'he' ? 'דילוג לתוכן' : 'Skip to content'}</a>}
        <div className={cn("relative flex min-h-[100dvh]", hasNavigation ? "pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0" : undefined)}>
          {initialEnglishNavigation && activeKey ? <>
            <div data-entry-variant="he" lang="he"><AppSidebar items={navigationItems ?? []} activeKey={activeKey} locale="he" /></div>
            <div data-entry-variant="en" lang="en"><AppSidebar items={initialEnglishNavigation} activeKey={activeKey} locale="en" /></div>
          </> : hasNavigation ? (
            <AppSidebar
              items={navigationItems ?? []}
              activeKey={activeKey as AppRouteKey}
              locale={locale}
            />
          ) : null}

          <div id="dashboard-content" tabIndex={-1} className={cn("dashboard-content-enter flex min-w-0 flex-1 flex-col", contentClassName)}>
            {hasNavigation ? <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-white px-4 pb-1.5 pt-[max(.375rem,env(safe-area-inset-top))] sm:px-6 lg:hidden">
              <Link href="/" className="flex min-h-[44px] items-center text-[var(--text-primary)]">
                <Wordmark compact />
              </Link>
              <Link href="/settings" aria-label={locale === 'he' ? 'הגדרות' : 'Settings'} aria-current={activeKey === 'settings' ? 'page' : undefined} className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] aria-[current=page]:bg-[var(--accent-soft)] aria-[current=page]:text-[var(--accent-text)]"><Settings aria-hidden="true" className="h-5 w-5" /></Link>
            </div> : null}
            {children}
          </div>
        </div>
      </div>
    );
  },
);

DashboardPageShell.displayName = "DashboardPageShell";
