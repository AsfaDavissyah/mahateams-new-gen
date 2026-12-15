import "server-only";
import { revalidateTag, updateTag } from "next/cache";

export const CACHE_TAGS = {
  systemSettings: "system-settings",
  studios: "studios",
  announcements: "announcements",
  workdayRules: "workday-rules",
  calendar: "calendar",
  userSessions: "user-sessions",
  userSession: (userId: string) => `user-session:${userId}`,
  userMood: (userId: string, dateKey: string) => `user-mood:${userId}:${dateKey}`,
  notificationsAll: "notifications-all",
  notifications: (userId: string) => `notifications:${userId}`,
  qrCards: "qr-cards",
  qrCard: (userId: string) => `qr-card:${userId}`,
} as const;

function isTestEnv() {
  return process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
}

/** Immediately expire cache tags from a Server Action (read-your-own-writes). */
export function expireTag(...tags: string[]) {
  if (isTestEnv()) return;
  for (const tag of new Set(tags)) {
    try {
      updateTag(tag);
    } catch {
      // Fallback if invoked outside a Server Action request context
      try {
        revalidateTag(tag, { expire: 0 });
      } catch {
        // Ignore outside Next runtime
      }
    }
  }
}

/** Immediately expire cache tags from a Route Handler or Cron job. */
export function expireTagFromHandler(...tags: string[]) {
  if (isTestEnv()) return;
  for (const tag of new Set(tags)) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch {
      // Ignore outside Next runtime
    }
  }
}
