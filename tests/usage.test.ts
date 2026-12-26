import { Database } from 'bun:sqlite';
import { beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import type { ApiKeyVerdict } from '../lib/api-keys';
import { priceClassOf, withCalls, withTaken } from '../lib/usage/calls-contract';
import { PRICES, dayOf, freeCreditOf, monthOf } from '../lib/usage/domain';
import { takeCall } from '../lib/usage/repository';
import { countCall, readUsage, refundCall } from '../lib/usage/usecase';
import { cachedVerdict, type VerdictCache } from '../lib/verdict';

const MIGRATIONS = new URL('../db/migrations/', import.meta.url);
const migrations = readdirSync(MIGRATIONS)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => readFileSync(new URL(name, MIGRATIONS), 'utf8'));

const ok = (organizationId: string): ApiKeyVerdict => ({ kind: 'ok', userId: 'user_1', organizationId, permissions: [] });
const at = (jst: string) => new Date(`${jst}+09:00`);
const NOON = at('2026-12-24T12:00:00');
const JANUARY = at('2027-01-01T00:00:00');
const TODAY = '2026-12-24';
const RESET = '2027-01-01T00:00:00+09:00';
const DECEMBER = 'free:2026-12';
const YEN = 1_000_000;
const REST = { surface: 'rest', priceClass: 'standard' } as const;
const MCP = { surface: 'mcp', priceClass: 'standard' } as const;

let sqlite: Database;
let db: D1Database;

beforeEach(() => {
  sqlite = new Database(':memory:');
  for (const sql of migrations) sqlite.exec(sql);
  const statement = (sql: string, params: (string | number | null)[] = []) => ({
    bind: (...values: (string | number | null)[]) => statement(sql, values),
    all: () => ({ results: sqlite.query(sql).all(...params) }),
  });
  db = {
    prepare: (sql: string) => statement(sql),
    batch: async (statements: ReturnType<typeof statement>[]) => sqlite.transaction(() => statements.map((s) => s.all()))(),
  } as unknown as D1Database;
});

const credit = (organizationId: string, source: string, remainingYen: number, expiresOn: string | null = null, grantedYen = 100) =>
  sqlite.query('INSERT INTO credits VALUES (?, ?, ?, ?, ?)').run(organizationId, source, grantedYen * YEN, remainingYen * YEN, expiresOn);
const freeLeft = (organizationId: string, remainingYen: number) => credit(organizationId, DECEMBER, remainingYen, '2027-01-01');
const use = (organizationId: string, day: string, surface: string, yen: number, calls = Math.round(yen * 10)) =>
  sqlite.query('INSERT INTO usage_daily (organization_id, day, surface, calls, amount_micros) VALUES (?, ?, ?, ?, ?)').run(organizationId, day, surface, calls, yen * YEN);
const recorded = (organizationId: string, day: string, surface = 'rest') =>
  sqlite.query('SELECT amount_micros AS amountMicros, calls FROM usage_daily WHERE organization_id = ? AND day = ? AND surface = ?').get(organizationId, day, surface);
const left = (organizationId: string) =>
  Object.fromEntries(sqlite.query<{ source: string; yen: number }, [string]>('SELECT source, remaining_micros / 1e6 AS yen FROM credits WHERE organization_id = ?').all(organizationId).map(({ source, yen }) => [source, yen]));

const callAt = (yen: number, day = TODAY) => takeCall(db, { organizationId: 'org_1', day, surface: 'rest', priceMicros: yen * YEN, free: freeCreditOf(monthOf(day)) });

async function errorsOf(work: () => Promise<unknown>): Promise<string> {
  const spy = spyOn(console, 'error').mockImplementation(() => {});
  try {
    await work();
    return JSON.stringify(spy.mock.calls);
  } finally {
    spy.mockRestore();
  }
}

const down = () => Promise.reject(new TypeError('down org_1'));
const brokenDb = { prepare: () => ({ bind: () => ({}) }), batch: down } as unknown as D1Database;

describe('countCall', () => {
  it('hands out 100 yen on the first call of the month and takes the price from it', async () => {
    freeLeft('org_2', 5);
    await countCall(db, ok('org_1'), REST, NOON);
    expect(await countCall(db, ok('org_1'), REST, NOON)).toEqual({
      code: 'OK',
      call: { organizationId: 'org_1', day: TODAY, surface: 'rest', taken: [{ source: DECEMBER, amountMicros: 100_000 }] },
      balance: { remainingMicros: 99_800_000, freeResetTime: RESET },
    });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 200_000, calls: 2 });
    expect(left('org_2')).toEqual({ [DECEMBER]: 5 });
  });

  it('lets calls through until exactly nothing is left, then stops both surfaces and leaves the record alone', async () => {
    freeLeft('org_1', 0.2);
    expect(await countCall(db, ok('org_1'), REST, NOON)).toMatchObject({ code: 'OK', balance: { remainingMicros: 100_000 } });
    expect(await countCall(db, ok('org_1'), REST, NOON)).toMatchObject({ code: 'OK', balance: { remainingMicros: 0 } });
    const exhausted = { code: 'RESOURCE_EXHAUSTED', organizationId: 'org_1', priceMicros: 100_000, balance: { remainingMicros: 0, freeResetTime: RESET } } as const;
    expect(await countCall(db, ok('org_1'), REST, NOON)).toEqual(exhausted);
    expect(await countCall(db, ok('org_1'), MCP, NOON)).toEqual(exhausted);
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 200_000, calls: 2 });
    expect(recorded('org_1', TODAY, 'mcp')).toBeNull();
  });

  it('lets only what the balance covers through when called side by side', async () => {
    freeLeft('org_1', 4);
    const results = await Promise.all(Array.from({ length: 102 }, () => countCall(db, ok('org_1'), REST, NOON)));
    expect(results.filter((r) => r.code === 'OK')).toHaveLength(40);
    expect(left('org_1')).toEqual({ [DECEMBER]: 0 });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 4 * YEN, calls: 40 });
  });

  it('hands out a new 100 yen at midnight in Japan on the first of the month', async () => {
    freeLeft('org_1', 0.1);
    expect(await countCall(db, ok('org_1'), REST, at('2026-12-31T23:59:59'))).toMatchObject({ code: 'OK', call: { day: '2026-12-31' } });
    expect(await countCall(db, ok('org_1'), REST, at('2026-12-31T23:59:59'))).toMatchObject({ code: 'RESOURCE_EXHAUSTED' });
    expect(await countCall(db, ok('org_1'), REST, JANUARY)).toEqual({
      code: 'OK',
      call: { organizationId: 'org_1', day: '2027-01-01', surface: 'rest', taken: [{ source: 'free:2027-01', amountMicros: 100_000 }] },
      balance: { remainingMicros: 99_900_000, freeResetTime: '2027-02-01T00:00:00+09:00' },
    });
  });

  it('does not carry the free tier over, but keeps credit without an expiry', async () => {
    freeLeft('org_1', 60);
    credit('org_1', 'grant:1', 30);
    expect(await countCall(db, ok('org_1'), REST, JANUARY)).toMatchObject({ code: 'OK', balance: { remainingMicros: 129_900_000 } });
  });

  it('keeps going on added credit after the free tier is gone', async () => {
    freeLeft('org_1', 0);
    credit('org_1', 'grant:1', 500, null, 500);
    expect(await countCall(db, ok('org_1'), REST, NOON)).toMatchObject({
      code: 'OK',
      call: { taken: [{ source: 'grant:1', amountMicros: 100_000 }] },
      balance: { remainingMicros: 499_900_000 },
    });
  });

  it('refuses a price class without a price and takes nothing', async () => {
    await errorsOf(async () => {
      for (const priceClass of ['heavy', 'toString', '__proto__', '']) {
        expect(await countCall(db, ok('org_1'), { surface: 'rest', priceClass }, NOON)).toEqual({ code: 'UNAVAILABLE' });
      }
    });
    expect(left('org_1')).toEqual({});
    expect(recorded('org_1', TODAY)).toBeNull();
  });

  it('does not count when the key is invalid or could not be checked', async () => {
    expect(await countCall(brokenDb, { kind: 'invalid' }, REST, NOON)).toEqual({ code: 'UNAUTHENTICATED' });
    expect(await countCall(brokenDb, { kind: 'unavailable' }, REST, NOON)).toEqual({ code: 'UNAVAILABLE' });
  });

  it('reports unavailable when D1 fails, without logging the organization', async () => {
    const logged = await errorsOf(async () => expect(await countCall(brokenDb, ok('org_1'), REST, NOON)).toEqual({ code: 'UNAVAILABLE' }));
    expect(logged).toContain('TypeError');
    expect(logged).not.toContain('org_1');
  });
});

describe('members of one organization', () => {
  it('share one balance', async () => {
    const as = (userId: string): ApiKeyVerdict => ({ kind: 'ok', userId, organizationId: 'org_1', permissions: [] });
    await countCall(db, as('user_1'), REST, NOON);
    expect(await countCall(db, as('user_2'), REST, NOON)).toMatchObject({ code: 'OK', call: { organizationId: 'org_1' }, balance: { remainingMicros: 99_800_000 } });
  });
});

describe('prices', () => {
  it('are whole millionths of a yen, never zero', () => {
    for (const price of Object.values(PRICES)) expect(Number.isInteger(price) && price >= 1).toBe(true);
  });
});

describe('a call at another price', () => {
  it('stops when less than its price is left, while a cheaper call goes through', async () => {
    freeLeft('org_1', 3);
    expect(await callAt(5)).toEqual({ taken: [], remainingMicros: 3 * YEN });
    expect(await callAt(0.1)).toEqual({ taken: [{ source: DECEMBER, amountMicros: 100_000 }], remainingMicros: 2_900_000 });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 100_000, calls: 1 });
  });

  it('takes from the credit that expires first, then by source, and from the one without an expiry last', async () => {
    credit('org_1', 'a-charge', 100);
    credit('org_1', 'grant:2', 2, '2027-03-01');
    credit('org_1', 'grant:1', 2, '2027-03-01');
    credit('org_1', 'grant:0', 9, TODAY);
    freeLeft('org_1', 2.9);
    expect(await callAt(5)).toEqual({
      taken: [
        { source: DECEMBER, amountMicros: 2_900_000 },
        { source: 'grant:1', amountMicros: 2 * YEN },
        { source: 'grant:2', amountMicros: 100_000 },
      ],
      remainingMicros: 101_900_000,
    });
    await callAt(5);
    expect(left('org_1')).toEqual({ [DECEMBER]: 0, 'grant:0': 9, 'grant:1': 0, 'grant:2': 0, 'a-charge': 96.9 });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 10 * YEN, calls: 2 });
  });
});

describe('refundCall', () => {
  const call = { organizationId: 'org_1', day: TODAY, surface: 'rest' } as const;

  it('puts a split call back where it came from, whatever the price is now', async () => {
    freeLeft('org_1', 2.9);
    credit('org_1', 'charge:1', 1000, null, 1000);
    const { taken } = await callAt(5);
    expect(left('org_1')).toEqual({ [DECEMBER]: 0, 'charge:1': 997.9 });
    await callAt(0.1);
    await refundCall(db, { ...call, taken });
    expect(left('org_1')).toEqual({ [DECEMBER]: 2.9, 'charge:1': 999.9 });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 100_000, calls: 1 });
  });

  it('never returns more than was granted, nor takes the record below zero', async () => {
    const counted = await countCall(db, ok('org_1'), REST, NOON);
    if (counted.code !== 'OK') throw new Error(counted.code);
    await refundCall(db, counted.call);
    await refundCall(db, counted.call);
    expect(left('org_1')).toEqual({ [DECEMBER]: 100 });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 0, calls: 0 });
  });

  it('takes back the amount and the call even when the other is already zero', async () => {
    use('org_1', TODAY, 'rest', 0.3, 0);
    use('org_2', TODAY, 'rest', 0, 3);
    const taken = [{ source: DECEMBER, amountMicros: 100_000 }];
    await refundCall(db, { ...call, taken });
    await refundCall(db, { ...call, organizationId: 'org_2', taken });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 200_000, calls: 0 });
    expect(recorded('org_2', TODAY)).toEqual({ amountMicros: 0, calls: 2 });
  });

  it('returns a call from last month to the expired month, not to this one', async () => {
    const last = await countCall(db, ok('org_1'), REST, at('2026-12-31T23:59:59'));
    if (last.code !== 'OK') throw new Error(last.code);
    await countCall(db, ok('org_1'), REST, JANUARY);
    await refundCall(db, last.call);
    expect(left('org_1')).toEqual({ [DECEMBER]: 100, 'free:2027-01': 99.9 });
    expect(await countCall(db, ok('org_1'), REST, JANUARY)).toMatchObject({ code: 'OK', balance: { remainingMicros: 99_800_000 } });
  });

  it('does not throw when D1 fails, without logging the organization', async () => {
    const logged = await errorsOf(() => refundCall(brokenDb, { ...call, taken: [] }));
    expect(logged).toContain('TypeError');
    expect(logged).not.toContain('org_1');
  });
});

describe('a caller that still counts calls', () => {
  const count = async () => withCalls(await countCall(db, ok('org_1'), { surface: 'rest', priceClass: priceClassOf({}) }, NOON));

  it('is charged the standard price and still gets the number of calls', async () => {
    freeLeft('org_1', 0.2);
    expect(await count()).toMatchObject({ code: 'OK', quota: { limit: 1000, used: 999, resetTime: RESET } });
    expect(await count()).toMatchObject({ code: 'OK', quota: { limit: 1000, used: 1000 } });
    expect(await count()).toMatchObject({ code: 'RESOURCE_EXHAUSTED', organizationId: 'org_1', quota: { limit: 1000, used: 1000, resetTime: RESET } });
  });

  it('gets at least one call used when added credit goes beyond the free tier', async () => {
    credit('org_1', 'grant:1', 500, null, 500);
    expect(await count()).toMatchObject({ code: 'OK', quota: { limit: 1000, used: 1 } });
  });

  it('returns 0.1 yen to the free tier of that day when the refund does not say where it came from', async () => {
    await count();
    await countCall(db, ok('org_1'), REST, JANUARY);
    await refundCall(db, withTaken({ organizationId: 'org_1', day: TODAY, surface: 'rest' }));
    expect(left('org_1')).toEqual({ [DECEMBER]: 100, 'free:2027-01': 99.9 });
    expect(recorded('org_1', TODAY)).toEqual({ amountMicros: 0, calls: 0 });
  });

  it('returns the given amounts when the refund says where they came from', async () => {
    freeLeft('org_1', 0);
    credit('org_1', 'grant:1', 1);
    await refundCall(db, withTaken({ organizationId: 'org_1', day: TODAY, surface: 'rest', taken: [{ source: 'grant:1', amountMicros: 5 * YEN }] }));
    expect(left('org_1')).toEqual({ [DECEMBER]: 0, 'grant:1': 6 });
  });
});

describe('the migration that adds credits', () => {
  const added = migrations.findIndex((sql) => sql.includes('CREATE TABLE `credits`'));
  const migrateAt = (utc: string, rows: string) => {
    sqlite = new Database(':memory:');
    for (const sql of migrations.slice(0, added)) sqlite.exec(sql);
    if (rows) sqlite.exec(`INSERT INTO usage_daily (organization_id, day, surface, calls) VALUES ${rows}`);
    sqlite.exec(migrations[added]!.replaceAll("'now'", `'${utc}'`));
    return sqlite.query('SELECT organization_id AS org, source, granted_micros / 1e6 AS granted, remaining_micros / 1e6 AS remaining, expires_on AS expiresOn FROM credits ORDER BY org').all();
  };

  it('fills the amounts and takes what each organization used this month from its free tier', () => {
    const rows = `('org_1', '2026-11-30', 'rest', 700), ('org_1', '2026-12-01', 'rest', 300), ('org_1', '2026-12-26', 'mcp', 40), ('org_1', '2026-12-26', 'rest', 0),
      ('org_2', '2026-12-26', 'rest', 1003), ('org_3', '2026-11-30', 'rest', 5)`;
    expect(migrateAt('2026-12-26 03:00:00', rows)).toEqual([
      { org: 'org_1', source: DECEMBER, granted: 100, remaining: 66, expiresOn: '2027-01-01' },
      { org: 'org_2', source: DECEMBER, granted: 100, remaining: 0, expiresOn: '2027-01-01' },
    ]);
    expect(recorded('org_1', '2026-11-30')).toEqual({ amountMicros: 70 * YEN, calls: 700 });
    expect(recorded('org_1', '2026-12-26')).toEqual({ amountMicros: 0, calls: 0 });
  });

  it('goes by the month in Japan', () => {
    const rows = "('org_1', '2026-12-31', 'rest', 300), ('org_1', '2027-01-01', 'rest', 10)";
    expect(migrateAt('2026-12-31 14:59:59', rows)).toMatchObject([{ source: DECEMBER, remaining: 70, expiresOn: '2027-01-01' }]);
    expect(migrateAt('2026-12-31 15:00:00', rows)).toMatchObject([{ source: 'free:2027-01', remaining: 99, expiresOn: '2027-02-01' }]);
  });

  it('writes the same row a call made at that time looks for', async () => {
    sqlite.exec('DELETE FROM credits');
    const now = new Date();
    const day = dayOf(now);
    use('org_1', day, 'rest', 0, 300);
    const [, ...statements] = migrations[added]!.split('--> statement-breakpoint').filter((sql) => !sql.includes('ALTER TABLE'));
    for (const sql of statements) sqlite.exec(sql);
    await countCall(db, ok('org_1'), REST, now);
    expect(left('org_1')).toEqual({ [freeCreditOf(monthOf(day)).source]: 69.9 });
  });
});

describe('readUsage', () => {
  it('fills every day of the month so far, for that organization only', async () => {
    freeLeft('org_1', 93.7);
    freeLeft('org_2', 99.1);
    use('org_1', '2026-11-30', 'rest', 5);
    use('org_1', '2026-12-02', 'rest', 1.2);
    use('org_1', '2026-12-02', 'mcp', 5, 1);
    use('org_1', '2026-12-03', 'rest', 0.1);
    use('org_2', '2026-12-01', 'rest', 0.9);
    expect(await readUsage(db, 'org_1', at('2026-12-04T00:00:00'))).toEqual({
      remainingMicros: 93_700_000,
      free: { grantedMicros: 100_000_000, remainingMicros: 93_700_000, resetTime: RESET },
      usedMicros: 6_300_000,
      surfaces: [
        { surface: 'rest', amountMicros: 1_300_000, calls: 13 },
        { surface: 'mcp', amountMicros: 5_000_000, calls: 1 },
      ],
      days: [
        { date: '2026-12-01', amountMicros: 0 },
        { date: '2026-12-02', amountMicros: 6_200_000 },
        { date: '2026-12-03', amountMicros: 100_000 },
        { date: '2026-12-04', amountMicros: 0 },
      ],
    });
  });

  it('shows this month as 100 yen before the first call, without writing it', async () => {
    freeLeft('org_1', 3);
    credit('org_1', 'grant:1', 20);
    expect(await readUsage(db, 'org_1', JANUARY)).toMatchObject({
      remainingMicros: 120 * YEN,
      free: { grantedMicros: 100 * YEN, remainingMicros: 100 * YEN, resetTime: '2027-02-01T00:00:00+09:00' },
      usedMicros: 0,
    });
    expect(left('org_1')).toEqual({ [DECEMBER]: 3, 'grant:1': 20 });
  });

  it('adds the credit that has not expired to what is left, apart from the free tier', async () => {
    freeLeft('org_1', 0);
    credit('org_1', 'grant:1', 20);
    credit('org_1', 'grant:0', 7, TODAY);
    expect(await readUsage(db, 'org_1', NOON)).toMatchObject({ remainingMicros: 20 * YEN, free: { remainingMicros: 0 } });
  });

  it('returns null when D1 fails, so the page does not show zero', async () => {
    const logged = await errorsOf(async () => expect(await readUsage(brokenDb, 'org_1', NOON)).toBeNull());
    expect(logged).not.toContain('org_1');
  });
});

describe('cachedVerdict', () => {
  const setup = (...verdicts: ApiKeyVerdict[]) => {
    const stored = new Map<string, Response>();
    const cache = {
      match: async (url: string) => stored.get(url)?.clone(),
      put: async (url: string, response: Response) => void stored.set(url, response),
    } as unknown as VerdictCache;
    let asked = 0;
    const check = (key: unknown) => cachedVerdict(async () => cache, key, async () => verdicts[asked++]!);
    return { stored, check, asked: () => asked };
  };

  for (const verdict of [ok('org_1'), { kind: 'invalid' }] as const) {
    it(`remembers ${verdict.kind} for five minutes, without storing the key`, async () => {
      const { stored, check, asked } = setup(verdict);
      expect(await check('sk_secret_value')).toEqual(verdict);
      expect(await check('sk_secret_value')).toEqual(verdict);
      expect(asked()).toBe(1);
      const [[url, response]] = [...stored] as [[string, Response]];
      expect(url).not.toContain('sk_secret_value');
      expect(response.headers.get('cache-control')).toBe('max-age=300');
    });
  }

  it('asks again after unavailable, and for another key', async () => {
    const { check, asked } = setup({ kind: 'unavailable' }, ok('org_1'), { kind: 'invalid' });
    expect(await check('sk_1')).toEqual({ kind: 'unavailable' });
    expect(await check('sk_1')).toEqual(ok('org_1'));
    expect(await check('sk_2')).toEqual({ kind: 'invalid' });
    expect(asked()).toBe(3);
  });

  it('still answers when the cache is down', async () => {
    const down = () => Promise.reject(new TypeError('cache down sk_1'));
    const opens = [down, async () => ({ match: down, put: down }) as unknown as VerdictCache];
    const logged = await errorsOf(async () => {
      for (const open of opens) expect(await cachedVerdict(open, 'sk_1', async () => ok('org_1'))).toEqual(ok('org_1'));
    });
    expect(logged).toContain('TypeError');
    expect(logged).not.toContain('sk_1');
  });

  it('rejects a malformed key without looking it up', async () => {
    const { check, asked } = setup();
    for (const key of [undefined, 1, '', 'x'.repeat(1025)]) expect(await check(key)).toEqual({ kind: 'invalid' });
    expect(asked()).toBe(0);
  });
});
