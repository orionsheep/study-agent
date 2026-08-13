import { requireAuth as _requireAuth } from "@eazo/sdk/server";
export type { User, AuthResult } from "@eazo/sdk/server";
import type { NextRequest } from "next/server";

const GUEST_USER = {
  id:    'guest-preview-user',
  email: 'guest@preview.local',
  name:  'Preview User',
};

/** 确保 guest 用户存在于 DB（懒创建，只做一次） */
let _guestEnsured = false;
async function ensureGuestUser() {
  if (_guestEnsured) return;
  try {
    const { db }    = await import('@/lib/db/client');
    const { users } = await import('@/lib/db/schema');
    const { eq }    = await import('drizzle-orm');
    const rows = await db.select().from(users).where(eq(users.id, GUEST_USER.id)).limit(1);
    if (rows.length === 0) {
      await db.insert(users).values({
        id:        GUEST_USER.id,
        email:     GUEST_USER.email,
        name:      GUEST_USER.name,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).onConflictDoNothing();
    }
    _guestEnsured = true;
  } catch (e) {
    console.error('[auth] ensureGuestUser failed:', e);
  }
}

/**
 * requireAuth with guest-mode bypass for sandbox/preview.
 * Set ALLOW_GUEST=true in .env to skip auth.
 * In production, keep ALLOW_GUEST unset or false.
 */
export function requireAuth(request: NextRequest) {
  if (process.env.ALLOW_GUEST === 'true') {
    // fire-and-forget: ensure guest row exists
    ensureGuestUser().catch(() => {});
    return { ok: true as const, user: GUEST_USER };
  }
  return _requireAuth(request);
}
