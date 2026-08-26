import "server-only";
import { getSessionProfile } from "@/lib/supabase/server";
import { toUserView, DEMO_USER, type UserView } from "@/lib/auth";
import { AUTH_DISABLED } from "@/lib/flags";

/**
 * The current user's view, resolved on the server. Single source of truth for
 * identity across the app: when auth is disabled it returns the demo identity
 * (no Supabase round-trip); otherwise it derives from the live session +
 * profile. The (app) layout and any server page share this so the account
 * shown in the top bar, the sidebar, and the More page never disagree.
 */
export async function getCurrentUserView(): Promise<UserView | null> {
  if (AUTH_DISABLED) return DEMO_USER;
  const { user, profile } = await getSessionProfile();
  return toUserView(user, profile);
}
