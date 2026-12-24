import { monthlyUsage, type Call, type Month, type MonthlyUsage } from './domain';

const FIND = `SELECT
  (SELECT coalesce(sum(calls), 0) FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3) AS used,
  (SELECT calls FROM monthly_limits WHERE organization_id = ?1) AS raisedLimit`;
const ADD = 'INSERT INTO usage_daily (organization_id, day, surface, calls) VALUES (?1, ?2, ?3, 1) ON CONFLICT DO UPDATE SET calls = calls + 1';
const SUBTRACT = 'UPDATE usage_daily SET calls = calls - 1 WHERE organization_id = ?1 AND day = ?2 AND surface = ?3 AND calls > 0';

export async function findMonthlyUsage(db: D1Database, organizationId: string, month: Month): Promise<MonthlyUsage> {
  const row = await db.prepare(FIND).bind(organizationId, month.from, month.until).first<{ used: number; raisedLimit: number | null }>();
  return monthlyUsage(organizationId, month, row!.used, row!.raisedLimit);
}

export async function addCall(db: D1Database, { organizationId, day, surface }: Call): Promise<void> {
  await db.prepare(ADD).bind(organizationId, day, surface).run();
}

export async function subtractCall(db: D1Database, { organizationId, day, surface }: Call): Promise<void> {
  await db.prepare(SUBTRACT).bind(organizationId, day, surface).run();
}
