import { describe, expect, it } from 'vitest';
import {
  createEmptyStreak,
  getActiveStreak,
  isDailyStreak,
  recordDailyCompletion,
  type DailyStreak,
} from '../../src/domain/daily/dailyStreak';

function completeOnDays(days: readonly string[]): DailyStreak {
  return days.reduce(
    (streak, day) => recordDailyCompletion(streak, day).updatedStreak,
    createEmptyStreak(),
  );
}

describe('recordDailyCompletion', () => {
  it('começa a sequência em 1', () => {
    const { updatedStreak } = recordDailyCompletion(createEmptyStreak(), '2026-12-08');
    expect(updatedStreak.currentStreak).toBe(1);
    expect(updatedStreak.bestStreak).toBe(1);
  });

  it('soma 1 em dias seguidos', () => {
    expect(completeOnDays(['2026-12-07', '2026-12-08', '2026-12-09']).currentStreak).toBe(3);
  });

  it('não conta duas vezes no mesmo dia', () => {
    const streak = completeOnDays(['2026-12-08']);
    const result = recordDailyCompletion(streak, '2026-12-08');
    expect(result.wasAlreadyCompletedToday).toBe(true);
    expect(result.updatedStreak.currentStreak).toBe(1);
  });

  it('usa a proteção semanal para cobrir 1 dia perdido', () => {
    const streak = completeOnDays(['2026-12-07', '2026-12-08']);
    const result = recordDailyCompletion(streak, '2026-12-10');
    expect(result.usedProtection).toBe(true);
    expect(result.updatedStreak.currentStreak).toBe(3);
    expect(result.updatedStreak.protectionsAvailable).toBe(0);
  });

  it('zera quando perde mais dias do que a proteção cobre', () => {
    const streak = completeOnDays(['2026-12-07', '2026-12-08']);
    const result = recordDailyCompletion(streak, '2026-12-11');
    expect(result.updatedStreak.currentStreak).toBe(1);
    expect(result.updatedStreak.bestStreak).toBe(2);
  });

  it('a proteção não acumula, mas volta na semana seguinte', () => {
    const streak = completeOnDays(['2026-12-07', '2026-12-09', '2026-12-10']);
    expect(streak.protectionsAvailable).toBe(0);
    const nextWeek = recordDailyCompletion(streak, '2026-12-14');
    expect(nextWeek.updatedStreak.currentStreak).toBe(1);
    const afterGap = recordDailyCompletion(completeOnDays(['2026-12-14']), '2026-12-16');
    expect(afterGap.usedProtection).toBe(true);
  });
});

describe('getActiveStreak', () => {
  it('mostra a sequência ainda viva e zera a perdida', () => {
    const streak = completeOnDays(['2026-12-07', '2026-12-08']);
    expect(getActiveStreak(streak, '2026-12-09')).toBe(2);
    expect(getActiveStreak(streak, '2026-12-10')).toBe(2);
    expect(getActiveStreak(streak, '2026-12-11')).toBe(0);
  });
});

describe('isDailyStreak', () => {
  it('aceita dados válidos e recusa corrompidos', () => {
    expect(isDailyStreak(completeOnDays(['2026-12-08']))).toBe(true);
    expect(isDailyStreak({ currentStreak: -1, bestStreak: 0, protectionsAvailable: 0 })).toBe(
      false,
    );
    expect(isDailyStreak(null)).toBe(false);
  });
});
