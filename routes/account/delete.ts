import { defineHandler } from 'void';
import { clearSession, deleteAccount } from '../../lib/workos';

export const POST = defineHandler(async (c) => {
  await deleteAccount(c.get('current').user.id);
  clearSession(c);
  return c.redirect('/account/deleted');
});
