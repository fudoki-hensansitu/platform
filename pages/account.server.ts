import { defineHandler, defineHead, type InferProps } from 'void';
import { toViewer } from '../lib/viewer';

export const ssr = false;

export type Props = InferProps<typeof loader>;

export const loader = defineHandler((c) => {
  c.header('Cache-Control', 'no-store');
  return { viewer: toViewer(c.get('current').user), deletionFailed: c.req.query('deletion') === 'failed' };
});

export const head = defineHead(() => ({ title: 'アカウント' }));
