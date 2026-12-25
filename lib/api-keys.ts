import type { ApiKey } from '@workos-inc/node';
import { isKeyShaped, type Refusal } from './verdict';

export type ApiKeyVerdict = { kind: 'ok'; userId: string; organizationId: string; permissions: string[] } | Refusal;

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
