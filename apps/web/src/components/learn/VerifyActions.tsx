"use client";

import { useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { openCertificatePrintWindow } from "./certificate-doc";
import {
  assertionUrl,
  verificationUrl,
  type CertificateRecord,
  type TrackCertificateRecord,
} from "@/lib/learn/certificates";

/**
 * VerifyActions — the buttons on a public verification page: download the
 * certificate as a PDF (print window → "Save as PDF"), copy the verification
 * link, and open the machine-readable Open Badges 3.0 assertion. Public by
 * design: the certificate is meant to be shared and checked by anyone.
 */
export function VerifyActions({ cert }: { cert: CertificateRecord | TrackCertificateRecord }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  return (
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
            toast.error("Could not copy the link", "Copy the address from your browser instead.");
          }
        }}
      >
        <Icon name={copied ? "check" : "copy"} size={17} />
        {copied ? "Copied" : "Copy verification link"}
      </button>
      <Link href={assertionUrl(cert.code) as Route} className="btn btn-soft h-11 flex-1">
        <Icon name="file-text" size={17} /> Assertion (JSON)
      </Link>
    </div>
  );
}
