import "server-only";
import { getDbContext } from "@/lib/db/context";
import {
  isPracticeCategoryId,
  practiceCategoryById,
  type PracticeCategory,
  type PracticeCategoryId,
} from "@/lib/data/practice-categories";
import {
  DEFAULT_UNIT_PREFERENCES,
  resolveUnitPreferences,
  type UnitPreferences,
} from "@/lib/units";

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

/**
 * The practice category (region/standards pack) the user picked at join —
 * null until they pick one. Read through the same profile row as the display
 * name. Degrades gracefully until the migration is applied: a missing column
 * errors the select, and we answer null (no pack) instead of failing the
 * page that asked.
 */
export async function fetchMyPracticeCategory(): Promise<PracticeCategoryId | null> {
  const { db, userId } = await getDbContext();
  const { data, error } = await db
    .from("profiles")
    .select("practice_category")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const raw = (data as { practice_category?: string | null }).practice_category;
  return isPracticeCategoryId(raw) ? raw : null;
}

export function fetchMyPracticeCategoryMeta(): Promise<PracticeCategory | null> {
  return fetchMyPracticeCategory().then((id) => practiceCategoryById(id));
}

export type UpdatePracticeCategoryResult =
  | { ok: true; category: PracticeCategoryId | null }
  | { ok: false; error: string };

/**
 * Save (or clear, with null) the practice category. Same upsert shape as the
 * display name, so a freshly-created account with no profile row yet still
 * saves. When the column doesn't exist yet the write errors — the caller
 * surfaces that honestly instead of pretending the choice stuck.
 */
export async function updatePracticeCategory(
  category: PracticeCategoryId | null,
): Promise<UpdatePracticeCategoryResult> {
  if (category !== null && !isPracticeCategoryId(category)) {
    return { ok: false, error: "That isn't a practice category we offer." };
  }
  const { db, userId } = await getDbContext();
  const { error } = await db
    .from("profiles")
    .upsert({ id: userId, practice_category: category }, { onConflict: "id" });
  if (error) {
    return { ok: false, error: `Could not save your practice category: ${error.message}` };
  }
  return { ok: true, category };
}

/**
 * The unit preferences (system + per-quantity overrides) the user picked in
 * Settings — metric by default, which is the engine's own units, so nothing
 * changes until a choice is made. Degrades gracefully until the migration is
 * applied: a missing column errors the select, and we answer the metric
 * defaults (no conversion anywhere) instead of failing the page that asked.
 * The preferences are display-only — they never change a computation.
 */
export async function fetchMyUnitPreferences(): Promise<UnitPreferences> {
  const { db, userId } = await getDbContext();
  const { data, error } = await db
    .from("profiles")
    .select("unit_preferences")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return DEFAULT_UNIT_PREFERENCES;
  return resolveUnitPreferences((data as { unit_preferences?: unknown }).unit_preferences);
}

export type UpdateUnitPreferencesResult =
  | { ok: true; preferences: UnitPreferences }
  | { ok: false; error: string };

/**
 * Save the unit preferences. The input is validated through
 * resolveUnitPreferences first, so a malformed payload can only ever store
 * the metric defaults — never garbage. Same upsert shape as the display
 * name, so a freshly-created account with no profile row yet still saves.
 * When the column doesn't exist yet the write errors — the caller surfaces
 * that honestly instead of pretending the choice stuck.
 */
export async function updateUnitPreferences(
  input: unknown,
): Promise<UpdateUnitPreferencesResult> {
  const preferences = resolveUnitPreferences(input);
  const { db, userId } = await getDbContext();
  const { error } = await db
    .from("profiles")
    .upsert({ id: userId, unit_preferences: preferences }, { onConflict: "id" });
  if (error) {
    return { ok: false, error: `Could not save your unit preferences: ${error.message}` };
  }
  return { ok: true, preferences };
}
