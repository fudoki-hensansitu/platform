export const FREE_MONTHLY_CALLS = 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export type Surface = 'rest' | 'mcp';
export type Month = { from: string; until: string };
export type Call = { organizationId: string; day: string; surface: Surface };
export type MonthlyUsage = { month: Month; used: number };

const dateOf = (utc: number) => new Date(utc).toISOString().slice(0, 10);

export const dayOf = (now: Date) => dateOf(now.getTime() + JST_OFFSET_MS);

export function monthOf(day: string): Month {
  const [year, month] = day.split('-').map(Number) as [number, number];
  return { from: dateOf(Date.UTC(year, month - 1)), until: dateOf(Date.UTC(year, month)) };
}

export const resetTimeOf = (month: Month) => `${month.until}T00:00:00+09:00`;

export type SurfaceCalls = Record<Surface, number>;
export type DailyCalls = { date: string; calls: number };

export function daysSoFar(month: Month, today: string, counted: DailyCalls[]): DailyCalls[] {
  const calls = new Map(counted.map((day) => [day.date, day.calls]));
  return Array.from({ length: Number(today.slice(8)) }, (_, i) => {
    const date = `${month.from.slice(0, 8)}${String(i + 1).padStart(2, '0')}`;
    return { date, calls: calls.get(date) ?? 0 };
  });
}
