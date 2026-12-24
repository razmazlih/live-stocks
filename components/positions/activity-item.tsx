import { BankBadge } from '@/components/branding/bank-badge';
import { StockLogo } from '@/components/ui/stock-logo';
import { formatDate } from '@/lib/calculations';
import { translations } from '@/lib/translations';
import { cn } from '@/lib/utils';
import type { Locale, Position, PositionLot } from '@/types';

export function ActivityAsset({ position, locale }: { position: Position; locale: Locale }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <StockLogo symbol={position.symbol} display={position.display} imageUrl={position.imageUrl} />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <bdi dir="ltr" className="break-words text-base font-bold text-[var(--text-primary)]">{position.symbol}</bdi>
          <BankBadge bank={position.location} locale={locale} size="sm" className="min-w-0 rounded-md border-0 py-0.5" />
        </div>
        <p className="mt-0.5 truncate text-sm text-[var(--text-secondary)]" title={position.display}>
          <bdi>{position.display}</bdi>
        </p>
      </div>
    </div>
  );
}

export function RecentTransactions({ count, lots, locale }: {
  count: number;
  lots: PositionLot[];
  locale: Locale;
}) {
  const t = translations[locale].positions;
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)] xl:block xl:space-y-1.5">
      <p>{count ? t.transactionCount(count) : t.noTransactions}</p>
      {lots.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {lots.map((lot) => (
            <span key={`${lot.id}-${lot.executedAt}`} className={cn(
              'rounded-md px-2 py-1 text-[11px] font-medium leading-4',
              lot.type === 'RECONCILE' ? 'bg-blue-50 text-blue-700' : lot.type === 'BUY'
                ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700',
            )}>
              {lot.type === 'RECONCILE' ? (locale === 'he' ? 'התאמת יתרה' : 'Balance reconciliation')
                : lot.type === 'BUY' ? t.buy : t.sell}
              {' · '}<bdi>{formatDate(lot.executedAt, locale)}</bdi>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
