/** Dia do calendário no formato 'AAAA-MM-DD', no fuso local do jogador. */
export type CalendarDay = string;

const millisecondsPerDay = 24 * 60 * 60 * 1000;
const calendarDayPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toCalendarDay(date: Date): CalendarDay {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isCalendarDay(value: unknown): value is CalendarDay {
  return typeof value === 'string' && calendarDayPattern.test(value);
}

/** Quantos dias vão de `earlierDay` até `laterDay` (negativo se estiver ao contrário). */
export function countDaysBetween(earlierDay: CalendarDay, laterDay: CalendarDay): number {
  return Math.round((toUtcMidnight(laterDay) - toUtcMidnight(earlierDay)) / millisecondsPerDay);
}

/** Semana do calendário, identificada pela segunda-feira que a inicia. */
export function weekStartOf(day: CalendarDay): CalendarDay {
  const date = new Date(toUtcMidnight(day));
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  const monday = new Date(date.getTime() - daysSinceMonday * millisecondsPerDay);
  return monday.toISOString().slice(0, 10);
}

function toUtcMidnight(day: CalendarDay): number {
  const match = calendarDayPattern.exec(day);
  if (match === null) {
    throw new Error(`Dia inválido: ${day}`);
  }
  const [, year, month, dayOfMonth] = match;
  return Date.UTC(Number(year), Number(month) - 1, Number(dayOfMonth));
}
