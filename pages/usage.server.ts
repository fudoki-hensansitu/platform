import { defineHandler, defineHead, type InferProps } from 'void';
import { readUsage } from '../lib/usage/usecase';
import { toViewer } from '../lib/viewer';
import { personalOrganizationId } from '../lib/workos';

export const ssr = false;

export type Props = InferProps<typeof loader>;

const organizationOf = (userId: string) =>
  personalOrganizationId(userId).catch((e) => {
    console.error('usage organization lookup failed', e instanceof Error ? e.constructor.name : typeof e);
    return null;
  });

export const loader = defineHandler(async (c) => {
  c.header('Cache-Control', 'no-store');
  const { user } = c.get('current');
  const organizationId = await organizationOf(user.id);
  return { viewer: toViewer(user), usage: organizationId ? await readUsage(c.env.DB, organizationId) : null };
});

export const head = defineHead(() => ({ title: '使用量' }));
