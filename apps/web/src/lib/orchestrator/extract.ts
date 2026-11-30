import "server-only";

import { photoMethodsForExtract } from "@/lib/solve-from-photo/methods";

/**
 * Vision extraction for "Solve from a photo", via the orchestrator service.
 *
 * The orchestrator reads the photo with a vision model (Gemini first, Z.ai
 * vision as fallback) and returns ONLY an extraction: which method the
 * question is, the parameters with values + units, the stated assumptions,
 * and what is unclear or missing. The model never computes and never
 * invents a value — a parameter the photo does not show comes back in
 * `missing`. The web tier sends the supported-method vocabulary with the
 * image so the extraction can only name a method the solver can run.
 *
 * Privacy: the image is forwarded for extraction only and is never stored
 * — not in the database, not in storage, not in logs. Only the parameters
 * the user confirms are ever saved, as a normal analysis.
 *
 * Honest failure, by design: when the orchestrator is not configured
 * (ORCHESTRATOR_URL unset) or cannot be reached, the caller gets a plain
 * message instead of a made-up extraction.
 */

export type ExtractedParameter = {
  name: string;
  value: number | string;
  unit: string;
};

export type Extraction = {
  methodKey: string;
  parameters: ExtractedParameter[];
  assumptions: string[];
  unclear: string[];
  missing: string[];
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export async function extractFromPhoto(imageDataUrl: string): Promise<{
  extraction: Extraction;
  provider: string;
  model: string | null;
}> {
  const base = orchestratorBaseUrl();
  if (!base) {
    throw new Error(
      "Photo solving is not set up yet — the orchestrator service has no URL configured.",
    );
  }
  const res = await fetch(`${base}/extract`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ image: imageDataUrl, methods: photoMethodsForExtract() }),
    signal: AbortSignal.timeout(90_000),
  }).catch(() => {
    throw new Error(
      "The photo-reading service couldn't be reached — it may be waking up after idle. Try again in a minute.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    extraction?: unknown;
    extracted_by?: { provider?: unknown; model?: unknown };
    unavailable?: unknown;
  };
  if (!res.ok || !body.extraction || typeof body.extraction !== "object") {
    throw new Error(
      typeof body.unavailable === "string" && body.unavailable
        ? body.unavailable
        : "The photo couldn't be read.",
    );
  }
  const extraction = body.extraction as Extraction;
  return {
    extraction,
    provider:
      typeof body.extracted_by?.provider === "string"
        ? body.extracted_by.provider
        : "unknown",
    model:
      typeof body.extracted_by?.model === "string" ? body.extracted_by.model : null,
  };
}
