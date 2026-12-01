"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CopyButton } from "@/components/compute/CopyButton";
import { API_KEY_SCOPES, API_KEY_SCOPE_LABELS, type ApiKeyScope } from "@/lib/api/scopes";
import {
  WEBHOOK_EVENTS,
  WEBHOOK_EVENT_LABELS,
  type WebhookEvent,
} from "@/lib/webhooks/event-list";
import type { ApiKeyRow } from "@/lib/db/api-keys";
import type {
  WebhookDeliveryRow,
  WebhookEndpointRow,
} from "@/lib/db/webhooks";
import {
  createApiKeyAction,
  createWebhookEndpointAction,
  deleteWebhookEndpointAction,
  listWebhookDeliveriesAction,
  redeliverWebhookAction,
  revokeApiKeyAction,
  setWebhookEndpointActiveAction,
} from "@/app/(app)/settings/api-actions";

/**
 * API access card in Settings — personal API keys for /api/v1 plus
 * outbound webhook subscriptions. Two halves, one card:
 *
 * Keys: a name + scopes create a key shown ONCE (copy it now — the
 * server stores only its hash and never returns the full key again).
 * Revoking is a ConfirmDialog; a revoked key answers 401 from then on.
 *
 * Webhooks: a URL + events create an endpoint whose signing secret is
 * also shown once. Deliveries are listed per endpoint (latest 10) with
 * their HTTP status, so a dead endpoint is visible; a failed delivery
 * can be re-sent from here. Pausing an endpoint stops new deliveries
 * without deleting the subscription.
 *
 * v1 scope, stated on the card: keys are personal (your projects only),
 * 60 requests/minute per key, and webhooks fire for your own projects.
 * The full contract lives in the API & webhooks doc.
 */

function formatDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ScopeChip({ scope }: { scope: string }) {
  return <span className="chip chip-neutral mono">{scope}</span>;
}

export function ApiAccessCard({
  initialKeys,
  initialEndpoints,
}: {
  initialKeys: ApiKeyRow[];
  initialEndpoints: WebhookEndpointRow[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();

  // Key creation.
  const [keyName, setKeyName] = useState("");
  const [keyScopes, setKeyScopes] = useState<ApiKeyScope[]>(["compute:run"]);
  const [newKey, setNewKey] = useState<{ key: string; name: string } | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyRow | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);

  // Endpoint creation.
  const [hookUrl, setHookUrl] = useState("");
  const [hookEvents, setHookEvents] = useState<WebhookEvent[]>([
    "analysis.completed",
  ]);
  const [newSecret, setNewSecret] = useState<{ secret: string; url: string } | null>(null);
  const [hookError, setHookError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebhookEndpointRow | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Deliveries per endpoint, loaded on demand.
  const [deliveries, setDeliveries] = useState<Record<string, WebhookDeliveryRow[]>>({});
  const [deliveriesOpen, setDeliveriesOpen] = useState<Record<string, boolean>>({});
  const [deliveriesLoading, setDeliveriesLoading] = useState<string | null>(null);

  function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }

  function createKey() {
    if (pending || !keyName.trim()) return;
    setKeyError(null);
    setNewKey(null);
    start(async () => {
      const res = await createApiKeyAction(keyName.trim(), keyScopes);
      if (res.ok) {
        setNewKey({ key: res.key, name: res.name });
        setKeyName("");
        toast.success("API key created", "Copy it now — it won't be shown again.");
        router.refresh();
      } else {
        setKeyError(res.error);
      }
    });
  }

  function revokeKey() {
    if (!revokeTarget || pending) return;
    setRevokeError(null);
    start(async () => {
      const res = await revokeApiKeyAction(revokeTarget.id);
      if (res.ok) {
        toast.success("API key revoked", revokeTarget.name);
        setRevokeTarget(null);
        router.refresh();
      } else {
        setRevokeError(res.error);
      }
    });
  }

  function createEndpoint() {
    if (pending || !hookUrl.trim()) return;
    setHookError(null);
    setNewSecret(null);
    start(async () => {
      const res = await createWebhookEndpointAction(hookUrl.trim(), hookEvents);
      if (res.ok) {
        setNewSecret({ secret: res.secret, url: res.url });
        setHookUrl("");
        toast.success("Webhook endpoint added", "Copy the signing secret now.");
        router.refresh();
      } else {
        setHookError(res.error);
      }
    });
  }

  function deleteEndpoint() {
    if (!deleteTarget || pending) return;
    setDeleteError(null);
    start(async () => {
      const res = await deleteWebhookEndpointAction(deleteTarget.id);
      if (res.ok) {
        toast.success("Webhook endpoint deleted", deleteTarget.url);
        setDeleteTarget(null);
        router.refresh();
      } else {
        setDeleteError(res.error);
      }
    });
  }

  async function toggleDeliveries(endpointId: string) {
    const open = !deliveriesOpen[endpointId];
    setDeliveriesOpen((prev) => ({ ...prev, [endpointId]: open }));
    if (open && !deliveries[endpointId]) {
      setDeliveriesLoading(endpointId);
      const rows = await listWebhookDeliveriesAction(endpointId);
      setDeliveries((prev) => ({ ...prev, [endpointId]: rows }));
      setDeliveriesLoading(null);
    }
  }

  async function redeliver(deliveryId: string, endpointId: string) {
    const res = await redeliverWebhookAction(deliveryId);
    if (res.ok) {
      toast.success("Delivery re-sent", "Check the endpoint for the new attempt.");
      const rows = await listWebhookDeliveriesAction(endpointId);
      setDeliveries((prev) => ({ ...prev, [endpointId]: rows }));
    } else {
      toast.error("Re-delivery failed", res.error);
    }
  }

  return (
    <section className="card" aria-label="API access">
      <header className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">API access</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Personal keys for the public API (<span className="mono">/api/v1</span>) and
          outbound webhooks for your projects. Keys are personal — they see only
          your projects — and limited to 60 requests a minute.{" "}
          <Link href="/docs/api-webhooks" className="font-medium text-primary underline">
            API &amp; webhooks docs
          </Link>
        </p>
      </header>

      {/* ── API keys ─────────────────────────────────────────────────── */}
      <div className="space-y-3 px-4 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">API keys</h3>

        {initialKeys.length === 0 && !newKey && (
          <p className="text-sm text-muted">No API keys yet.</p>
        )}
        <ul className="divide-y divide-border">
          {initialKeys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {k.name}
                  {k.revoked_at && <span className="chip chip-danger">Revoked</span>}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <span className="mono">{k.key_prefix}…</span>
                  {k.scopes.map((s) => (
                    <ScopeChip key={s} scope={s} />
                  ))}
                </p>
                <p className="mt-0.5 text-xs text-faint">
                  Created {formatDate(k.created_at)} · Last used {formatDate(k.last_used_at)}
                </p>
              </div>
              {!k.revoked_at && (
                <button
                  type="button"
                  onClick={() => setRevokeTarget(k)}
                  disabled={pending}
                  className="btn btn-ghost h-9 text-danger disabled:opacity-60"
                >
                  Revoke
                </button>
              )}
            </li>
          ))}
        </ul>

        {newKey && (
          <div role="status" className="rounded-md border border-success bg-success/5 px-3 py-3">
            <p className="text-sm font-medium text-success">
              Key created — copy it now. It will not be shown again.
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2">
              <code className="mono break-all rounded bg-surface px-2 py-1 text-xs">{newKey.key}</code>
              <CopyButton text={newKey.key} label="Copy key" />
            </p>
          </div>
        )}

        <div className="space-y-2 border-t border-border pt-3">
          <label htmlFor="api-key-name" className="block text-sm font-medium">
            New key
          </label>
          <input
            id="api-key-name"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="e.g. SiteLedger sync"
            maxLength={80}
            className="input h-10 w-full"
          />
          <fieldset>
            <legend className="text-xs font-medium text-muted">Scopes</legend>
            <div className="mt-1.5 flex flex-wrap gap-3">
              {API_KEY_SCOPES.map((scope) => (
                <label key={scope} className="inline-flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={keyScopes.includes(scope)}
                    onChange={() => setKeyScopes((prev) => toggle(prev, scope))}
                    className="h-4 w-4 accent-primary"
                  />
                  {API_KEY_SCOPE_LABELS[scope]}
                  <span className="mono text-xs text-faint">{scope}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {keyError && <p role="alert" className="text-sm text-danger">{keyError}</p>}
          <button
            type="button"
            onClick={createKey}
            disabled={pending || !keyName.trim()}
            className="btn btn-primary min-h-10 disabled:opacity-60"
          >
            <Icon name="plus" size={15} /> Create key
          </button>
        </div>
      </div>

      {/* ── Webhooks ─────────────────────────────────────────────────── */}
      <div className="space-y-3 border-t border-border px-4 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">Webhooks</h3>
        <p className="text-xs leading-relaxed text-muted">
          OmniCiv posts a signed JSON event to your URL when an analysis completes, a
          report changes status, or someone joins a project. Deliveries are
          best-effort; every attempt is logged below, and a failed one can be
          re-sent.
        </p>

        {initialEndpoints.length === 0 && !newSecret && (
          <p className="text-sm text-muted">No webhook endpoints yet.</p>
        )}
        <ul className="divide-y divide-border">
          {initialEndpoints.map((e) => (
            <li key={e.id} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-all text-sm font-medium">{e.url}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    {e.events.map((ev) => (
                      <span key={ev} className="chip chip-neutral mono">{ev}</span>
                    ))}
                    {!e.active && <span className="chip chip-neutral">Paused</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-faint">Added {formatDate(e.created_at)}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleDeliveries(e.id)}
                    disabled={pending}
                    className="btn btn-ghost h-9 disabled:opacity-60"
                  >
                    {deliveriesOpen[e.id] ? "Hide deliveries" : "Deliveries"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      start(async () => {
                        await setWebhookEndpointActiveAction(e.id, !e.active);
                        router.refresh();
                      })
                    }
                    disabled={pending}
                    className="btn btn-ghost h-9 disabled:opacity-60"
                  >
                    {e.active ? "Pause" : "Resume"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(e)}
                    disabled={pending}
                    className="btn btn-ghost h-9 text-danger disabled:opacity-60"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {deliveriesOpen[e.id] && (
                <div className="mt-3">
                  {deliveriesLoading === e.id ? (
                    <p className="text-xs text-muted">Loading deliveries…</p>
                  ) : (deliveries[e.id] ?? []).length === 0 ? (
                    <p className="text-xs text-muted">No deliveries yet.</p>
                  ) : (
                    <ul className="divide-y divide-border rounded-md border border-border">
                      {deliveries[e.id].map((d) => (
                        <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2">
                              <span className="mono font-medium">{d.event}</span>
                              <span className={d.status === "delivered" ? "text-success" : "text-danger"}>
                                {d.status}
                                {d.response_status !== null ? ` · HTTP ${d.response_status}` : ""}
                              </span>
                            </p>
                            {d.error && <p className="mt-0.5 text-muted">{d.error}</p>}
                            <p className="mt-0.5 text-faint">{formatDate(d.created_at)}</p>
                          </div>
                          {d.status === "failed" && (
                            <button
                              type="button"
                              onClick={() => redeliver(d.id, e.id)}
                              className="btn btn-ghost h-8"
                            >
                              Re-send
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>

        {newSecret && (
          <div role="status" className="rounded-md border border-success bg-success/5 px-3 py-3">
            <p className="text-sm font-medium text-success">
              Signing secret — copy it now. It verifies every delivery and won&apos;t be shown again.
            </p>
            <p className="mt-2 flex flex-wrap items-center gap-2">
              <code className="mono break-all rounded bg-surface px-2 py-1 text-xs">{newSecret.secret}</code>
              <CopyButton text={newSecret.secret} label="Copy secret" />
            </p>
          </div>
        )}

        <div className="space-y-2 border-t border-border pt-3">
          <label htmlFor="webhook-url" className="block text-sm font-medium">
            New endpoint
          </label>
          <input
            id="webhook-url"
            value={hookUrl}
            onChange={(e) => setHookUrl(e.target.value)}
            placeholder="https://your-server.example.com/omniciv-events"
            inputMode="url"
            className="input h-10 w-full"
          />
          <fieldset>
            <legend className="text-xs font-medium text-muted">Events</legend>
            <div className="mt-1.5 flex flex-wrap gap-3">
              {WEBHOOK_EVENTS.map((event) => (
                <label key={event} className="inline-flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={hookEvents.includes(event)}
                    onChange={() => setHookEvents((prev) => toggle(prev, event))}
                    className="h-4 w-4 accent-primary"
                  />
                  {WEBHOOK_EVENT_LABELS[event]}
                </label>
              ))}
            </div>
          </fieldset>
          {hookError && <p role="alert" className="text-sm text-danger">{hookError}</p>}
          <button
            type="button"
            onClick={createEndpoint}
            disabled={pending || !hookUrl.trim()}
            className="btn btn-primary min-h-10 disabled:opacity-60"
          >
            <Icon name="plus" size={15} /> Add endpoint
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={revokeTarget !== null}
        onClose={() => { setRevokeTarget(null); setRevokeError(null); }}
        onConfirm={revokeKey}
        title="Revoke this API key?"
        description={
          revokeTarget
            ? <>The key <span className="font-medium">{revokeTarget.name}</span> ({revokeTarget.key_prefix}…) will stop working immediately. Anything using it must be given a new key.</>
            : undefined
        }
        confirmLabel="Revoke key"
        busyLabel="Revoking…"
        pending={pending}
        error={revokeError}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => { setDeleteTarget(null); setDeleteError(null); }}
        onConfirm={deleteEndpoint}
        title="Delete this webhook endpoint?"
        description={
          deleteTarget
            ? <>OmniCiv will stop posting events to <span className="mono break-all">{deleteTarget.url}</span>. Its delivery history goes with it.</>
            : undefined
        }
        confirmLabel="Delete endpoint"
        busyLabel="Deleting…"
        pending={pending}
        error={deleteError}
      />
    </section>
  );
}
