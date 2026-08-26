import "server-only";
import { getDbContext } from "@/lib/db/context";

/**
 * Read/write for the current user's profile (public.profiles). The only
 * user-editable field today is the display name, which is what the shell shows
 * in the top bar, sidebar, and Settings. In demo mode this resolves the seeded
 * demo profile via the admin client; in auth mode it targets the session user's
 * own row (guarded by the "profiles: update self" RLS policy).
 */
export async function fetchMyProfileName(): Promise<string | null> {
  const { db, userId } = await getDbContext();
  const { data } = await db.from("profiles").select("full_name").eq("id", userId).maybeSingle();
  return data?.full_name ?? null;
}

export type UpdateProfileInput = { fullName: string };
export type UpdateProfileResult = { ok: true; name: string } | { ok: false; error: string };

export async function updateProfile(input: UpdateProfileInput): Promise<UpdateProfileResult> {
  const fullName = input.fullName?.trim();
  if (!fullName) return { ok: false, error: "Enter a display name." };
  if (fullName.length > 120) return { ok: false, error: "That name is too long (max 120 characters)." };

  const { db, userId } = await getDbContext();
  // Upsert so a freshly-created account with no profile row yet still saves.
  // On conflict only full_name is written — locale/role_global are untouched.
  const { error } = await db
    .from("profiles")
    .upsert({ id: userId, full_name: fullName }, { onConflict: "id" });
  if (error) return { ok: false, error: `Could not save your profile: ${error.message}` };
  return { ok: true, name: fullName };
}
