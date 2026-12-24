import type { ApiKey } from '@workos-inc/node';

const MAX_KEY_LENGTH = 1024;
const VERDICT_TTL_SECONDS = 300;

export type ApiKeyVerdict =
  | { kind: 'ok'; userId: string; organizationId: string; permissions: string[] }
  | { kind: 'invalid' }
  | { kind: 'unavailable' };

export type VerdictCache = Pick<Cache, 'match' | 'put'>;

const isKeyShaped = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= MAX_KEY_LENGTH;

export async function verifyApiKey(value: unknown, validate: (value: string) => Promise<ApiKey | null>): Promise<ApiKeyVerdict> {
  if (!isKeyShaped(value)) return { kind: 'invalid' };

  let apiKey: ApiKey | null;
  try {
    apiKey = await validate(value);
  } catch (e) {
    console.error('api key validation failed', e instanceof Error ? e.constructor.name : typeof e);
    return { kind: 'unavailable' };
  }
  if (!apiKey || apiKey.owner.type !== 'user') return { kind: 'invalid' };
  return { kind: 'ok', userId: apiKey.owner.id, organizationId: apiKey.owner.organizationId, permissions: apiKey.permissions };
}

async function cacheUrl(key: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  return `https://auth-cache.platform.fudoki.dev/api-key/${[...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
}

const cacheFailed = (e: unknown) => {
  console.error('api key cache failed', e instanceof Error ? e.constructor.name : typeof e);
  return undefined;
};

export async function cachedVerdict(openCache: () => Promise<VerdictCache>, key: unknown, verify: (key: string) => Promise<ApiKeyVerdict>): Promise<ApiKeyVerdict> {
  if (!isKeyShaped(key)) return { kind: 'invalid' };
  const url = await cacheUrl(key);
  const cache = await openCache().catch(cacheFailed);
  const hit = await cache?.match(url).catch(cacheFailed);
  if (hit) return hit.json();
  const verdict = await verify(key);
  if (verdict.kind !== 'unavailable') {
    await cache?.put(url, Response.json(verdict, { headers: { 'Cache-Control': `max-age=${VERDICT_TTL_SECONDS}` } })).catch(cacheFailed);
  }
  return verdict;
}
