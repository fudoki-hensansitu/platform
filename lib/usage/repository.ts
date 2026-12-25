import { FREE_MONTHLY_CALLS, type Call, type DailyCalls, type Month, type MonthlyUsage, type SurfaceCalls } from './domain';

const USED = 'SELECT coalesce(sum(calls), 0) FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3';
const ADD_WITHIN_LIMIT = `INSERT INTO usage_daily (organization_id, day, surface, calls)
SELECT ?1, ?5, ?6, 1 WHERE (${USED}) < ?4
ON CONFLICT DO UPDATE SET calls = calls + 1 RETURNING calls`;
const FIND = `SELECT (${USED}) AS used`;
const SURFACES = `SELECT coalesce(sum(calls) FILTER (WHERE surface = 'rest'), 0) AS rest, coalesce(sum(calls) FILTER (WHERE surface = 'mcp'), 0) AS mcp
FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3`;
const DAYS = 'SELECT day AS date, sum(calls) AS calls FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3 GROUP BY day';
const SUBTRACT = 'UPDATE usage_daily SET calls = calls - 1 WHERE organization_id = ?1 AND day = ?2 AND surface = ?3 AND calls > 0';

export async function addCallWithinLimit(db: D1Database, { organizationId, day, surface }: Call, month: Month): Promise<{ added: boolean; usage: MonthlyUsage }> {
  const period = [organizationId, month.from, month.until] as const;
  const [added, found] = await db.batch<{ used: number }>([
    db.prepare(ADD_WITHIN_LIMIT).bind(...period, FREE_MONTHLY_CALLS, day, surface),
    db.prepare(FIND).bind(...period),
  ]);
  return { added: added!.results.length > 0, usage: { month, ...found!.results[0]! } };
}

export async function subtractCall(db: D1Database, { organizationId, day, surface }: Call): Promise<void> {
  await db.prepare(SUBTRACT).bind(organizationId, day, surface).run();
}

export async function findMonth(db: D1Database, organizationId: string, month: Month): Promise<{ surfaces: SurfaceCalls; counted: DailyCalls[] }> {
  const [counted, surfaces] = await db.batch([
    db.prepare(DAYS).bind(organizationId, month.from, month.until),
    db.prepare(SURFACES).bind(organizationId, month.from, month.until),
  ]);
  return { surfaces: surfaces!.results[0] as SurfaceCalls, counted: counted!.results as DailyCalls[] };
}
