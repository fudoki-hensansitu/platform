import { Database } from 'bun:sqlite';
import { beforeEach, describe, expect, it, spyOn } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import type { ApiKeyVerdict } from '../lib/api-keys';
import { countCall, readUsage, refundCall } from '../lib/usage/usecase';
import { cachedVerdict, type VerdictCache } from '../lib/verdict';

const MIGRATIONS = new URL('../db/migrations/', import.meta.url);
const migration = readdirSync(MIGRATIONS)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => readFileSync(new URL(name, MIGRATIONS), 'utf8'))
  .join('\n');

const ok = (organizationId: string): ApiKeyVerdict => ({ kind: 'ok', userId: 'user_1', organizationId, permissions: [] });
const at = (jst: string) => new Date(`${jst}+09:00`);
const NOON = at('2026-12-24T12:00:00');

let sqlite: Database;
let db: D1Database;

beforeEach(() => {
  sqlite = new Database(':memory:');
  sqlite.exec(migration);
  const statement = (sql: string, params: string[] = []) => ({
    bind: (...values: string[]) => statement(sql, values),
    run: async () => void sqlite.query(sql).run(...params),
    all: () => ({ results: sqlite.query(sql).all(...params) }),
  });
  db = {
    prepare: (sql: string) => statement(sql),
    batch: async (statements: ReturnType<typeof statement>[]) => sqlite.transaction(() => statements.map((s) => s.all()))(),
  } as unknown as D1Database;
});

const seed = (organizationId: string, day: string, surface: string, calls: number) =>
  sqlite.query('INSERT INTO usage_daily VALUES (?, ?, ?, ?)').run(organizationId, day, surface, calls);
const callsOf = (organizationId: string, day: string) =>
  (sqlite.query("SELECT calls FROM usage_daily WHERE organization_id = ? AND day = ? AND surface = 'rest'").get(organizationId, day) as { calls: number } | null)?.calls;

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
const brokenDb = { prepare: () => ({ bind: () => ({ run: down }) }), batch: down } as unknown as D1Database;

describe('countCall', () => {
  it('counts each organization on its own and reports the month so far', async () => {
    seed('org_1', '2026-12-01', 'mcp', 5);
    seed('org_2', '2026-12-24', 'rest', 900);
    await countCall(db, ok('org_1'), 'rest', NOON);
    expect(await countCall(db, ok('org_1'), 'rest', NOON)).toEqual({
      code: 'OK',
      call: { organizationId: 'org_1', day: '2026-12-24', surface: 'rest' },
      quota: { limit: 1000, used: 7, resetTime: '2027-01-01T00:00:00+09:00' },
    });
    expect(callsOf('org_1', '2026-12-24')).toBe(2);
  });

  it('stops at the limit across surfaces and leaves the count alone', async () => {
    seed('org_1', '2026-12-01', 'mcp', 400);
    seed('org_1', '2026-12-24', 'rest', 599);
    expect(await countCall(db, ok('org_1'), 'rest', NOON)).toMatchObject({ code: 'OK', quota: { used: 1000 } });
    expect(await countCall(db, ok('org_1'), 'rest', NOON)).toEqual({
      code: 'RESOURCE_EXHAUSTED',
      organizationId: 'org_1',
      quota: { limit: 1000, used: 1000, resetTime: '2027-01-01T00:00:00+09:00' },
    });
    expect(callsOf('org_1', '2026-12-24')).toBe(600);
  });

  it('counts MCP calls on their own row of the same quota', async () => {
    seed('org_1', '2026-12-24', 'rest', 998);
    expect(await countCall(db, ok('org_1'), 'mcp', NOON)).toMatchObject({ code: 'OK', call: { surface: 'mcp' }, quota: { used: 999 } });
    expect(await countCall(db, ok('org_1'), 'rest', NOON)).toMatchObject({ code: 'OK', quota: { used: 1000 } });
    expect(await countCall(db, ok('org_1'), 'mcp', NOON)).toMatchObject({ code: 'RESOURCE_EXHAUSTED', quota: { used: 1000 } });
    expect((await readUsage(db, 'org_1', NOON))?.surfaces).toEqual({ rest: 999, mcp: 1 });
  });

  it('starts a new day and month at midnight in Japan', async () => {
    seed('org_1', '2026-12-31', 'rest', 999);
    expect(await countCall(db, ok('org_1'), 'rest', at('2026-12-31T23:59:59'))).toMatchObject({ code: 'OK', call: { day: '2026-12-31' }, quota: { used: 1000 } });
    expect(await countCall(db, ok('org_1'), 'rest', at('2027-01-01T00:00:00'))).toMatchObject({
      code: 'OK',
      call: { day: '2027-01-01' },
      quota: { used: 1, resetTime: '2027-02-01T00:00:00+09:00' },
    });
    expect(await countCall(db, ok('org_1'), 'rest', at('2026-12-31T23:59:59'))).toMatchObject({ code: 'RESOURCE_EXHAUSTED', quota: { used: 1000 } });
  });

  it('lets only the remaining calls through when called side by side', async () => {
    seed('org_1', '2026-12-24', 'rest', 960);
    const results = await Promise.all(Array.from({ length: 102 }, () => countCall(db, ok('org_1'), 'rest', NOON)));
    expect(results.filter((r) => r.code === 'OK')).toHaveLength(40);
    expect(callsOf('org_1', '2026-12-24')).toBe(1000);
  });

  it('does not count when the key is invalid or could not be checked', async () => {
    expect(await countCall(brokenDb, { kind: 'invalid' }, 'rest', NOON)).toEqual({ code: 'UNAUTHENTICATED' });
    expect(await countCall(brokenDb, { kind: 'unavailable' }, 'rest', NOON)).toEqual({ code: 'UNAVAILABLE' });
  });

  it('reports unavailable when D1 fails, without logging the organization', async () => {
    const logged = await errorsOf(async () => expect(await countCall(brokenDb, ok('org_1'), 'rest', NOON)).toEqual({ code: 'UNAVAILABLE' }));
    expect(logged).toContain('TypeError');
    expect(logged).not.toContain('org_1');
  });
});

describe('members of one organization', () => {
  it('share one count', async () => {
    const as = (userId: string): ApiKeyVerdict => ({ kind: 'ok', userId, organizationId: 'org_1', permissions: [] });
    await countCall(db, as('user_1'), 'rest', NOON);
    expect(await countCall(db, as('user_2'), 'rest', NOON)).toMatchObject({ code: 'OK', call: { organizationId: 'org_1' }, quota: { used: 2 } });
  });
});

describe('refundCall', () => {
  const entry = { organizationId: 'org_1', day: '2026-12-24', surface: 'rest' } as const;

  it('takes back one call and never goes below zero', async () => {
    seed('org_1', '2026-12-24', 'rest', 1);
    await refundCall(db, entry);
    await refundCall(db, entry);
    await refundCall(db, { ...entry, day: '2026-12-23' });
    expect(callsOf('org_1', '2026-12-24')).toBe(0);
    expect(callsOf('org_1', '2026-12-23')).toBeUndefined();
  });

  it('does not throw when D1 fails, without logging the organization', async () => {
    const logged = await errorsOf(() => refundCall(brokenDb, entry));
    expect(logged).toContain('TypeError');
    expect(logged).not.toContain('org_1');
  });
});

describe('readUsage', () => {
  it('fills every day of the month so far, for that organization only', async () => {
    seed('org_1', '2026-11-30', 'rest', 50);
    seed('org_1', '2026-12-02', 'rest', 12);
    seed('org_1', '2026-12-02', 'mcp', 3);
    seed('org_2', '2026-12-01', 'rest', 9);
    expect(await readUsage(db, 'org_1', at('2026-12-03T00:00:00'))).toEqual({
      limit: 1000,
      used: 15,
      resetTime: '2027-01-01T00:00:00+09:00',
      surfaces: { rest: 12, mcp: 3 },
      days: [
        { date: '2026-12-01', calls: 0 },
        { date: '2026-12-02', calls: 15 },
        { date: '2026-12-03', calls: 0 },
      ],
    });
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
