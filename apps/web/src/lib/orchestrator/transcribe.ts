import "server-only";

/**
 * Voice questions: transcribe a spoken question via the orchestrator's
 * /transcribe endpoint (Whisper on Groq). Transcription only — the text
 * comes back to the user for review in the chat composer, and the normal
 * text-solve path handles everything after that. The audio is forwarded
 * for transcription only and is never stored.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset) or cannot be reached, the caller gets a plain
 * message instead of a made-up transcript.
 */

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export async function transcribeAudio(file: File): Promise<{ text: string }> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Voice questions are not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${base}/transcribe`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(120_000),
  }).catch(() => {
    throw new Error(
      "The recording couldn't be transcribed — the transcription service couldn't be reached.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    text?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || typeof body.unavailable === "string" || typeof body.text !== "string") {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The recording couldn't be transcribed. Try again, or type the question in instead.",
    );
  }
  return { text: body.text };
}
