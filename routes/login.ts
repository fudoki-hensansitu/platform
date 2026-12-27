import { defineHandler } from 'void';
import { env } from 'void/env';
import { callbackUrl, issueState, workos } from '../lib/workos';

export const GET = defineHandler((c) => {
  const url = workos().userManagement.getAuthorizationUrl({
    ...(c.req.query('provider') === 'google'
      ? { provider: 'GoogleOAuth' }
      : { provider: 'authkit', loginHint: c.req.query('email'), screenHint: c.req.query('screen') === 'sign-up' ? 'sign-up' : 'sign-in' }),
    clientId: env.WORKOS_CLIENT_ID,
    redirectUri: callbackUrl(c),
    state: issueState(c),
  });
  return c.redirect(url);
});
