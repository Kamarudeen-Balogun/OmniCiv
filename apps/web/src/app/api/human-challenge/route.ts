import { NextResponse } from "next/server";
import { generateHumanChallenge } from "@/lib/auth/human-check";

/**
 * Mint a fresh "prove you're human" challenge for the signup form.
 *
 * The signup page renders an initial challenge server-side; the client calls
 * this when the user switches to signup, taps "New question", or after a failed
 * attempt — so the question is always fresh and unexpired without a full reload.
 * Only the opaque `{ token, question }` crosses the wire; the HMAC secret stays
 * server-side. Never cached.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(generateHumanChallenge(), {
    headers: { "Cache-Control": "no-store" },
  });
}
