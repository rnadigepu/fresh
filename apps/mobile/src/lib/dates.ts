// Local calendar dates as 'YYYY-MM-DD'. The domain package works on these so time zones cannot shift a day.

const pad = (n: number) => String(n).padStart(2, '0');

export function localDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function localToday(): string {
  return localDate(new Date());
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return localDate(new Date(y, m - 1, d + days));
}

export function fromLocalDate(date: string): Date {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

/** "04 Dec" style, as in the design. */
export function shortDate(date: string): string {
  return fromLocalDate(date).toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
}
