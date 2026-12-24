import type { ApiKeyVerdict } from './api-keys';

const FREE_MONTHLY_CALLS = 1000;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export type Surface = 'rest' | 'mcp';
export type Quota = { limit: number; used: number; resetAt: string };
export type UseResult =
  | ({ kind: 'ok'; userId: string; day: string } & Quota)
  | ({ kind: 'exceeded'; userId: string } & Quota)
  | { kind: 'invalid' }
  | { kind: 'unavailable' };
export type UsageEntry = { userId: string; day: string; surface: Surface };

const USED = 'SELECT coalesce(sum(calls), 0) FROM usage_daily WHERE user_id = ?1 AND day >= ?2 AND day < ?3';
const LIMIT = `coalesce((SELECT calls FROM monthly_limits WHERE user_id = ?1), ${FREE_MONTHLY_CALLS})`;
const ADD = `INSERT INTO usage_daily (user_id, day, surface, calls)
SELECT ?1, ?4, ?5, 1 WHERE (${USED}) < ${LIMIT}
ON CONFLICT DO UPDATE SET calls = calls + 1 RETURNING calls`;
const READ = `SELECT (${USED}) AS used, ${LIMIT} AS "limit"`;
const SUBTRACT = 'UPDATE usage_daily SET calls = calls - 1 WHERE user_id = ?1 AND day = ?2 AND surface = ?3 AND calls > 0';

const dateOf = (utc: number) => new Date(utc).toISOString().slice(0, 10);

function periodOf(now: Date) {
  const jst = new Date(now.getTime() + JST_OFFSET_MS);
  const year = jst.getUTCFullYear();
  const month = jst.getUTCMonth();
  return { day: dateOf(jst.getTime()), from: dateOf(Date.UTC(year, month)), until: dateOf(Date.UTC(year, month + 1)) };
}

const errorName = (e: unknown) => (e instanceof Error ? e.constructor.name : typeof e);

export async function countCall(db: D1Database, verdict: ApiKeyVerdict, surface: Surface, now = new Date()): Promise<UseResult> {
  if (verdict.kind !== 'ok') return verdict;
  const { userId } = verdict;
  const { day, from, until } = periodOf(now);
  try {
    const [added, read] = await db.batch<{ used: number; limit: number }>([
      db.prepare(ADD).bind(userId, from, until, day, surface),
      db.prepare(READ).bind(userId, from, until),
    ]);
    const { used, limit } = read!.results[0]!;
    const quota = { limit, used, resetAt: `${until}T00:00:00+09:00` };
    return added!.results.length > 0 ? { kind: 'ok', userId, day, ...quota } : { kind: 'exceeded', userId, ...quota };
  } catch (e) {
    console.error('usage count failed', errorName(e));
    return { kind: 'unavailable' };
  }
}

export async function refundCall(db: D1Database, { userId, day, surface }: UsageEntry): Promise<void> {
  try {
    await db.prepare(SUBTRACT).bind(userId, day, surface).run();
  } catch (e) {
    console.error('usage refund failed', errorName(e));
  }
}
