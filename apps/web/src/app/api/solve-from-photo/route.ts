import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/supabase/server";
import { fetchMyPracticeCategory } from "@/lib/db/profile";
import { codeForPracticeCategory } from "@/lib/solve-from-photo/methods";
import { dataUrlImageKind } from "@/lib/upload/verify-image";
import { extractFromPhoto } from "@/lib/orchestrator/extract";

/**
 * Photo extraction proxy. Accepts a photo (data URL) from a signed-in
 * user, forwards it to the orchestrator's /extract endpoint, and returns
 * the extraction — method, parameters, assumptions, unclear, missing.
 *
 * The photo is NEVER stored: it is forwarded for extraction only and then
 * dropped. Only the parameters the user confirms on the next step are ever
 * saved, as a normal analysis. The vision model never computes; the solve
 * runs through the engine on the normal path.
 *
 * Limits: signed-in only; JPEG/PNG/WebP; the data URL must stay under
 * ~8 MB (the orchestrator enforces a 6 MB decoded limit of its own).
 */
export const runtime = "nodejs";

const MAX_DATA_URL_CHARS = 8 * 1024 * 1024;
const DATA_URL_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "solve-from-photo", 20, 60_000);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to solve from a photo." }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    image?: unknown;
    /** The user's own typed notes about the photo (image+text
     *  composer) — forwarded to the orchestrator as context, never
     *  stored. Capped: a note is a short instruction, not an essay. */
    context?: unknown;
  };
  const image = typeof body.image === "string" ? body.image : "";
  const context =
    typeof body.context === "string" ? body.context.trim().slice(0, 2000) : "";
  if (!image || image.length > MAX_DATA_URL_CHARS || !DATA_URL_RE.test(image.trim())) {
    return NextResponse.json(
      {
        error:
          "Send a JPEG, PNG or WebP photo under 8 MB. If the photo is bigger, take a smaller one or a screenshot.",
      },
      { status: 400 },
    );
  }
  // The regex only checks the shape — a renamed file passes it. Sniff the
  // payload's first bytes: the declared kind must match the real one.
  if (!dataUrlImageKind(image.trim())) {
    return NextResponse.json(
      { error: "That file isn't a real JPEG, PNG or WebP photo — a renamed file won't work." },
      { status: 400 },
    );
  }
  try {
    const result = await extractFromPhoto(image.trim(), context || undefined);
    // The confirm form runs multi-code methods under the user's own code
    // (Nigeria → BS 8110) — the same resolution the method-picker route
    // uses — so a photo of a BS 8110 question solves under BS 8110, not
    // the EC2 default. A profile read that fails keeps EC2 rather than
    // failing the photo read.
    let code = "EC2";
    try {
      code = codeForPracticeCategory(await fetchMyPracticeCategory());
    } catch {
      // keep the EC2 default
    }
    return NextResponse.json({ ...result, code });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "The photo couldn't be read.";
    const status = msg.includes("not set up yet") || msg.includes("couldn't be reached")
      ? 503
      : 502;
    return NextResponse.json({ error: msg }, { status });
  }
}
