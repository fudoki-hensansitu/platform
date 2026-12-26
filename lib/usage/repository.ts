import { TAKE_ORDER, amountOf, remainingOf, type Call, type Credit, type DailyUsage, type Month, type Taken } from './domain';

const FROM_LIVE = 'FROM credits WHERE organization_id = ?1 AND (expires_on IS NULL OR expires_on > ?2)';
const LIVE = `SELECT source, granted_micros AS grantedMicros, remaining_micros AS remainingMicros, expires_on AS expiresOn
${FROM_LIVE} ORDER BY ${TAKE_ORDER}`;
const GRANT = `INSERT INTO credits (organization_id, source, granted_micros, remaining_micros, expires_on)
VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT DO NOTHING`;
const TAKE = `WITH lined AS (
  SELECT source, sum(remaining_micros) OVER () AS total, sum(remaining_micros) OVER (ORDER BY ${TAKE_ORDER}) - remaining_micros AS earlier
  ${FROM_LIVE} AND remaining_micros > 0
)
UPDATE credits SET remaining_micros = remaining_micros - min(remaining_micros, ?3 - lined.earlier)
FROM lined WHERE credits.organization_id = ?1 AND credits.source = lined.source AND lined.total >= ?3 AND lined.earlier < ?3
RETURNING source, remaining_micros AS remainingMicros`;
const RECORD = `INSERT INTO usage_daily (organization_id, day, surface, calls, amount_micros)
SELECT ?1, ?2, ?3, 1, ?4 WHERE changes() > 0
ON CONFLICT DO UPDATE SET calls = calls + 1, amount_micros = amount_micros + excluded.amount_micros`;
const GIVE_BACK = `UPDATE credits SET remaining_micros = min(granted_micros, remaining_micros + ?3)
WHERE organization_id = ?1 AND source = ?2`;
const UNRECORD = `UPDATE usage_daily SET calls = max(calls - 1, 0), amount_micros = max(amount_micros - ?4, 0)
WHERE organization_id = ?1 AND day = ?2 AND surface = ?3`;
const DAILY = `SELECT day, surface, amount_micros AS amountMicros, calls
FROM usage_daily WHERE organization_id = ?1 AND day >= ?2 AND day < ?3`;

type Take = Omit<Call, 'taken'> & { priceMicros: number; free: Credit };

export async function takeCall(db: D1Database, { organizationId, day, surface, priceMicros, free }: Take): Promise<{ taken: Taken[]; remainingMicros: number }> {
  const [, live, took] = await db.batch<Credit>([
    db.prepare(GRANT).bind(organizationId, free.source, free.grantedMicros, free.remainingMicros, free.expiresOn),
    db.prepare(LIVE).bind(organizationId, day),
    db.prepare(TAKE).bind(organizationId, day, priceMicros),
    db.prepare(RECORD).bind(organizationId, day, surface, priceMicros),
  ]);
  const left = new Map(took!.results.map(({ source, remainingMicros }) => [source, remainingMicros]));
  const taken = live!.results.flatMap(({ source, remainingMicros }) => {
    const after = left.get(source);
    return after === undefined ? [] : [{ source, amountMicros: remainingMicros - after }];
  });
  return { taken, remainingMicros: remainingOf(live!.results) - amountOf(taken) };
}

export async function giveBackCall(db: D1Database, { organizationId, day, surface, taken }: Call): Promise<void> {
  await db.batch([
    ...taken.map(({ source, amountMicros }) => db.prepare(GIVE_BACK).bind(organizationId, source, amountMicros)),
    db.prepare(UNRECORD).bind(organizationId, day, surface, amountOf(taken)),
  ]);
}

export async function findMonth(db: D1Database, organizationId: string, today: string, month: Month): Promise<{ credits: Credit[]; usage: DailyUsage[] }> {
  const [credits, usage] = await db.batch([db.prepare(LIVE).bind(organizationId, today), db.prepare(DAILY).bind(organizationId, month.from, month.until)]);
  return { credits: credits!.results as Credit[], usage: usage!.results as DailyUsage[] };
}
