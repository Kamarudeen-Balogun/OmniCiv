import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { getSessionUser } from "@/lib/supabase/server";
import { transcribeAudio } from "@/lib/orchestrator/transcribe";

/**
 * Voice transcription proxy. Accepts a recording (WebM / M4A / MP3 / WAV /
 * OGG, from the in-app microphone) from a signed-in user, forwards it to
 * the orchestrator's /transcribe endpoint, and returns the transcript text.
 *
 * The recording is NEVER stored: it is forwarded for transcription only
 * and then dropped. The text goes back into the chat composer for the
 * user to review and edit before anything is solved — Whisper never
 * computes; the solve runs through the engine on the normal path.
 *
 * Limits: signed-in only; audio under 10 MB (about 2 minutes of speech).
 */
export const runtime = "nodejs";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const AUDIO_TYPE_RE = /^(audio\/(webm|mp4|m4a|x-m4a|mpeg|mp3|wav|x-wav|ogg)|video\/webm)$/;

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "transcribe", 20, 60_000);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to ask by voice." }, { status: 401 });
  }
  let file: unknown = null;
  try {
    const form = await req.formData();
    file = form.get("audio");
  } catch {
    file = null;
  }
  if (
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > MAX_AUDIO_BYTES ||
    !AUDIO_TYPE_RE.test(file.type.split(";")[0].trim().toLowerCase())
  ) {
    return NextResponse.json(
      {
        error:
          "Send a recording under 10 MB in WebM, M4A, MP3, WAV or OGG format. If the recording is longer than about 2 minutes, ask a shorter question.",
      },
      { status: 400 },
    );
  }
  try {
    const result = await transcribeAudio(file);
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "The recording couldn't be transcribed.";
    const status =
      msg.includes("not set up yet") || msg.includes("couldn't be reached") ? 503 : 502;
    return NextResponse.json({ error: msg }, { status });
  }
}
