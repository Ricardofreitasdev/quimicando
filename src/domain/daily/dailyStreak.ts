import { countDaysBetween, isCalendarDay, weekStartOf, type CalendarDay } from './calendarDay';

/**
 * Sequência de dias com o desafio do dia feito.
 * Proteção: 1 grátis por semana (não acumula). Ela cobre um único dia perdido.
 */
export interface DailyStreak {
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly lastCompletedDay?: CalendarDay;
  readonly protectionsAvailable: number;
  readonly lastProtectionWeek?: CalendarDay;
}

export interface DailyCompletionResult {
  readonly updatedStreak: DailyStreak;
  readonly wasAlreadyCompletedToday: boolean;
  readonly usedProtection: boolean;
}

const maximumProtections = 1;

export function createEmptyStreak(): DailyStreak {
  return { currentStreak: 0, bestStreak: 0, protectionsAvailable: 0 };
}

/** Dá a proteção da semana, se ainda não foi dada. */
export function grantWeeklyProtection(streak: DailyStreak, today: CalendarDay): DailyStreak {
  const currentWeek = weekStartOf(today);
  if (streak.lastProtectionWeek === currentWeek) {
    return streak;
  }
  return {
    ...streak,
    protectionsAvailable: maximumProtections,
    lastProtectionWeek: currentWeek,
  };
}

/** Sequência que vale hoje: zera se o jogador perdeu dias sem proteção suficiente. */
export function getActiveStreak(previousStreak: DailyStreak, today: CalendarDay): number {
  const streak = grantWeeklyProtection(previousStreak, today);
  if (streak.lastCompletedDay === undefined) {
    return 0;
  }
  const missedDays = countDaysBetween(streak.lastCompletedDay, today) - 1;
  if (missedDays <= 0) {
    return streak.currentStreak;
  }
  return missedDays <= streak.protectionsAvailable ? streak.currentStreak : 0;
}

export function isCompletedOn(streak: DailyStreak, day: CalendarDay): boolean {
  return streak.lastCompletedDay === day;
}

export function recordDailyCompletion(
  previousStreak: DailyStreak,
  today: CalendarDay,
): DailyCompletionResult {
  const streak = grantWeeklyProtection(previousStreak, today);
  if (isCompletedOn(streak, today)) {
    return { updatedStreak: streak, wasAlreadyCompletedToday: true, usedProtection: false };
  }

  const missedDays =
    streak.lastCompletedDay === undefined
      ? 0
      : countDaysBetween(streak.lastCompletedDay, today) - 1;
  const canKeepStreak =
    streak.lastCompletedDay !== undefined && missedDays <= streak.protectionsAvailable;
  const usedProtection = canKeepStreak && missedDays > 0;
  const currentStreak = canKeepStreak ? streak.currentStreak + 1 : 1;

  return {
    wasAlreadyCompletedToday: false,
    usedProtection,
    updatedStreak: {
      ...streak,
      currentStreak,
      bestStreak: Math.max(streak.bestStreak, currentStreak),
      lastCompletedDay: today,
      protectionsAvailable: streak.protectionsAvailable - (usedProtection ? missedDays : 0),
    },
  };
}

/** Valida dados vindos do armazenamento local, que podem estar corrompidos. */
export function isDailyStreak(value: unknown): value is DailyStreak {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  const isCount = (field: unknown): boolean =>
    typeof field === 'number' && Number.isInteger(field) && field >= 0;
  const isOptionalDay = (field: unknown): boolean => field === undefined || isCalendarDay(field);
  return (
    isCount(candidate['currentStreak']) &&
    isCount(candidate['bestStreak']) &&
    isCount(candidate['protectionsAvailable']) &&
    isOptionalDay(candidate['lastCompletedDay']) &&
    isOptionalDay(candidate['lastProtectionWeek'])
  );
}
