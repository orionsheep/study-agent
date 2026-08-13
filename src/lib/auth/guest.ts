/**
 * Guest user bootstrap for sandbox preview (ALLOW_GUEST=true mode).
 * Ensures the guest row exists in the users table before any DB write.
 */
import { db }    from '@/lib/db/client';
import { users } from '@/lib/db/schema';
import { eq }    from 'drizzle-orm';

export const GUEST_USER = {
  id:    'guest-preview-user',
  email: 'guest@preview.local',
  name:  'Preview User',
};

let ensurePromise: Promise<void> | null = null;

export async function ensureGuestUser(): Promise<void> {
  if (ensurePromise) return ensurePromise;
  ensurePromise = (async () => {
    try {
      const rows = await db.select({ id: users.id }).from(users)
        .where(eq(users.id, GUEST_USER.id)).limit(1);
      if (rows.length === 0) {
        await db.insert(users).values({
          id:        GUEST_USER.id,
          email:     GUEST_USER.email,
          name:      GUEST_USER.name,
          createdAt: new Date(),
          updatedAt: new Date(),
        }).onConflictDoNothing();
      }
    } catch (e) {
      ensurePromise = null; // allow retry
      throw e;
    }
  })();
  return ensurePromise;
}
