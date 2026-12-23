import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { HTTPException } from 'hono/http-exception';
import { NotFoundException, WorkOS } from '@workos-inc/node';
import { env } from 'void/env';

const SESSION_COOKIE = '__Host-session';
const STATE_COOKIE = '__Host-login_state';

let client: WorkOS | undefined;
export const workos = () => (client ??= new WorkOS(env.WORKOS_API_KEY, { clientId: env.WORKOS_CLIENT_ID }));

const cookieOptions = { path: '/', httpOnly: true, secure: true, sameSite: 'Lax' } as const;

const unavailable = () => new HTTPException(503, { message: 'いま使えません' });

const UNREACHABLE_CODES = new Set(['ERR_JWKS_TIMEOUT', 'ERR_JOSE_GENERIC']);
const unreachable = (e: unknown) => e instanceof TypeError || (e instanceof Error && 'code' in e && UNREACHABLE_CODES.has(String(e.code)));

export function sameOrigin(c: Context): boolean {
  const origin = c.req.header('origin');
  if (origin) return origin === new URL(c.req.url).origin;
  return c.req.header('sec-fetch-site') === 'same-origin';
}

export const callbackUrl = (c: Context) => new URL('/callback', c.req.url).toString();

export function issueState(c: Context): string {
  const state = crypto.randomUUID();
  setCookie(c, STATE_COOKIE, state, { ...cookieOptions, maxAge: 600 });
  return state;
}

export function consumeState(c: Context): string | undefined {
  const state = getCookie(c, STATE_COOKIE);
  deleteCookie(c, STATE_COOKIE, cookieOptions);
  return state;
}

export const saveSession = (c: Context, sealed: string) => setCookie(c, SESSION_COOKIE, sealed, { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
export const clearSession = (c: Context) => deleteCookie(c, SESSION_COOKIE, cookieOptions);

export async function currentUser(c: Context) {
  const sessionData = getCookie(c, SESSION_COOKIE);
  if (!sessionData) return null;
  const session = workos().userManagement.loadSealedSession({ sessionData, cookiePassword: env.WORKOS_COOKIE_PASSWORD });
  const auth = await session.authenticate().catch((e) => {
    if (unreachable(e)) throw unavailable();
    throw e;
  });
  if (auth.authenticated) return { user: auth.user, sessionId: auth.sessionId };
  const refreshed = await session.refresh({ cookiePassword: env.WORKOS_COOKIE_PASSWORD });
  if (!refreshed.authenticated && 'retryable' in refreshed && refreshed.retryable) throw unavailable();
  if (!refreshed.authenticated || !refreshed.sealedSession) {
    clearSession(c);
    return null;
  }
  saveSession(c, refreshed.sealedSession);
  return { user: refreshed.user, sessionId: refreshed.sessionId };
}

export type Current = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

const nullIfNotFound = (e: unknown) => {
  if (e instanceof NotFoundException) return null;
  throw e;
};

const personalOrganization = (userId: string) => workos().organizations.getOrganizationByExternalId(userId).catch(nullIfNotFound);

export async function personalOrganizationId(userId: string): Promise<string | null> {
  return (await personalOrganization(userId))?.id ?? null;
}

export async function ensurePersonalOrganization(user: { id: string; email: string }): Promise<void> {
  const client = workos();
  const organization =
    (await personalOrganization(user.id)) ??
    (await client.organizations.createOrganization({ name: user.email, externalId: user.id }, { idempotencyKey: `personal-organization-${user.id}` }));
  const memberships = await client.userManagement.listOrganizationMemberships({ userId: user.id, organizationId: organization.id });
  if (memberships.data.length > 0) return;
  await client.userManagement.createOrganizationMembership({ userId: user.id, organizationId: organization.id });
}

export async function deleteAccount(userId: string): Promise<void> {
  const organizationId = await personalOrganizationId(userId);
  if (organizationId) await workos().organizations.deleteOrganization(organizationId).catch(nullIfNotFound);
  await workos().userManagement.deleteUser(userId).catch(nullIfNotFound);
}
