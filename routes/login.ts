import { defineHandler } from 'void';
import { env } from 'void/env';
import { callbackUrl, issueState, workos } from '../lib/workos';

export const GET = defineHandler((c) => {
  const url = workos().userManagement.getAuthorizationUrl({
    provider: 'authkit',
    clientId: env.WORKOS_CLIENT_ID,
    redirectUri: callbackUrl(c),
    state: issueState(c),
    screenHint: c.req.query('screen') === 'sign-up' ? 'sign-up' : 'sign-in',
  });
  return c.redirect(url);
});
