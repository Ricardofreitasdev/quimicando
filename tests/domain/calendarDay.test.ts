import { describe, expect, it } from 'vitest';
import {
  countDaysBetween,
  isCalendarDay,
  toCalendarDay,
  weekStartOf,
} from '../../src/domain/daily/calendarDay';

describe('calendarDay', () => {
  it('formata a data local como AAAA-MM-DD', () => {
    expect(toCalendarDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('conta dias atravessando mês e ano', () => {
    expect(countDaysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(countDaysBetween('2026-02-27', '2026-03-01')).toBe(2);
    expect(countDaysBetween('2026-03-01', '2026-02-27')).toBe(-2);
  });

  it('identifica a semana pela segunda-feira', () => {
    expect(weekStartOf('2026-12-08')).toBe('2026-12-07');
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07');
    expect(weekStartOf('2026-12-14')).toBe('2026-12-14');
  });

  it('valida o formato', () => {
    expect(isCalendarDay('2026-12-08')).toBe(true);
    expect(isCalendarDay('08/12/2026')).toBe(false);
    expect(isCalendarDay(20261208)).toBe(false);
  });
});
