import type { ApiKey } from '@workos-inc/node';

const MAX_KEY_LENGTH = 1024;

export type ApiKeyVerdict =
  | { kind: 'ok'; userId: string; organizationId: string; permissions: string[] }
  | { kind: 'invalid' }
  | { kind: 'unavailable' };

export async function verifyApiKey(value: unknown, validate: (value: string) => Promise<ApiKey | null>): Promise<ApiKeyVerdict> {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_KEY_LENGTH) return { kind: 'invalid' };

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
