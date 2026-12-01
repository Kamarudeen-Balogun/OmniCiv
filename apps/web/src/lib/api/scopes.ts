/**
 * API key scopes — pure data, no imports. Lives apart from lib/api/keys.ts
 * (which uses node:crypto) so the Settings card can render the scope
 * checkboxes without pulling server crypto into the browser bundle.
 */

export const API_KEY_SCOPES = ["compute:run", "analyses:read", "projects:read"] as const;
export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];

export const API_KEY_SCOPE_LABELS: Record<ApiKeyScope, string> = {
  "compute:run": "Run computations",
  "analyses:read": "Read saved analyses",
  "projects:read": "List projects",
};
