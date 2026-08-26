"use server";

import { revalidatePath } from "next/cache";
import { updateProfile, type UpdateProfileInput, type UpdateProfileResult } from "@/lib/db/profile";

/**
 * Save the current user's display name from the Settings → Profile card. The
 * name is shown across the shell (top bar, sidebar, More), so we revalidate the
 * whole (app) layout to refresh those at once.
 */
export async function updateProfileAction(input: UpdateProfileInput): Promise<UpdateProfileResult> {
  const res = await updateProfile(input);
  if (res.ok) {
    revalidatePath("/", "layout");
  }
  return res;
}
