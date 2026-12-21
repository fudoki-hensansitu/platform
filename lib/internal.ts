import type { ApiKey } from '@workos-inc/node';

export const INTERNAL_PREFIX = '/internal/';
const SECRET_HEADER = 'x-internal-secret';
const MAX_KEY_LENGTH = 1024;

const digest = async (value: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));

async function secretMatches(provided: string | null, secret: string | undefined): Promise<boolean> {
  if (!secret || provided === null) return false;
  const [a, b] = await Promise.all([digest(provided), digest(secret)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

export async function guardInternal(request: Request, secret: string | undefined): Promise<Response | null> {
  if (request.method === 'POST' && (await secretMatches(request.headers.get(SECRET_HEADER), secret))) return null;
  return new Response(null, { status: 404 });
}

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const invalidKey = () => json({ error: 'invalid_key' }, 401);

export async function verifyApiKey(request: Request, validate: (value: string) => Promise<ApiKey | null>): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const value = body && typeof body === 'object' && 'key' in body ? body.key : undefined;
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_KEY_LENGTH) return invalidKey();

  let apiKey: ApiKey | null;
  try {
    apiKey = await validate(value);
  } catch (e) {
    console.error('api key validation failed', e instanceof Error ? e.constructor.name : typeof e);
    return json({ error: 'unavailable' }, 503);
  }
  if (!apiKey || apiKey.owner.type !== 'user') return invalidKey();
  return json({ user_id: apiKey.owner.id, organization_id: apiKey.owner.organizationId, permissions: apiKey.permissions }, 200);
}
