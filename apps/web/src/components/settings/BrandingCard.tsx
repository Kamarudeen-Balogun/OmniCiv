"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import type { ReportBranding } from "@/components/compute/report-doc";
import { sniffImageKind } from "@/lib/upload/verify-image";
import { updateWorkspaceBrandingAction } from "@/app/(app)/settings/actions";

/**
 * Report branding card (Settings). Edits the workspace's report identity —
 * org name, tagline, accent color and an optional logo — which decorate report
 * covers and exports. This is PRESENTATION ONLY: it never touches a computed
 * value or a worked step, so a firm's colour can never change the meaning of a
 * "Verified" mark. The whole object is saved at once (a full replace), so the
 * live preview above the fields is exactly what a report cover will show.
 */

// Default cover accent (teal) — matches report-doc's ACCENT. Empty accent reads
// back as "use this default", so the preview and the Teal swatch both use it.
const DEFAULT_ACCENT = "#0f766e";

// A small, professional preset palette. Custom hex is always allowed too.
const SWATCHES: { hex: string; name: string }[] = [
  { hex: "#0f766e", name: "Teal" },
  { hex: "#1d4ed8", name: "Blue" },
  { hex: "#4338ca", name: "Indigo" },
  { hex: "#0f172a", name: "Ink" },
  { hex: "#15803d", name: "Green" },
  { hex: "#b45309", name: "Amber" },
  { hex: "#be123c", name: "Rose" },
  { hex: "#7c3aed", name: "Violet" },
];

// Mirror the server cap (lib/db/branding.ts): ~0.5 MB file ≈ 700k data-URL chars.
const MAX_LOGO_CHARS = 700_000;

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function BrandingCard({ initial }: { initial: ReportBranding }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [orgName, setOrgName] = useState(initial.orgName ?? "");
  const [tagline, setTagline] = useState(initial.tagline ?? "");
  const [accent, setAccent] = useState(initial.accent ?? "");
  const [logo, setLogo] = useState<string | undefined>(initial.logoDataUrl);

  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  const effectiveAccent = HEX_RE.test(accent) ? accent : DEFAULT_ACCENT;
  const accentValid = accent === "" || HEX_RE.test(accent);

  // Enable Save only when something differs from what's stored.
  const dirty = useMemo(() => {
    return (
      (orgName.trim() || undefined) !== (initial.orgName ?? undefined) ||
      (tagline.trim() || undefined) !== (initial.tagline ?? undefined) ||
      (accent.trim().toLowerCase() || undefined) !== (initial.accent ?? undefined) ||
      logo !== initial.logoDataUrl
    );
  }, [orgName, tagline, accent, logo, initial]);

  function touched() {
    if (saved) setSaved(false);
    if (error) setError(null);
  }

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    touched();
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file (PNG, JPEG or WebP).");
      return;
    }
    // file.type is just the claimed MIME — sniff the first bytes so a
    // renamed SVG/script can't be read in as a logo. The server re-checks
    // the data URL's bytes before storing; this is the early, friendly no.
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (!sniffImageKind(head)) {
      setError("That file isn't a real PNG, JPEG or WebP image — a renamed file won't work.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      if (!url.startsWith("data:image/")) {
        setError("That file could not be read as an image.");
        return;
      }
      if (url.length > MAX_LOGO_CHARS) {
        setError("Logo is too large — use an image under about 0.5 MB.");
        return;
      }
      setLogo(url);
    };
    reader.onerror = () => setError("That file could not be read.");
    reader.readAsDataURL(file);
  }

  function save() {
    if (pending || !accentValid) return;
    setError(null);
    start(async () => {
      const res = await updateWorkspaceBrandingAction({
        orgName: orgName.trim() || undefined,
        tagline: tagline.trim() || undefined,
        accent: HEX_RE.test(accent) ? accent.toLowerCase() : undefined,
        logoDataUrl: logo,
      });
      if (res.ok) {
        // Reflect exactly what was stored (server sanitizes).
        setOrgName(res.branding.orgName ?? "");
        setTagline(res.branding.tagline ?? "");
        setAccent(res.branding.accent ?? "");
        setLogo(res.branding.logoDataUrl);
        setSaved(true);
        toast.success("Branding saved", "Appears on new report views and exports.");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  const previewOrg = orgName.trim() || "OmniCiv";
  const previewTag = tagline.trim() || "Verified engineering";
  const inputCls =
    "mt-1 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <div>
          <h2 className="text-sm font-semibold">Report branding</h2>
        </div>
        <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
      </summary>

      <div className="space-y-4 border-t border-border p-4">
        {/* Live cover preview — the brand block a report cover will render. */}
        <div
          className="rounded-lg border border-border bg-surface-2 p-4"
          style={{ borderTopColor: effectiveAccent, borderTopWidth: 3 }}
        >
          <div className="flex items-center gap-3">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt="Logo preview"
                className="h-11 w-11 shrink-0 rounded-md object-contain"
              />
            ) : (
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-sm font-bold text-white"
                style={{ backgroundColor: effectiveAccent }}
              >
                {previewOrg.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-base font-semibold" style={{ color: effectiveAccent }}>
                {previewOrg}
              </p>
              <p className="truncate text-xs text-muted">{previewTag}</p>
            </div>
          </div>
        </div>

        {/* Org name */}
        <label className="block">
          <span className="text-xs font-medium text-faint">Organisation name</span>
          <input
            value={orgName}
            onChange={(e) => {
              setOrgName(e.target.value);
              touched();
            }}
            maxLength={80}
            placeholder="OmniCiv"
            className={inputCls}
          />
        </label>

        {/* Tagline */}
        <label className="block">
          <span className="text-xs font-medium text-faint">Tagline</span>
          <input
            value={tagline}
            onChange={(e) => {
              setTagline(e.target.value);
              touched();
            }}
            maxLength={120}
            placeholder="Verified engineering"
            className={inputCls}
          />
        </label>

        {/* Accent */}
        <div>
          <span className="text-xs font-medium text-faint">Accent colour</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            {SWATCHES.map((s) => {
              const active = effectiveAccent.toLowerCase() === s.hex.toLowerCase();
              return (
                <button
                  key={s.hex}
                  type="button"
                  title={s.name}
                  aria-label={`Accent colour ${s.name}`}
                  onClick={() => {
                    setAccent(s.hex);
                    touched();
                  }}
                  className={`grid h-10 w-10 place-items-center rounded-full ring-offset-2 ring-offset-surface transition-shadow ${
                    active ? "ring-2 ring-text" : "ring-1 ring-border hover:ring-text/40"
                  }`}
                  style={{ backgroundColor: s.hex }}
                >
                  {active ? <Icon name="check" size={14} className="text-white" /> : null}
                </button>
              );
            })}
            <span className="mx-1 h-6 w-px bg-border" />
            <input
              value={accent}
              onChange={(e) => {
                setAccent(e.target.value);
                touched();
              }}
              placeholder={DEFAULT_ACCENT}
              spellCheck={false}
              className={`mono h-8 w-28 rounded-md border bg-surface px-2 text-xs uppercase outline-none focus:border-primary ${
                accentValid ? "border-border" : "border-danger"
              }`}
            />
          </div>
          {!accentValid ? (
            <p className="mt-1 text-xs text-danger">Enter a hex colour like #0f766e, or clear to use the default.</p>
          ) : null}
        </div>

        {/* Logo */}
        <div>
          <span className="text-xs font-medium text-faint">Logo</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onPickFile}
              className="hidden"
            />
            <button type="button" onClick={() => fileRef.current?.click()} className="btn btn-soft h-9">
              <Icon name="upload" size={15} /> {logo ? "Replace logo" : "Upload logo"}
            </button>
            {logo ? (
              <button
                type="button"
                onClick={() => {
                  setLogo(undefined);
                  touched();
                }}
                className="btn btn-ghost h-9"
              >
                <Icon name="x" size={15} /> Remove
              </button>
            ) : null}
            <span className="text-xs text-faint">PNG, JPEG or WebP · under ~0.5 MB · embedded in the document</span>
          </div>
        </div>

        {error ? <p className="text-xs text-danger">{error}</p> : null}

        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <p className="min-w-0 text-xs leading-relaxed text-faint">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-accent">
                <Icon name="check" size={14} /> Saved — appears on new report views and exports.
              </span>
            ) : (
              "Leave a field blank to use the OmniCiv default."
            )}
          </p>
          <button
            type="button"
            onClick={save}
            disabled={pending || !dirty || !accentValid}
            className="btn btn-primary h-9 shrink-0 whitespace-nowrap disabled:opacity-60"
          >
            <Icon
              name={pending ? "activity" : "check"}
              size={15}
              className={pending ? "animate-spin" : ""}
            />
            {pending ? "Saving…" : "Save branding"}
          </button>
        </div>
      </div>
    </details>
  );
}
