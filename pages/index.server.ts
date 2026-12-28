import { defineHandler, defineHead, type InferProps } from 'void';
import { toViewer } from '../lib/viewer';
import { currentUser } from '../lib/workos';

export const ssr = false;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  c.header('Cache-Control', 'no-store');
  const current = await currentUser(c);
  return { viewer: current ? toViewer(current.user) : null, onboarding: c.req.query('onboarding') !== undefined, loginFailed: c.req.query('login') === 'failed' };
});

export const head = defineHead<Props>((_c, { viewer, onboarding }) => ({ title: viewer ? 'ホーム' : onboarding ? 'はじめる' : 'ログイン' }));
