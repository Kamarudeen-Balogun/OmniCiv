"use client";

import { useEffect, useState } from "react";
import { Chip } from "@/components/ui/Chip";
import { STATUS_VARIANT, type ProjectStatus } from "@/lib/data/projects";
import {
  PROJECT_STATUS_EVENT,
  type ProjectStatusDetail,
} from "@/lib/projects/project-status";

/**
 * ProjectStatusChip — the project header's stage badge.
 *
 * It is a client component seeded from the server's status, and it listens
 * for PROJECT_STATUS_EVENT (fired by ProjectStatusControl the moment a
 * stage change lands) so the header moves together with the control
 * instead of sitting one render behind — the 2026-12-02 shutdown test
 * (D3) saw "Draft" in the header while the Active button already showed
 * pressed, and the badge only caught up after a reload. The router
 * refresh that follows a change re-seeds the chip from the server render,
 * so the two can never drift. The slug scopes the event to this project.
 */
export function ProjectStatusChip({ slug, status }: { slug: string; status: ProjectStatus }) {
  const [liveStatus, setLiveStatus] = useState<ProjectStatus>(status);
  useEffect(() => {
    setLiveStatus(status);
  }, [status]);
  useEffect(() => {
    const onStatus = (e: Event) => {
      const detail = (e as CustomEvent<ProjectStatusDetail>).detail;
      if (!detail || detail.slug !== slug || !detail.status) return;
      setLiveStatus(detail.status);
    };
    window.addEventListener(PROJECT_STATUS_EVENT, onStatus);
    return () => window.removeEventListener(PROJECT_STATUS_EVENT, onStatus);
  }, [slug]);

  return <Chip variant={STATUS_VARIANT[liveStatus]}>{liveStatus}</Chip>;
}
