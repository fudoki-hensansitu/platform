import { describe, expect, it } from 'bun:test';
import type { ApiKey } from '@workos-inc/node';
import { verifyApiKey } from '../lib/api-keys';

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

describe('verifyApiKey', () => {
  it('returns the owner and permissions of a valid user key', async () => {
    let seen: string | undefined;
    const verdict = await verifyApiKey('sk_valid', async (value) => {
      seen = value;
      return apiKey({ type: 'user', id: 'user_1', organizationId: 'org_1' });
    });
    expect(seen).toBe('sk_valid');
    expect(verdict).toEqual({ kind: 'ok', userId: 'user_1', organizationId: 'org_1', permissions: ['fudoki:read'] });
  });

  it('rejects an unknown key', async () => {
    expect(await verifyApiKey('sk_unknown', async () => null)).toEqual({ kind: 'invalid' });
  });

  it('rejects an organization key', async () => {
    expect(await verifyApiKey('sk_org', async () => apiKey({ type: 'organization', id: 'org_1' }))).toEqual({ kind: 'invalid' });
  });

  for (const [name, value] of [
    ['non-string key', 1],
    ['missing key', undefined],
    ['empty key', ''],
    ['over-long key', 'x'.repeat(1025)],
  ] as const) {
    it(`rejects without calling WorkOS: ${name}`, async () => {
      let called = false;
      const verdict = await verifyApiKey(value, async () => {
        called = true;
        return null;
      });
      expect(verdict).toEqual({ kind: 'invalid' });
      expect(called).toBe(false);
    });
  }

  it('reports unavailable when WorkOS fails, without logging the key', async () => {
    const logged: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => logged.push(...args);
    try {
      const verdict = await verifyApiKey('sk_secret_value', async () => {
        throw new Error('upstream down sk_secret_value');
      });
      expect(verdict).toEqual({ kind: 'unavailable' });
    } finally {
      console.error = original;
    }
    expect(JSON.stringify(logged)).not.toContain('sk_secret_value');
  });
});
