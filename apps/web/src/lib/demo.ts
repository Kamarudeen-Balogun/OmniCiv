/**
 * Demo identity constants (client-safe — no secrets, no server-only imports).
 *
 * While auth is disabled (NEXT_PUBLIC_AUTH_DISABLED=true) the app has no session,
 * so all live data is read/written on behalf of this seeded identity — the real
 * account that was created in the database. Scoping everything to these ids means
 * the moment auth is switched back on, this user simply logs in and sees the same
 * projects, analyses, and progress that were built during the demo.
 *
 * These ids are verified against the seeded rows in Supabase (workspaces /
 * profiles / memberships). See docs/LIVE-DATA-ROADMAP.md.
 */
export const DEMO_USER_ID = "83783228-84fa-4009-a92d-26ffeef62387";
export const DEMO_WORKSPACE_ID = "c9adac0c-3422-4d58-b167-53bc7b3c1eb2";
export const DEMO_USER_NAME = "Kamarudeen Balogun";
export const DEMO_WORKSPACE_NAME = "Kamarudeen Balogun's workspace";
