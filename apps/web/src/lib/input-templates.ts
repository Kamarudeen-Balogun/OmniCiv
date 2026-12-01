/**
 * Pure rules for saved input template names — shared by the server save
 * (which enforces them) and the detail-page form (which disables Save while
 * they fail). No server imports: the smoke test exercises this directly.
 */

export const TEMPLATE_NAME_MAX_LENGTH = 80;

/** Null when the name is usable, otherwise the message to show. */
export function validateTemplateName(raw: string): string | null {
  const name = raw.trim();
  if (name.length < 1) return "Give the template a name (1–80 characters).";
  if (name.length > TEMPLATE_NAME_MAX_LENGTH) {
    return "Keep the template name to 80 characters or fewer.";
  }
  return null;
}
