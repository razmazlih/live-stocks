import Image from 'next/image';
import { cn } from '@/lib/utils';

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap font-bold tracking-[-.045em]', compact ? 'text-lg' : 'text-xl')}>
    <Image src="/brand/livestocks.svg" alt="" width={34} height={34}
      className={cn('shrink-0', compact ? 'h-7 w-7' : 'h-[34px] w-[34px]')} />
    <span dir="ltr">LiveStocks</span>
  </span>;
}
