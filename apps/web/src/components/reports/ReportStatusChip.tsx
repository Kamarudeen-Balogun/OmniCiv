"use client";

import { useEffect, useState } from "react";
import { Chip } from "@/components/ui/Chip";
import type { DbReportStatus } from "@/components/reports/SignOffControl";
import {
  REPORT_STATUS_EVENT,
  reportStatusLabel,
  type ReportStatusDetail,
} from "@/lib/reports/report-status";

/**
 * ReportStatusChip — the report header's status badge.
 *
 * It is a client component seeded from the server's status, and it listens
 * for REPORT_STATUS_EVENT (fired by SignOffControl the moment a step lands)
 * so the header moves together with the card instead of sitting one render
 * behind — the 2026-12-01 live check saw "Draft" in the header while the
 * card already showed "In review" / the reviewer, and the header only
 * caught up after approval. The router refresh that follows a step
 * re-seeds the chip from the server render, so the two can never drift.
 */
export function ReportStatusChip({ status }: { status: DbReportStatus }) {
  const [liveStatus, setLiveStatus] = useState<DbReportStatus>(status);
  useEffect(() => {
    setLiveStatus(status);
  }, [status]);
  useEffect(() => {
    const onStatus = (e: Event) => {
      const detail = (e as CustomEvent<ReportStatusDetail>).detail;
      if (!detail || !detail.status) return;
      setLiveStatus(detail.status);
    };
    window.addEventListener(REPORT_STATUS_EVENT, onStatus);
    return () => window.removeEventListener(REPORT_STATUS_EVENT, onStatus);
  }, []);

  return (
    <Chip variant={liveStatus === "approved" || liveStatus === "sealed" ? "verified" : "assumption"}>
      {reportStatusLabel(liveStatus)}
    </Chip>
  );
}
