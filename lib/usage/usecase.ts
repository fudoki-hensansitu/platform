import type { ApiKeyVerdict } from '../api-keys';
import { dayOf, monthOf, resetAtOf, useOnce, type Call, type MonthlyUsage, type Surface } from './domain';
import { addCall, findMonthlyUsage, subtractCall } from './repository';

export type Quota = { limit: number; used: number; resetAt: string };
export type UseResult =
  | ({ kind: 'ok'; organizationId: string; day: string } & Quota)
  | ({ kind: 'exceeded'; organizationId: string } & Quota)
  | { kind: 'invalid' }
  | { kind: 'unavailable' };

const quotaOf = ({ limit, used, month }: MonthlyUsage): Quota => ({ limit, used, resetAt: resetAtOf(month) });

const errorName = (e: unknown) => (e instanceof Error ? e.constructor.name : typeof e);

export async function countCall(db: D1Database, verdict: ApiKeyVerdict, surface: Surface, now = new Date()): Promise<UseResult> {
  if (verdict.kind !== 'ok') return verdict;
  const { organizationId } = verdict;
  const day = dayOf(now);
  try {
    const usage = await findMonthlyUsage(db, organizationId, monthOf(day));
    const counted = useOnce(usage);
    if (!counted) return { kind: 'exceeded', organizationId, ...quotaOf(usage) };
    await addCall(db, { organizationId, day, surface });
    return { kind: 'ok', organizationId, day, ...quotaOf(counted) };
  } catch (e) {
    console.error('usage count failed', errorName(e));
    return { kind: 'unavailable' };
  }
}

export async function refundCall(db: D1Database, call: Call): Promise<void> {
  try {
    await subtractCall(db, call);
  } catch (e) {
    console.error('usage refund failed', errorName(e));
  }
}
