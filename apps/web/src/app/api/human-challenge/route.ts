import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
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

export function GET(req: Request) {
  const limited = rateLimitGuard(req, "human-challenge", 30, 60_000);
  if (limited) return limited;
  try {
    return NextResponse.json(generateHumanChallenge(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    // Fail closed, honestly: the signing secret isn't configured, so no
    // challenge can be minted. Signup stays blocked rather than issuing
    // tokens anyone could forge.
    return NextResponse.json(
      { error: "Verification isn't set up yet. Please try again later." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
