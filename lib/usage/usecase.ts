import type { OrganizationVerdict } from '../verdict';
import {
  amountOf,
  dayOf,
  daysSoFar,
  freeCreditOf,
  monthOf,
  priceOf,
  remainingOf,
  resetTimeOf,
  surfacesOf,
  type Call,
  type DailyAmount,
  type Surface,
  type SurfaceUsage,
} from './domain';
import { findMonth, giveBackCall, takeCall } from './repository';

export type Balance = { remainingMicros: number; freeResetTime: string };
type Denial = { code: 'UNAUTHENTICATED' } | { code: 'UNAVAILABLE' };
export type Caller = { code: 'OK'; organizationId: string } | Denial;
export type CountCallResponse =
  | { code: 'OK'; call: Call; balance: Balance }
  | { code: 'RESOURCE_EXHAUSTED'; organizationId: string; priceMicros: number; balance: Balance }
  | Denial;

export type UsageReport = {
  remainingMicros: number;
  free: { grantedMicros: number; remainingMicros: number; resetTime: string };
  usedMicros: number;
  surfaces: SurfaceUsage[];
  days: DailyAmount[];
};

const errorName = (e: unknown) => (e instanceof Error ? e.constructor.name : typeof e);

export function identify(verdict: OrganizationVerdict): Caller {
  if (verdict.kind === 'invalid') return { code: 'UNAUTHENTICATED' };
  if (verdict.kind === 'unavailable') return { code: 'UNAVAILABLE' };
  return { code: 'OK', organizationId: verdict.organizationId };
}

export async function countCall(
  db: D1Database,
  verdict: OrganizationVerdict,
  { surface, priceClass }: { surface: Surface; priceClass: string },
  now = new Date(),
): Promise<CountCallResponse> {
  const caller = identify(verdict);
  if (caller.code !== 'OK') return caller;
  const priceMicros = priceOf(priceClass);
  if (priceMicros === null) {
    console.error('usage price class unknown');
    return { code: 'UNAVAILABLE' };
  }
  const { organizationId } = caller;
  const day = dayOf(now);
  const month = monthOf(day);
  try {
    const { taken, remainingMicros } = await takeCall(db, { organizationId, day, surface, priceMicros, free: freeCreditOf(month) });
    const balance = { remainingMicros, freeResetTime: resetTimeOf(month) };
    return taken.length > 0
      ? { code: 'OK', call: { organizationId, day, surface, taken }, balance }
      : { code: 'RESOURCE_EXHAUSTED', organizationId, priceMicros, balance };
  } catch (e) {
    console.error('usage count failed', errorName(e));
    return { code: 'UNAVAILABLE' };
  }
}

export async function refundCall(db: D1Database, call: Call): Promise<void> {
  try {
    await giveBackCall(db, call);
  } catch (e) {
    console.error('usage refund failed', errorName(e));
  }
}

export async function readUsage(db: D1Database, organizationId: string, now = new Date()): Promise<UsageReport | null> {
  const today = dayOf(now);
  const month = monthOf(today);
  try {
    const { credits, usage } = await findMonth(db, organizationId, today, month);
    const ungranted = freeCreditOf(month);
    const granted = credits.find(({ source }) => source === ungranted.source);
    const { grantedMicros, remainingMicros } = granted ?? ungranted;
    return {
      remainingMicros: remainingOf(granted ? credits : [...credits, ungranted]),
      free: { grantedMicros, remainingMicros, resetTime: resetTimeOf(month) },
      usedMicros: amountOf(usage),
      surfaces: surfacesOf(usage),
      days: daysSoFar(month, today, usage),
    };
  } catch (e) {
    console.error('usage read failed', errorName(e));
    return null;
  }
}
