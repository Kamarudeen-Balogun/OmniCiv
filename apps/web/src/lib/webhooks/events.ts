import type { WebhookEvent } from "@/lib/webhooks/sign";

/**
 * Outbound webhook event payloads (v1). Every delivery posts
 * `{ event, delivered_at, data }` — the receiver switches on `event` and
 * reads `data`. URLs are real links into the app, so a receiver can open
 * the thing that happened.
 */

export type WebhookEventData = {
  "analysis.completed": {
    analysis_slug: string;
    project_slug: string;
    module_key: string;
    title: string;
    input_hash: string;
    engine_version: string | null;
    url: string;
  };
  "report.status_changed": {
    report_slug: string;
    project_slug: string;
    title: string;
    from_status: string;
    to_status: string;
    url: string;
  };
  "project.member_added": {
    project_slug: string;
    user_id: string;
    role: string;
    url: string;
  };
};

export type WebhookEventPayload<E extends WebhookEvent = WebhookEvent> = {
  event: E;
  delivered_at: string;
  data: WebhookEventData[E];
};

export function analysisUrl(projectSlug: string, analysisSlug: string): string {
  return `/projects/${projectSlug}/analyses/${analysisSlug}`;
}

export function reportUrl(projectSlug: string, reportSlug: string): string {
  return `/projects/${projectSlug}/reports/${reportSlug}`;
}

export function projectUrl(projectSlug: string): string {
  return `/projects/${projectSlug}`;
}
