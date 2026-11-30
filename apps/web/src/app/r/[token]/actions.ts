"use server";

import { verifySharedReport, type ReportVerification } from "@/lib/db/reports";

/**
 * Public verification — no auth. The share token is the authorization, the
 * same as the page itself. The visitor's identity is never collected; the
 * audit entry records only the outcome.
 */
export async function verifySharedReportAction(token: string): Promise<ReportVerification | null> {
  return verifySharedReport(token);
}
