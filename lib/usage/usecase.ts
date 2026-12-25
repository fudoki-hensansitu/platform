import type { OrganizationVerdict } from '../verdict';
import { FREE_MONTHLY_CALLS, dayOf, daysSoFar, monthOf, resetTimeOf, type Call, type DailyCalls, type MonthlyUsage, type Surface, type SurfaceCalls } from './domain';
import { addCallWithinLimit, findMonth, subtractCall } from './repository';

export type Quota = { limit: number; used: number; resetTime: string };
type Denial = { code: 'UNAUTHENTICATED' } | { code: 'UNAVAILABLE' };
export type Caller = { code: 'OK'; organizationId: string } | Denial;
export type CountCallResponse =
  | { code: 'OK'; call: Call; quota: Quota }
  | { code: 'RESOURCE_EXHAUSTED'; organizationId: string; quota: Quota }
  | Denial;

export type UsageReport = Quota & { surfaces: SurfaceCalls; days: DailyCalls[] };

const quotaOf = ({ used, month }: MonthlyUsage): Quota => ({ limit: FREE_MONTHLY_CALLS, used, resetTime: resetTimeOf(month) });

const errorName = (e: unknown) => (e instanceof Error ? e.constructor.name : typeof e);

export function identify(verdict: OrganizationVerdict): Caller {
  if (verdict.kind === 'invalid') return { code: 'UNAUTHENTICATED' };
  if (verdict.kind === 'unavailable') return { code: 'UNAVAILABLE' };
  return { code: 'OK', organizationId: verdict.organizationId };
}

export async function countCall(db: D1Database, verdict: OrganizationVerdict, surface: Surface, now = new Date()): Promise<CountCallResponse> {
  const caller = identify(verdict);
  if (caller.code !== 'OK') return caller;
  const { organizationId } = caller;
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
    const { surfaces, counted } = await findMonth(db, organizationId, month);
    return { ...quotaOf({ month, used: surfaces.rest + surfaces.mcp }), surfaces, days: daysSoFar(month, today, counted) };
  } catch (e) {
    console.error('usage read failed', errorName(e));
    return null;
  }
}
