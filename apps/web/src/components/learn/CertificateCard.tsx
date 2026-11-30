"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { CertificateView } from "./CertificateView";
import { openCertificatePrintWindow } from "./certificate-doc";
import { verificationUrl, type CertificateRecord } from "@/lib/learn/certificates";
import { claimCertificateAction } from "@/app/(app)/learn/actions";

/**
 * CertificateCard — the certificate on a passed course's page.
 *
 * - Certificate issued: the certificate itself, with Download PDF (print
 *   window → "Save as PDF", the report pattern), a copyable verification
 *   link, and the public verification page.
 * - Passed but no certificate yet (passed before the migration was applied):
 *   a "ready to claim" card — one tap verifies mastery server-side and
 *   issues it, then opens the verification page.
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
  const router = useRouter();
  const [claiming, setClaiming] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!passed) return null;

  if (!cert) {
    return (
      <div className="card p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
            <Icon name="award" size={21} />
          </span>
          <div>
            <h3 className="font-semibold">Your certificate is ready</h3>
            <p className="mt-0.5 text-sm text-muted">
              You passed this course — test at or above the pass mark with every checkpoint done.
              Claim your certificate to get its shareable verification link.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary mt-4 h-11 w-full"
          disabled={claiming}
          onClick={async () => {
            setClaiming(true);
            const res = await claimCertificateAction(courseId);
            setClaiming(false);
            if (!res.ok) {
              toast.error("Could not issue the certificate", res.error);
              return;
            }
            toast.success("Certificate issued", "Opening its verification page.");
            router.push(`/c/${res.code}` as Route);
          }}
        >
          <Icon name="award" size={17} />
          {claiming ? "Issuing…" : "Claim your certificate"}
        </button>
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
