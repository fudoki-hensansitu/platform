import type { ApiKeyVerdict } from '../api-keys';
import { FREE_MONTHLY_CALLS, dayOf, daysSoFar, monthOf, resetTimeOf, type Call, type DailyCalls, type MonthlyUsage, type Surface } from './domain';
import { addCallWithinLimit, findMonth, subtractCall } from './repository';

export type Quota = { limit: number; used: number; resetTime: string };
export type CountCallResponse =
  | { code: 'OK'; call: Call; quota: Quota }
  | { code: 'RESOURCE_EXHAUSTED'; organizationId: string; quota: Quota }
  | { code: 'UNAUTHENTICATED' }
  | { code: 'UNAVAILABLE' };

export type UsageReport = Quota & { days: DailyCalls[] };

const quotaOf = ({ used, month }: MonthlyUsage): Quota => ({ limit: FREE_MONTHLY_CALLS, used, resetTime: resetTimeOf(month) });

const errorName = (e: unknown) => (e instanceof Error ? e.constructor.name : typeof e);

export async function countCall(db: D1Database, verdict: ApiKeyVerdict, surface: Surface, now = new Date()): Promise<CountCallResponse> {
  if (verdict.kind === 'invalid') return { code: 'UNAUTHENTICATED' };
  if (verdict.kind === 'unavailable') return { code: 'UNAVAILABLE' };
  const { organizationId } = verdict;
  const call: Call = { organizationId, day: dayOf(now), surface };
  try {
    const { added, usage } = await addCallWithinLimit(db, call, monthOf(call.day));
    const quota = quotaOf(usage);
    return added ? { code: 'OK', call, quota } : { code: 'RESOURCE_EXHAUSTED', organizationId, quota };
  } catch (e) {
    console.error('usage count failed', errorName(e));
    return { code: 'UNAVAILABLE' };
  }
}

export async function refundCall(db: D1Database, call: Call): Promise<void> {
  try {
    await subtractCall(db, call);
  } catch (e) {
    console.error('usage refund failed', errorName(e));
  }
}

export async function readUsage(db: D1Database, organizationId: string, now = new Date()): Promise<UsageReport | null> {
  const today = dayOf(now);
  const month = monthOf(today);
  try {
    const { usage, counted } = await findMonth(db, organizationId, month);
    return { ...quotaOf(usage), days: daysSoFar(month, today, counted) };
  } catch (e) {
    console.error('usage read failed', errorName(e));
    return null;
  }
}
