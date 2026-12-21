import { beforeEach, describe, expect, it, mock } from 'bun:test';

const SECRET = 'test-internal-secret';
let loggedIn = false;
let sessionReads = 0;

mock.module('void', () => ({ defineMiddleware: (fn: unknown) => fn }));
mock.module('void/env', () => ({ env: { PLATFORM_INTERNAL_SECRET: SECRET } }));
mock.module('../lib/workos', () => ({
  SessionUnavailable: class extends Error {},
  sameOrigin: () => false,
  currentUser: async () => {
    sessionReads++;
    return loggedIn ? { user: { id: 'user_1' } } : null;
  },
}));

const { default: auth } = (await import('../middleware/02.auth')) as unknown as {
  default: (c: unknown, next: () => Promise<void>) => Promise<Response | void>;
};

const call = async (path: string, init: { method?: string; secret?: string } = {}) => {
  const method = init.method ?? 'POST';
  const req = new Request(`https://platform.example${path}`, {
    method,
    headers: init.secret === undefined ? {} : { 'x-internal-secret': init.secret },
  });
  let passed = false;
  const c = {
    req: { url: req.url, method, raw: req, header: (name: string) => req.headers.get(name) ?? undefined },
    text: (body: string, status: number) => new Response(body, { status }),
    json: (body: unknown, status: number) => Response.json(body, { status }),
    redirect: (to: string) => Response.redirect(new URL(to, req.url), 302),
    set: () => {},
  };
  const res = await auth(c, async () => {
    passed = true;
  });
  return { passed, status: res instanceof Response ? res.status : undefined };
};

describe('auth middleware', () => {
  beforeEach(() => {
    loggedIn = false;
    sessionReads = 0;
  });

  it('lets /internal/ through without a login or an Origin when the secret matches', async () => {
    expect(await call('/internal/api-keys/verify', { secret: SECRET })).toEqual({ passed: true, status: undefined });
    expect(sessionReads).toBe(0);
  });

  it('answers 404 under /internal/ without the secret and never reads the session', async () => {
    expect((await call('/internal/api-keys/verify')).status).toBe(404);
    expect(sessionReads).toBe(0);
  });

  it('keeps the login and Origin checks for paths that only look like /internal', async () => {
    expect(await call('/internal', { secret: SECRET })).toEqual({ passed: false, status: 403 });
    expect(await call('/internalx/api-keys/verify', { secret: SECRET })).toEqual({ passed: false, status: 403 });
    expect(await call('/widget-token', { method: 'GET', secret: SECRET })).toEqual({ passed: false, status: 401 });
    expect(sessionReads).toBe(1);
  });
});
