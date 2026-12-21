import type { Current } from './workos';

export type Viewer = { name: string; email: string };

export const toViewer = ({ firstName, lastName, email }: Current['user']): Viewer => ({
  name: [firstName, lastName].filter(Boolean).join(' ') || email.split('@')[0],
  email,
});
