import { defineHandler, defineHead, type InferProps } from 'void';
import { readUsage, type UsageRpc } from '../lib/usage';
import { toViewer } from '../lib/viewer';

declare module 'void' {
  interface CloudBindings {
    FUDOKI_USAGE: Fetcher & UsageRpc;
  }
}

export const ssr = false;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  c.header('Cache-Control', 'no-store');
  const { user } = c.get('current');
  return { viewer: toViewer(user), usage: await readUsage(c.env.FUDOKI_USAGE, user.id) };
});

export const head = defineHead(() => ({ title: '使用量' }));
