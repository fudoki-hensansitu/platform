export const FREE_MONTHLY_CALLS = 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export type Surface = 'rest' | 'mcp';
export type Month = { from: string; until: string };
export type Call = { organizationId: string; day: string; surface: Surface };
export type MonthlyUsage = { month: Month; limit: number; used: number };

const dateOf = (utc: number) => new Date(utc).toISOString().slice(0, 10);

export const dayOf = (now: Date) => dateOf(now.getTime() + JST_OFFSET_MS);

export function monthOf(day: string): Month {
  const [year, month] = day.split('-').map(Number) as [number, number];
  return { from: dateOf(Date.UTC(year, month - 1)), until: dateOf(Date.UTC(year, month)) };
}

export const resetTimeOf = (month: Month) => `${month.until}T00:00:00+09:00`;
