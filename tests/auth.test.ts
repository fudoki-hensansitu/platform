import { beforeEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { Hono, type MiddlewareHandler } from 'hono';

const user = { id: 'user_1', email: 'hanako@example.com' };
const signedIn = { authenticated: true, user, sessionId: 'session_1' };
const expired = { authenticated: false, reason: 'invalid_jwt' };

let authenticate: () => Promise<unknown>;
let refresh: () => Promise<unknown>;

class NotFoundException extends Error {}
const created = new Set<string>();
const accounts = { organizations: new Set<string>(), users: new Set<string>(), memberships: new Set<string>() };
let failing: 'organization' | 'user' | 'lookup' | null = null;
const remove = async (kind: 'organization' | 'user', from: Set<string>, id: string) => {
  if (failing === kind) throw new Error('upstream down');
  if (!from.delete(id)) throw new NotFoundException();
};

mock.module('void', () => ({ defineMiddleware: (handler: unknown) => handler }));
mock.module('void/env', () => ({ env: { WORKOS_API_KEY: 'key', WORKOS_CLIENT_ID: 'client', WORKOS_COOKIE_PASSWORD: 'password' } }));
mock.module('@workos-inc/node', () => ({
  NotFoundException,
  WorkOS: class {
    userManagement = {
      loadSealedSession: () => ({ authenticate: () => authenticate(), refresh: () => refresh() }),
      getUser: async (id: string) => {
        if (accounts.users.has(id)) return { id, email: `${id}@example.com` };
        throw new NotFoundException();
      },
      listOrganizationMemberships: async ({ organizationId }: { organizationId: string }) => ({ data: accounts.memberships.has(organizationId) ? [{ organizationId }] : [] }),
      createOrganizationMembership: async ({ organizationId }: { organizationId: string }) => {
        if (!accounts.organizations.has(organizationId)) throw new NotFoundException();
        if (accounts.memberships.has(organizationId)) throw new Error('already a member');
        accounts.memberships.add(organizationId);
      },
      deleteUser: (id: string) => remove('user', accounts.users, id),
    };
    organizations = {
      getOrganizationByExternalId: async (userId: string) => {
        if (failing === 'lookup') throw new Error('upstream down');
        if (accounts.organizations.has(`org_of_${userId}`)) return { id: `org_of_${userId}` };
        throw new NotFoundException();
      },
      createOrganization: async ({ externalId }: { externalId: string }, options?: { idempotencyKey?: string }) => {
        const id = `org_of_${externalId}`;
        if (options?.idempotencyKey && created.has(options.idempotencyKey)) return { id };
        if (options?.idempotencyKey) created.add(options.idempotencyKey);
        if (accounts.organizations.has(id)) throw new Error('external_id already used');
        accounts.organizations.add(id);
        return { id };
      },
      deleteOrganization: async (id: string) => {
        await remove('organization', accounts.organizations, id);
        accounts.memberships.delete(id);
      },
    };
  },
}));

const { default: auth } = (await import('../middleware/02.auth')) as unknown as { default: MiddlewareHandler };

const { deleteAccount, workos } = await import('../lib/workos');
const { ensurePersonalOrganization, resolveOrganization } = await import('../lib/organizations');

const app = new Hono<{ Variables: { current?: { user: { id: string } } } }>()
  .use(auth)
  .all('*', (c) => c.text(`reached as ${c.get('current')?.user.id ?? 'nobody'}`));

const ORIGIN = 'https://platform.example';
const HTML = { accept: 'text/html' };
const SESSION = { cookie: '__Host-session=sealed' };

const request = (path: string, headers: Record<string, string> = {}, method = 'GET') => app.request(`${ORIGIN}${path}`, { method, headers });

describe('ログインの検査', () => {
  beforeEach(() => {
    authenticate = async () => signedIn;
    refresh = async () => ({ authenticated: false, reason: 'invalid_grant', retryable: false });
  });

  it.each(['/', '/login', '/callback', '/logout', '/account/deleted'])('%s はログインなしで通す', async (path) => {
    expect(await (await request(path, HTML)).text()).toBe('reached as nobody');
  });

  it.each(['/api-keys', '/account', '/usage', '/widget-token', '/not-listed'])('%s はログインが無いと頁をログイン前へ戻す', async (path) => {
    const res = await request(path, HTML);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/');
  });

  it('頁でない呼び出しはログインが無いと 401', async () => {
    expect((await request('/widget-token')).status).toBe(401);
  });

  it('ログインしていれば利用者を渡して通す', async () => {
    expect(await (await request('/account', { ...HTML, ...SESSION })).text()).toBe('reached as user_1');
  });

  it('期限が切れたセッションは更新して通し、新しい cookie を置く', async () => {
    authenticate = async () => expired;
    refresh = async () => ({ ...signedIn, sealedSession: 'renewed' });
    const res = await request('/account', { ...HTML, ...SESSION });
    expect(await res.text()).toBe('reached as user_1');
    expect(res.headers.get('set-cookie')).toContain('__Host-session=renewed');
  });

  it('更新できないセッションは cookie を消してログイン前へ戻す', async () => {
    authenticate = async () => expired;
    const res = await request('/account', { ...HTML, ...SESSION });
    expect(res.status).toBe(302);
    expect(res.headers.get('set-cookie')).toMatch(/__Host-session=;.*Max-Age=0/);
  });

  it.each([
    ['セッションの確認', () => (authenticate = () => Promise.reject(new TypeError('fetch failed')))],
    [
      'セッションの更新',
      () => {
        authenticate = async () => expired;
        refresh = async () => ({ authenticated: false, reason: 'server_error', retryable: true });
      },
    ],
  ])('WorkOS に届かず%sができないときは 503 にし、cookie を消さない', async (_name, breakWorkos) => {
    breakWorkos();
    for (const accept of ['text/html', 'application/json']) {
      const res = await request('/account', { accept, ...SESSION });
      expect(res.status).toBe(503);
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });
});

describe('POST の送り元の検査', () => {
  beforeEach(() => {
    authenticate = async () => signedIn;
  });

  it.each([
    ['別の origin', { origin: 'https://evil.example', 'sec-fetch-site': 'same-origin' }],
    ['別の site', { 'sec-fetch-site': 'cross-site' }],
    ['送り元が分からない', {}],
  ] as [string, Record<string, string>][])('%s からの POST は 403', async (_name, headers) => {
    expect((await request('/account/delete', { ...SESSION, ...headers }, 'POST')).status).toBe(403);
    expect((await request('/logout', { ...SESSION, ...headers }, 'POST')).status).toBe(403);
  });

  it.each([
    ['origin', { origin: ORIGIN }],
    ['sec-fetch-site', { 'sec-fetch-site': 'same-origin' }],
  ] as [string, Record<string, string>][])('同じ頁からの POST は %s を見て通す', async (_name, headers) => {
    expect(await (await request('/account/delete', { ...SESSION, ...headers }, 'POST')).text()).toBe('reached as user_1');
  });
});

describe('退会', () => {
  beforeEach(() => {
    failing = null;
    accounts.organizations = new Set(['org_of_user_1', 'org_of_user_2']);
    accounts.users = new Set(['user_1', 'user_2']);
  });

  const remaining = () => [...accounts.organizations, ...accounts.users];

  it('その利用者の organization と利用者だけを消す', async () => {
    await deleteAccount('user_1');
    expect(remaining()).toEqual(['org_of_user_2', 'user_2']);
  });

  it('organization を消せなければ何も消さずに失敗を伝える', async () => {
    failing = 'organization';
    await expect(deleteAccount('user_1')).rejects.toThrow('upstream down');
    expect(remaining()).toEqual(['org_of_user_1', 'org_of_user_2', 'user_1', 'user_2']);
  });

  it('利用者を消せずに終わっても、もう一度で最後まで消える', async () => {
    failing = 'user';
    await expect(deleteAccount('user_1')).rejects.toThrow('upstream down');
    failing = null;
    await deleteAccount('user_1');
    expect(remaining()).toEqual(['org_of_user_2', 'user_2']);
  });

  it('利用者だけが残っても、ログインし直せば organization を作り直す', async () => {
    const user3 = { id: 'user_3', email: 'taro@example.com' };
    accounts.users.add('user_3');
    await ensurePersonalOrganization(workos(), user3);
    failing = 'user';
    await expect(deleteAccount('user_3')).rejects.toThrow('upstream down');
    expect(accounts.organizations.has('org_of_user_3')).toBe(false);
    await ensurePersonalOrganization(workos(), user3);
    expect(accounts.organizations.has('org_of_user_3')).toBe(true);
  });

  it('もう消えている利用者は済んだものとして扱う', async () => {
    await deleteAccount('user_1');
    await deleteAccount('user_1');
    expect(remaining()).toEqual(['org_of_user_2', 'user_2']);
  });
});

describe('利用者から組織を引く', () => {
  beforeEach(() => {
    failing = null;
    accounts.organizations = new Set(['org_of_user_1']);
    accounts.memberships = new Set(['org_of_user_1']);
    accounts.users = new Set(['user_1', 'user_2']);
  });

  it('API キーと同じ、利用者 ID を external ID に持つ組織を返す', async () => {
    expect(await resolveOrganization(workos(), 'user_1')).toEqual({ kind: 'ok', organizationId: 'org_of_user_1' });
  });

  it('platform に入ったことが無い利用者は、同時に来ても組織を1つだけ作って入れる', async () => {
    const verdicts = await Promise.all([resolveOrganization(workos(), 'user_2'), resolveOrganization(workos(), 'user_2')]);
    expect(verdicts).toEqual([
      { kind: 'ok', organizationId: 'org_of_user_2' },
      { kind: 'ok', organizationId: 'org_of_user_2' },
    ]);
    expect(accounts.memberships.has('org_of_user_2')).toBe(true);
  });

  it('退会した利用者の組織は作らない', async () => {
    await deleteAccount('user_1');
    expect(await resolveOrganization(workos(), 'user_1')).toEqual({ kind: 'invalid' });
    expect(accounts.organizations.size).toBe(0);
  });

  it('WorkOS に届かないときは、無効ではなく確かめられないと返す', async () => {
    failing = 'lookup';
    const spy = spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await resolveOrganization(workos(), 'user_1')).toEqual({ kind: 'unavailable' });
      expect(JSON.stringify(spy.mock.calls)).not.toContain('user_1');
    } finally {
      spy.mockRestore();
    }
  });
});
