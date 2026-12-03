import { redirect } from "next/navigation";

/**
 * /leaderboard — there is no global leaderboard page; the real leaderboard
 * lives per class, with the "Overall best" roll-up at /classes/overall.
 * Redirect instead of 404ing.
 */
export default function LeaderboardRedirectPage() {
  redirect("/classes/overall");
}
