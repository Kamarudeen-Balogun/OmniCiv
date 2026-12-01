import "server-only";
import { getDbContext } from "@/lib/db/context";
import { dataUrlImageKind } from "@/lib/upload/verify-image";
import type { Json } from "@/lib/db/database.types";
import type { ReportBranding } from "@/components/compute/report-doc";

/**
 * Workspace report branding — read/write the (previously unused) `workspaces.branding`
 * jsonb column. This is presentation metadata only: it decorates the report cover
 * (org name, tagline, accent, optional logo) and never touches a computed value.
 *
 * Everything is sanitized at BOTH ends: reads coerce whatever is stored into a
 * known shape, writes validate before persisting. The accent must be a real hex
 * (it lands in a <style> block downstream, so this is also an injection guard),
 * and the logo must be a self-contained `data:image/…` URL under a sane size so a
 * report payload never balloons.
 */

// ~0.5 MB as base64 — big enough for a crisp logo, small enough to embed in every
// report fetch and exported document without bloat.
const MAX_LOGO_CHARS = 700_000;

function cleanText(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  return t ? t.slice(0, max) : undefined;
}

function cleanAccent(v: unknown): string | undefined {
  if (typeof v === "string") {
    const t = v.trim();
    if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(t)) return t.toLowerCase();
  }
  return undefined;
}

function cleanLogo(v: unknown): { ok: true; value?: string } | { ok: false; error: string } {
  if (v == null || v === "") return { ok: true, value: undefined };
  if (typeof v !== "string" || !v.startsWith("data:image/")) {
    return { ok: false, error: "Logo must be an image file." };
  }
  if (v.includes('"') || v.includes("<")) return { ok: false, error: "Logo data is malformed." };
  if (v.length > MAX_LOGO_CHARS) {
    return { ok: false, error: "Logo is too large — use an image under about 0.5 MB." };
  }
  // The prefix is just a claim — sniff the payload's first bytes so a
  // renamed SVG/script can't be stored as a logo.
  if (!dataUrlImageKind(v)) {
    return { ok: false, error: "That file isn't a real PNG, JPEG or WebP image — a renamed file won't work." };
  }
  return { ok: true, value: v };
}

/** Coerce a stored jsonb value into a clean ReportBranding (never throws).
 *  Exported so the public share route can parse a workspace's branding via the
 *  service-role client (no session), reusing the exact same sanitization. */
export function parseBranding(raw: Json | null | undefined): ReportBranding {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const o = raw as Record<string, unknown>;
  const branding: ReportBranding = {};
  const orgName = cleanText(o.orgName, 80);
  const tagline = cleanText(o.tagline, 120);
  const accent = cleanAccent(o.accent);
  // The read path used to trust any `data:image/` prefix — weaker than the
  // write path. Apply the same guards here so a logo stored before the
  // byte check (or written by another route) can't slip through on read.
  const rawLogo = typeof o.logoDataUrl === "string" ? o.logoDataUrl : undefined;
  const logo =
    rawLogo && !rawLogo.includes('"') && !rawLogo.includes("<") && dataUrlImageKind(rawLogo)
      ? rawLogo
      : undefined;
  if (orgName) branding.orgName = orgName;
  if (tagline) branding.tagline = tagline;
  if (accent) branding.accent = accent;
  if (logo) branding.logoDataUrl = logo;
  return branding;
}

/** Current workspace branding — `{}` (all defaults) when nothing is set. */
export async function fetchWorkspaceBranding(): Promise<ReportBranding> {
  const { db, workspaceId } = await getDbContext();
  const { data, error } = await db
    .from("workspaces")
    .select("branding")
    .eq("id", workspaceId)
    .maybeSingle();
  if (error) throw new Error(`fetchWorkspaceBranding: ${error.message}`);
  return parseBranding(data?.branding);
}

/**
 * Persist workspace branding. Returns the sanitized object actually stored so the
 * caller can reflect exactly what will appear on reports. Clearing every field
 * stores `{}`, which reads back as "use OmniCiv defaults".
 */
export async function updateWorkspaceBranding(
  input: ReportBranding,
): Promise<{ ok: true; branding: ReportBranding } | { ok: false; error: string }> {
  const logo = cleanLogo(input.logoDataUrl);
  if (!logo.ok) return { ok: false, error: logo.error };

  const branding: ReportBranding = {};
  const orgName = cleanText(input.orgName, 80);
  const tagline = cleanText(input.tagline, 120);
  const accent = cleanAccent(input.accent);
  if (orgName) branding.orgName = orgName;
  if (tagline) branding.tagline = tagline;
  if (accent) branding.accent = accent;
  if (logo.value) branding.logoDataUrl = logo.value;

  const { db, workspaceId } = await getDbContext();
  const { error } = await db
    .from("workspaces")
    .update({ branding: branding as unknown as Json })
    .eq("id", workspaceId);
  if (error) return { ok: false, error: error.message };
  return { ok: true, branding };
}
