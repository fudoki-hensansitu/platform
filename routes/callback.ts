import { defineHandler } from 'void';
import { env } from 'void/env';
import { ensurePersonalOrganization } from '../lib/organizations';
import { consumeState, saveSession, workos } from '../lib/workos';

export const GET = defineHandler(async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const expected = consumeState(c);
  if (!code || !state || state !== expected) return c.redirect('/?login=failed');

  try {
    const auth = await workos().userManagement.authenticateWithCode({
      code,
      clientId: env.WORKOS_CLIENT_ID,
      session: { sealSession: true, cookiePassword: env.WORKOS_COOKIE_PASSWORD },
    });
    await ensurePersonalOrganization(workos(), auth.user);
    saveSession(c, auth.sealedSession!);
    return c.redirect('/');
  } catch (e) {
    console.error('login failed', e instanceof Error ? e.constructor.name : typeof e);
    return c.redirect('/?login=failed');
  }
});
