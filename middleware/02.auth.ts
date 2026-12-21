import { HTTPException } from 'hono/http-exception';
import { defineMiddleware } from 'void';
import { env } from 'void/env';
import { guardInternal, INTERNAL_PREFIX } from '../lib/internal';
import { currentUser, sameOrigin, SessionUnavailable, type Current } from '../lib/workos';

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
  if (path.startsWith(INTERNAL_PREFIX)) return (await guardInternal(c.req.raw, env.PLATFORM_INTERNAL_SECRET)) ?? next();
  if (!SAFE_METHODS.has(c.req.method) && !sameOrigin(c)) return c.text('この頁から操作してください', 403);
  if (PUBLIC_PATHS.has(path)) return next();

  const current = await currentUser(c).catch((e) => {
    if (e instanceof SessionUnavailable) return 'unavailable' as const;
    throw e;
  });
  if (current === 'unavailable') {
    if (c.req.header('accept')?.includes('text/html')) throw new HTTPException(503, { message: 'いま使えません' });
    return c.json({ error: '時間をおいて試してください' }, 503);
  }
  if (!current) return c.req.header('accept')?.includes('text/html') ? c.redirect('/') : c.json({ error: 'ログインしてください' }, 401);
  c.set('current', current);
  await next();
});
