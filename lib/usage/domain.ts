export const PRICES = { standard: 100_000 };
export const FREE_MONTHLY_MICROS = 100_000_000;
export const TAKE_ORDER = 'expires_on NULLS LAST, source';
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

const SURFACES = ['rest', 'mcp'] as const;

export type PriceClass = keyof typeof PRICES;
export type Surface = (typeof SURFACES)[number];
export type Month = { from: string; until: string };
export type Credit = { source: string; grantedMicros: number; remainingMicros: number; expiresOn: string | null };
export type Taken = { source: string; amountMicros: number };
export type Call = { organizationId: string; day: string; surface: Surface; taken: Taken[] };
export type DailyUsage = { day: string; surface: Surface; amountMicros: number; calls: number };
export type SurfaceUsage = Omit<DailyUsage, 'day'>;
export type DailyAmount = { date: string; amountMicros: number };

const isPriceClass = (value: string): value is PriceClass => Object.hasOwn(PRICES, value);

export const priceOf = (priceClass: string): number | null => (isPriceClass(priceClass) ? PRICES[priceClass] : null);

const dateOf = (utc: number) => new Date(utc).toISOString().slice(0, 10);

export const dayOf = (now: Date) => dateOf(now.getTime() + JST_OFFSET_MS);

export function monthOf(day: string): Month {
  const [year, month] = day.split('-').map(Number) as [number, number];
  return { from: dateOf(Date.UTC(year, month - 1)), until: dateOf(Date.UTC(year, month)) };
}

export const resetTimeOf = (month: Month) => `${month.until}T00:00:00+09:00`;

export const freeCreditOf = (month: Month): Credit => ({
  source: `free:${month.from.slice(0, 7)}`,
  grantedMicros: FREE_MONTHLY_MICROS,
  remainingMicros: FREE_MONTHLY_MICROS,
  expiresOn: month.until,
});

export const remainingOf = (credits: Credit[]) => credits.reduce((sum, { remainingMicros }) => sum + remainingMicros, 0);

export const amountOf = (usage: { amountMicros: number }[]) => usage.reduce((sum, { amountMicros }) => sum + amountMicros, 0);

export const surfacesOf = (usage: DailyUsage[]): SurfaceUsage[] =>
  SURFACES.map((surface) => {
    const own = usage.filter((row) => row.surface === surface);
    return { surface, amountMicros: amountOf(own), calls: own.reduce((sum, { calls }) => sum + calls, 0) };
  });

export const daysSoFar = (month: Month, today: string, usage: DailyUsage[]): DailyAmount[] =>
  Array.from({ length: Number(today.slice(8)) }, (_, i) => {
    const date = `${month.from.slice(0, 8)}${String(i + 1).padStart(2, '0')}`;
    return { date, amountMicros: amountOf(usage.filter(({ day }) => day === date)) };
  });
