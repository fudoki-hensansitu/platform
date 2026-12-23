import { defineHandler } from 'void';
import { clearSession, deleteAccount } from '../../lib/workos';

export const POST = defineHandler(async (c) => {
  try {
    await deleteAccount(c.get('current').user.id);
  } catch (e) {
    console.error('account deletion failed', e instanceof Error ? e.constructor.name : typeof e);
    return c.redirect('/account?deletion=failed');
  }
  clearSession(c);
  return c.redirect('/account/deleted');
});
