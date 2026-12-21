import { describe, expect, it } from 'bun:test';
import type { ApiKey } from '@workos-inc/node';
import { guardInternal, verifyApiKey } from '../lib/internal';

const SECRET = 'test-internal-secret';
const URL_ = 'https://platform.example/internal/api-keys/verify';

const request = (init: { method?: string; secret?: string; body?: string } = {}) =>
  new Request(URL_, {
    method: init.method ?? 'POST',
    headers: { 'content-type': 'application/json', ...(init.secret === undefined ? {} : { 'x-internal-secret': init.secret }) },
    body: init.body,
  });

const apiKey = (owner: ApiKey['owner']): ApiKey => ({
  object: 'api_key',
  id: 'api_key_1',
  owner,
  name: 'test',
  obfuscatedValue: 'sk_...abcd',
  lastUsedAt: null,
  expiresAt: null,
  permissions: ['fudoki:read'],
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('guardInternal', () => {
  it('passes a POST with the right secret', async () => {
    expect(await guardInternal(request({ secret: SECRET }), SECRET)).toBeNull();
  });

  for (const [name, req, secret] of [
    ['missing secret header', request(), SECRET],
    ['wrong secret', request({ secret: 'wrong' }), SECRET],
    ['secret differing only in length', request({ secret: SECRET + 'x' }), SECRET],
    ['GET with the right secret', request({ method: 'GET', secret: SECRET }), SECRET],
    ['secret not configured', request({ secret: SECRET }), undefined],
    ['empty configured secret', request({ secret: '' }), ''],
  ] as const) {
    it(`404s with no body: ${name}`, async () => {
      const res = await guardInternal(req, secret);
      expect(res?.status).toBe(404);
      expect(await res?.text()).toBe('');
    });
  }
});

describe('verifyApiKey', () => {
  const body = (key: unknown) => JSON.stringify({ key });

  it('returns the owner and permissions of a valid user key', async () => {
    let seen: string | undefined;
    const res = await verifyApiKey(request({ body: body('sk_valid') }), async (value) => {
      seen = value;
      return apiKey({ type: 'user', id: 'user_1', organizationId: 'org_1' });
    });
    expect(seen).toBe('sk_valid');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user_id: 'user_1', organization_id: 'org_1', permissions: ['fudoki:read'] });
  });

  it('401s an unknown key', async () => {
    const res = await verifyApiKey(request({ body: body('sk_unknown') }), async () => null);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'invalid_key' });
  });

  it('401s an organization key', async () => {
    const res = await verifyApiKey(request({ body: body('sk_org') }), async () => apiKey({ type: 'organization', id: 'org_1' }));
    expect(res.status).toBe(401);
  });

  for (const [name, raw] of [
    ['non-JSON body', 'not json'],
    ['missing key', '{}'],
    ['non-string key', body(1)],
    ['empty key', body('')],
    ['over-long key', body('x'.repeat(1025))],
  ] as const) {
    it(`401s without calling WorkOS: ${name}`, async () => {
      let called = false;
      const res = await verifyApiKey(request({ body: raw }), async () => {
        called = true;
        return null;
      });
      expect(res.status).toBe(401);
      expect(called).toBe(false);
    });
  }

  it('503s when WorkOS fails, without logging the key', async () => {
    const logged: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => logged.push(...args);
    try {
      const res = await verifyApiKey(request({ body: body('sk_secret_value') }), async () => {
        throw new Error('upstream down sk_secret_value');
      });
      expect(res.status).toBe(503);
    } finally {
      console.error = original;
    }
    expect(JSON.stringify(logged)).not.toContain('sk_secret_value');
  });
});
