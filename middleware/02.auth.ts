import { defineMiddleware } from 'void';
import { currentUser, sameOrigin, type Current } from '../lib/workos';

declare module 'void' {
  interface CloudContextVariables {
    current: Current;
  }
}

const PUBLIC_PATHS = new Set(['/', '/login', '/callback', '/logout', '/account/deleted']);
const STATIC_PREFIXES = ['/__void/', '/assets/'];
const DEV_MODULE_PREFIXES = ['/@', '/node_modules/', '/pages/', '/components/', '/lib/', '/hooks/'];
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export default defineMiddleware(async (c, next) => {
  const path = new URL(c.req.url).pathname;
  if (STATIC_PREFIXES.some((prefix) => path.startsWith(prefix))) return next();
  if (import.meta.env.DEV && DEV_MODULE_PREFIXES.some((prefix) => path.startsWith(prefix))) return next();
  if (!SAFE_METHODS.has(c.req.method) && !sameOrigin(c)) return c.text('この頁から操作してください', 403);
  if (PUBLIC_PATHS.has(path)) return next();

  const current = await currentUser(c);
  if (!current) return c.req.header('accept')?.includes('text/html') ? c.redirect('/') : c.json({ error: 'ログインしてください' }, 401);
  c.set('current', current);
  await next();
});
