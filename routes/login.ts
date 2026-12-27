import { defineHandler } from 'void';
import { env } from 'void/env';
import { callbackUrl, issueState, workos } from '../lib/workos';

export const GET = defineHandler((c) => {
  const url = workos().userManagement.getAuthorizationUrl({
    provider: c.req.query('provider') === 'google' ? 'GoogleOAuth' : 'authkit',
    loginHint: c.req.query('email'),
    clientId: env.WORKOS_CLIENT_ID,
    redirectUri: callbackUrl(c),
    state: issueState(c),
  });
  return c.redirect(url);
});
