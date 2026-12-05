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
 * `missing`. The photo is transcribed first and the text is routed
 * against the LIVE catalog (the same route index the text chat uses),
 * so a photo of any live-catalog question extracts — the 16 photo specs
 * the web tier sends are the parameter-spec source the routed methods
 * are joined against, not the vocabulary itself. A routed method with
 * no bulk-form spec comes back route_only with its wizard href instead
 * of a form the chat cannot build.
 *
 * Privacy: the image is forwarded for extraction only and is never stored
 * — not in the database, not in storage, not in logs. Only the parameters
 * the user confirms are ever saved, as a normal analysis.
 *
 * `context` is the user's own typed notes about the photo (the image+text
 * composer): assumptions, conditions, or values the photo does not show.
 * It travels to the orchestrator as the user's own statements — it joins
 * the transcribed text for routing and reaches the extraction prompt
 * marked as theirs, so a diagram-only photo still routes on what the
 * user typed. It is never a separate chat message.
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

/** A live-catalog method the photo routed to but the chat has no
 *  bulk-form spec for — the caller opens its wizard link instead. */
export type RoutedPhotoMethod = {
  key: string;
  name: string;
  href: string | null;
  moduleKey: string | null;
};

function orchestratorBaseUrl(): string | undefined {
  const raw = (process.env.ORCHESTRATOR_URL ?? "").trim().replace(/\/+$/, "");
  return raw || undefined;
}

export async function extractFromPhoto(
  imageDataUrl: string,
  context?: string,
): Promise<{
  extraction: Extraction;
  provider: string;
  model: string | null;
  /** True when the extraction names a live method with no bulk-form
   *  spec — `routed_method` carries its wizard link. */
  route_only: boolean;
  routed_method: RoutedPhotoMethod | null;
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
    body: JSON.stringify({
      image: imageDataUrl,
      methods: photoMethodsForExtract(),
      ...(context ? { context } : {}),
    }),
    // Two vision calls back to back (transcribe, then extract) plus a
    // route lookup — a waking free-tier service needs the headroom.
    signal: AbortSignal.timeout(180_000),
  }).catch(() => {
    throw new Error(
      "The photo-reading service couldn't be reached — it may be waking up after idle. Try again in a minute.",
    );
  });
  const body = (await res.json().catch(() => ({}))) as {
    extraction?: unknown;
    extracted_by?: { provider?: unknown; model?: unknown };
    route_only?: unknown;
    routed_method?: unknown;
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
  const routed =
    body.routed_method && typeof body.routed_method === "object"
      ? (body.routed_method as Record<string, unknown>)
      : null;
  return {
    extraction,
    provider:
      typeof body.extracted_by?.provider === "string"
        ? body.extracted_by.provider
        : "unknown",
    model:
      typeof body.extracted_by?.model === "string" ? body.extracted_by.model : null,
    route_only: body.route_only === true,
    routed_method:
      routed && typeof routed.key === "string"
        ? {
            key: routed.key,
            name: typeof routed.name === "string" ? routed.name : routed.key,
            href: typeof routed.href === "string" ? routed.href : null,
            moduleKey:
              typeof routed.moduleKey === "string" ? routed.moduleKey : null,
          }
        : null,
  };
}
