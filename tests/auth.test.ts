import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { Hono, type MiddlewareHandler } from 'hono';

const user = { id: 'user_1', email: 'hanako@example.com' };
const signedIn = { authenticated: true, user, sessionId: 'session_1' };
const expired = { authenticated: false, reason: 'invalid_jwt' };

let authenticate: () => Promise<unknown>;
let refresh: () => Promise<unknown>;

mock.module('void', () => ({ defineMiddleware: (handler: unknown) => handler }));
mock.module('void/env', () => ({ env: { WORKOS_API_KEY: 'key', WORKOS_CLIENT_ID: 'client', WORKOS_COOKIE_PASSWORD: 'password' } }));
mock.module('@workos-inc/node', () => ({
  NotFoundException: class extends Error {},
  WorkOS: class {
    userManagement = { loadSealedSession: () => ({ authenticate: () => authenticate(), refresh: () => refresh() }) };
  },
}));

const { default: auth } = (await import('../middleware/02.auth')) as unknown as { default: MiddlewareHandler };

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

  it.each(['/account', '/widget-token', '/not-listed'])('%s はログインが無いと頁をログイン前へ戻す', async (path) => {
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
