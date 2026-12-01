"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { CertificateView } from "./CertificateView";
import { openCertificatePrintWindow } from "./certificate-doc";
import { verificationUrl, type CertificateRecord } from "@/lib/learn/certificates";
import { trackOfCourse } from "@/lib/data/learn";

/**
 * CertificateCard — the certificate on a passed course's page.
 *
 * - Grandfathered certificate issued: the certificate itself, with Download
 *   PDF (print window → "Save as PDF", the report pattern), a copyable
 *   verification link, and the public verification page.
 * - Passed but no certificate (course certificates are no longer issued):
 *   a pointer to the track certificate — pass every course in the track
 *   and the track exam to earn it. No claim button here by design.
 * - Not passed: nothing. The certificate is earned by passing, and the test
 *   gateway on this page already says what passing takes.
 */
export function CertificateCard({
  cert,
  courseId,
  passed,
}: {
  cert: CertificateRecord | null;
  courseId: string;
  passed: boolean;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!passed) return null;

  if (!cert) {
    const track = trackOfCourse(courseId);
    return (
      <div className="card p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
            <Icon name="award" size={21} />
          </span>
          <div>
            <h3 className="font-semibold">Course passed — certificate lives at the track</h3>
            <p className="mt-0.5 text-sm text-muted">
              Course certificates are no longer issued. Pass every course in the{" "}
              {track ? track.title : "track"} and its exam (70% or better) to earn the track
              certificate.
            </p>
          </div>
        </div>
        {track ? (
          <Link href={`/certificates/${track.slug}` as Route} className="btn btn-primary mt-4 h-11 w-full">
            <Icon name="award" size={17} /> See the {track.title} track
          </Link>
        ) : null}
      </div>
    );
  }

  const verifyHref = `/c/${cert.code}` as Route;
  return (
    <div className="space-y-3">
      <CertificateView cert={cert} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          className="btn btn-primary h-11 flex-1"
          onClick={() => {
            if (openCertificatePrintWindow(cert)) {
              toast.success("Opening print view", "Choose “Save as PDF” in the dialog.");
            } else {
              toast.error("Pop-up blocked", "Allow pop-ups for this site, then try again.");
            }
          }}
        >
          <Icon name="download" size={17} /> Download PDF
        </button>
        <button
          type="button"
          className="btn btn-soft h-11 flex-1"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(verificationUrl(cert.code));
              setCopied(true);
              toast.success("Verification link copied");
              window.setTimeout(() => setCopied(false), 2500);
            } catch {
              toast.error("Could not copy the link", "Copy it from the verification page instead.");
            }
          }}
        >
          <Icon name={copied ? "check" : "copy"} size={17} />
          {copied ? "Copied" : "Copy verification link"}
        </button>
      </div>
      <Link href={verifyHref} className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
        Open the public verification page <Icon name="external" size={13} />
      </Link>
    </div>
  );
}
