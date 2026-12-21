import { HTTPException } from 'hono/http-exception';
import { defineHandler, type InferProps } from 'void';
import { toViewer } from '../lib/viewer';
import { currentUser, SessionUnavailable } from '../lib/workos';

export const ssr = false;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  c.header('Cache-Control', 'no-store');
  try {
    const current = await currentUser(c);
    return { viewer: current ? toViewer(current.user) : null };
  } catch (e) {
    if (!(e instanceof SessionUnavailable)) throw e;
    throw new HTTPException(503, { message: 'いま使えません' });
  }
});
