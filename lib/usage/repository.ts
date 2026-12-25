import { FREE_MONTHLY_CALLS, type Call, type DailyCalls, type Month, type MonthlyUsage } from './domain';

const USED = 'SELECT coalesce(sum(calls), 0) FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3';
const LIMIT = 'coalesce((SELECT calls FROM monthly_limits WHERE organization_id = ?1), ?4)';
const ADD_WITHIN_LIMIT = `INSERT INTO usage_daily (organization_id, day, surface, calls)
SELECT ?1, ?5, ?6, 1 WHERE (${USED}) < ${LIMIT}
ON CONFLICT DO UPDATE SET calls = calls + 1 RETURNING calls`;
const FIND = `SELECT (${USED}) AS used, ${LIMIT} AS "limit"`;
const DAYS = 'SELECT day AS date, sum(calls) AS calls FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3 GROUP BY day';
const SUBTRACT = 'UPDATE usage_daily SET calls = calls - 1 WHERE organization_id = ?1 AND day = ?2 AND surface = ?3 AND calls > 0';

export async function addCallWithinLimit(db: D1Database, { organizationId, day, surface }: Call, month: Month): Promise<{ added: boolean; usage: MonthlyUsage }> {
  const period = [organizationId, month.from, month.until, FREE_MONTHLY_CALLS] as const;
  const [added, found] = await db.batch<{ used: number; limit: number }>([
    db.prepare(ADD_WITHIN_LIMIT).bind(...period, day, surface),
    db.prepare(FIND).bind(...period),
  ]);
  return { added: added!.results.length > 0, usage: { month, ...found!.results[0]! } };
}

export async function subtractCall(db: D1Database, { organizationId, day, surface }: Call): Promise<void> {
  await db.prepare(SUBTRACT).bind(organizationId, day, surface).run();
}

export async function findMonth(db: D1Database, organizationId: string, month: Month): Promise<{ usage: MonthlyUsage; counted: DailyCalls[] }> {
  const [counted, found] = await db.batch([
    db.prepare(DAYS).bind(organizationId, month.from, month.until),
    db.prepare(FIND).bind(organizationId, month.from, month.until, FREE_MONTHLY_CALLS),
  ]);
  return { usage: { month, ...(found!.results[0] as { used: number; limit: number }) }, counted: counted!.results as DailyCalls[] };
}
