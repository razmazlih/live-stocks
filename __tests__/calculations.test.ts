import { describe, expect, it, vi, afterEach } from 'vitest';

import { calculatePositionMetrics, calculateRequiredExitPrice, calculateSymbolExceptionAssessment, hasMaterialExitPriceGap } from '@/lib/calculations';
import { Position } from '@/types';

describe('calculatePositionMetrics', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const basePosition: Position = {
    symbol: 'TEST',
    display: 'Test Corp',
    imageUrl: '',
    entryPrice: 100,
    quantity: 10,
    entryDate: '2024-05-30T10:00:00Z',
    location: 'bank_one',
  };

  it('uses quote-based daily change for positions opened before today', () => {
    const now = new Date('2024-06-02T12:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);

    const metrics = calculatePositionMetrics(basePosition, 120, 3.7, 0.05, 5);

    expect(metrics.dailyChange).toBe(5);
    expect(metrics.dailyChangePercent).toBeCloseTo((5 / (120 - 5)) * 100, 10);
  });

  it('uses average entry price for daily change when position opened today', () => {
    const today = new Date('2024-06-02T12:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(today);

    const todaysPosition: Position = {
      ...basePosition,
      entryPrice: 95,
      entryDate: '2024-06-02T09:00:00Z',
    };

    const metrics = calculatePositionMetrics(todaysPosition, 110, 3.7, 0.05, 3);

    expect(metrics.dailyChange).toBe(15);
    expect(metrics.dailyChangePercent).toBeCloseTo(((110 - 95) / 95) * 100, 10);
  });

  it('bases projected price on commission-adjusted cost basis', () => {
    const now = new Date('2024-06-10T12:00:00Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);

    const positionWithCommission: Position = {
      ...basePosition,
      entryPrice: 100,
      quantity: 10,
      entryDate: '2024-06-10T12:00:00Z',
      lots: [
        {
          id: 'lot-1',
          positionId: 'pos-1',
          type: 'BUY',
          price: 100,
          quantity: 10,
          executedAt: '2024-06-10T12:00:00Z',
          hasCommission: true,
          commissionAmount: 20,
        },
      ],
    };

    const metrics = calculatePositionMetrics(positionWithCommission, 120, 3.7, 0);

    expect(metrics.projectedPrice).toBeCloseTo(102, 6);
  });
});

describe('calculateRequiredExitPrice', () => {
  const asOf = new Date('2025-01-01T00:00:00Z');
  const basePosition: Position = {
    symbol: 'TEST',
    display: 'Test Corp',
    imageUrl: '',
    entryPrice: 100,
    quantity: 10,
    entryDate: '2024-01-01T00:00:00Z',
    location: 'bank_one',
  };

  it('recovers a partial realized loss and still reaches the annual target', () => {
    const position: Position = {
      ...basePosition,
      lots: [
        { type: 'BUY', price: 100, quantity: 10, executedAt: '2024-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
        { type: 'SELL', price: 90, quantity: 4, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
      ],
    };

    expect(calculateRequiredExitPrice([position], 0.1, asOf)).toBeCloseTo(123.369217, 5);
  });

  const buy = (price: number, quantity: number, executedAt: string): NonNullable<Position['lots']>[number] =>
    ({ type: 'BUY', price, quantity, executedAt, hasCommission: false, commissionAmount: 0 });
  const sell = (price: number, quantity: number, executedAt: string): NonNullable<Position['lots']>[number] =>
    ({ ...buy(price, quantity, executedAt), type: 'SELL' });

  it('does not reduce the remaining target after taking a profit, even if the raw target becomes negative', () => {
    const first = buy(100, 10, '2024-01-01T00:00:00Z');
    const before = calculateRequiredExitPrice([{ ...basePosition, lots: [first] }], .1, asOf);
    const after = { ...basePosition, quantity: 6, lots: [first, sell(400, 4, '2025-01-01T00:00:00Z')] };
    expect(before).toBeGreaterThan(110);
    expect(calculateRequiredExitPrice([after], .1, asOf)).toBeCloseTo(before!, 8);
    expect(calculateSymbolExceptionAssessment([after], 120, .1, asOf)?.realizedProfitUsd).toBe(1200);
  });

  it('keeps the full pre-sale target when an expensive FIFO lot is sold, not just the cheaper remaining-lot target', () => {
    const lots = [
      buy(160, 5, '2024-01-01T00:00:00Z'),
      buy(80, 5, '2024-02-01T00:00:00Z'),
    ];
    const before = calculateRequiredExitPrice([{ ...basePosition, lots }], 0, asOf);
    expect(before).toBe(120);
    expect(calculateRequiredExitPrice([{ ...basePosition, quantity: 5, lots: [
      ...lots, sell(180, 5, '2024-12-01T00:00:00Z'),
    ] }], 0, asOf)).toBeCloseTo(120, 8);
  });

  it('preserves a higher target from a previous partial loss when a later sale realizes profit in another account', () => {
    const losing = { ...basePosition, quantity: 3, lots: [
      buy(100, 5, '2024-01-01T00:00:00Z'), sell(80, 2, '2024-10-01T00:00:00Z'),
    ] };
    const other = { ...basePosition, location: 'bank_two', quantity: 5,
      lots: [buy(100, 5, '2024-01-01T00:00:00Z')] };
    const after = { ...other, quantity: 3, lots: [...other.lots, sell(180, 2, '2024-11-01T00:00:00Z')] };
    expect(calculateRequiredExitPrice([losing, other], 0, asOf)).toBeCloseTo(105, 8);
    expect(calculateRequiredExitPrice([after, losing], 0, asOf)).toBeCloseTo(105, 8);
  });

  it('lets a new buy refresh the baseline, and a full close removes the target', () => {
    const initial = buy(100, 10, '2024-01-01T00:00:00Z');
    const reduced = [initial, sell(150, 4, '2024-09-01T00:00:00Z')];
    const newBuy = buy(80, 2, '2024-10-01T00:00:00Z');
    expect(calculateRequiredExitPrice([{ ...basePosition, quantity: 8, lots: [...reduced, newBuy] }], 0, asOf)).toBeCloseTo(70, 8);
    expect(calculateRequiredExitPrice([{ ...basePosition, quantity: 0, lots: [
      ...reduced, sell(150, 6, '2024-11-01T00:00:00Z'),
    ] }], 0, asOf)).toBeUndefined();
  });

  it('includes prior cycles and both accounts for the same symbol', () => {
    const closedCycle: Position = {
      ...basePosition,
      id: 'bank-one-cycle',
      quantity: 0,
      location: 'bank_one',
      lots: [
        { type: 'BUY', price: 100, quantity: 1, executedAt: '2024-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
        { type: 'SELL', price: 80, quantity: 1, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
      ],
    };
    const openCycle: Position = {
      ...basePosition,
      id: 'bank-two-cycle',
      quantity: 2,
      location: 'bank_two',
      lots: [
        { type: 'BUY', price: 200, quantity: 2, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
      ],
    };

    expect(calculateRequiredExitPrice([closedCycle, openCycle], 0.1, asOf)).toBeCloseTo(215.010765, 5);
  });

  it('uses recorded commissions and does not add a future sale commission', () => {
    const position: Position = {
      ...basePosition,
      lots: [
        { type: 'BUY', price: 100, quantity: 10, executedAt: '2025-01-01T00:00:00Z', hasCommission: true, commissionAmount: 20 },
      ],
    };

    expect(calculateRequiredExitPrice([position], 0, asOf)).toBeCloseTo(102, 6);
  });

  it('omits the target when the symbol has no open lots or complete transaction data', () => {
    expect(calculateRequiredExitPrice([{ ...basePosition, quantity: 0, lots: [] }], 0.1, asOf)).toBeUndefined();
    expect(calculateRequiredExitPrice([{ ...basePosition, quantity: 10 }], 0.1, asOf)).toBeUndefined();
    expect(calculateRequiredExitPrice([{
      ...basePosition,
      lots: [{ type: 'BUY', price: 100, quantity: 10, executedAt: 'invalid-date', hasCommission: false, commissionAmount: 0 }],
    }], 0.1, asOf)).toBeUndefined();
  });
});

describe('hasMaterialExitPriceGap', () => {
  it('hides differences below one cent and shows a one-cent gap', () => {
    expect(hasMaterialExitPriceGap(100, 100.009)).toBe(false);
    expect(hasMaterialExitPriceGap(100, 100.01)).toBe(true);
    expect(hasMaterialExitPriceGap(100, undefined)).toBe(false);
  });
});

describe('calculateSymbolExceptionAssessment', () => {
  const asOf = new Date('2025-01-01T00:00:00Z');
  const position: Position = {
    symbol: 'TEST', display: 'Test Corp', imageUrl: '', entryPrice: 100, quantity: 10,
    entryDate: '2024-01-01T00:00:00Z', location: 'bank_one',
  };

  it('aggregates realized history with an open lifecycle into one open assessment', () => {
    const assessment = calculateSymbolExceptionAssessment([
      { ...position, quantity: 0, lots: [
        { type: 'BUY', price: 100, quantity: 2, executedAt: '2024-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
        { type: 'SELL', price: 80, quantity: 2, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
      ] },
      { ...position, quantity: 2, lots: [
        { type: 'BUY', price: 200, quantity: 2, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
      ] },
    ], 200, 0.1, asOf);

    expect(assessment).toMatchObject({ status: 'open', openQuantity: 2, realizedProfitUsd: -40 });
    expect(assessment?.requiredExitPrice).toBeCloseTo(230.02153, 5);
    expect(assessment?.projectedPrice).toBeCloseTo(200, 6);
    expect(assessment?.gapUsd).toBeCloseTo(30.02153, 5);
  });

  it('reports a closed symbol from realized performance without an exit price', () => {
    const assessment = calculateSymbolExceptionAssessment([{ ...position, quantity: 0, lots: [
      { type: 'BUY', price: 100, quantity: 1, executedAt: '2024-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
      { type: 'SELL', price: 120, quantity: 1, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
    ] }], undefined, 0.1, asOf);

    expect(assessment).toMatchObject({ status: 'closed', realizedProfitUsd: 20, actualProfitUsd: 20 });
    expect(assessment?.expectedProfitUsd).toBeCloseTo(10.02153, 5);
    expect(assessment?.requiredExitPrice).toBeUndefined();
  });

  it('surfaces invalid or unmatched lots as data-quality warnings', () => {
    const assessment = calculateSymbolExceptionAssessment([{ ...position, lots: [
      { type: 'SELL', price: 100, quantity: 1, executedAt: '2025-01-01T00:00:00Z', hasCommission: false, commissionAmount: 0 },
    ] }], 100, 0.1, asOf);

    expect(assessment).toMatchObject({ status: 'invalid', invalidReason: 'unmatched_sell_lot' });
  });
});
