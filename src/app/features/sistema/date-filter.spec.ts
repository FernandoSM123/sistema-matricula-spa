import { fromDateOnly, isDateRangeInvalid, toDateOnly, toDateParam } from './date-filter';

describe('date-filter (RUI-16, supuesto 9)', () => {
  it('toDateParam() acepta solo fechas yyyy-MM-dd que existen', () => {
    expect(toDateParam('2026-11-05')).toBe('2026-11-05');
    expect(toDateParam('2024-02-29')).toBe('2024-02-29');
    expect(toDateParam('2026-02-30')).toBeUndefined();
    expect(toDateParam('05/11/2026')).toBeUndefined();
    expect(toDateParam(undefined)).toBeUndefined();
  });

  it('fromDateOnly() da la medianoche local de ese día, sin pasar por UTC', () => {
    const date = fromDateOnly('2026-11-05');
    expect([date?.getFullYear(), date?.getMonth(), date?.getDate(), date?.getHours()]).toEqual([2026, 10, 5, 0]);
    expect(fromDateOnly('2026-13-01')).toBeNull();
  });

  it('toDateOnly() lee los campos locales del Date del selector', () => {
    expect(toDateOnly(new Date(2026, 0, 9, 23, 59))).toBe('2026-01-09');
    expect(toDateOnly(null)).toBeNull();
    expect(toDateOnly(new Date(Number.NaN))).toBeNull();
  });

  it('isDateRangeInvalid(): solo con las dos fechas y "Desde" posterior a "Hasta"', () => {
    expect(isDateRangeInvalid('2026-11-30', '2026-11-01')).toBe(true);
    expect(isDateRangeInvalid('2026-11-01', '2026-11-01')).toBe(false);
    expect(isDateRangeInvalid('2026-11-30', undefined)).toBe(false);
  });
});
