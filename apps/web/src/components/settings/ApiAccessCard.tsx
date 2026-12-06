"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CopyButton } from "@/components/compute/CopyButton";
import { API_KEY_SCOPES, API_KEY_SCOPE_LABELS, type ApiKeyScope } from "@/lib/api/scopes";
import { apiErrorText } from "@/lib/api/error-text";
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
  deleteApiKeyAction,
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
 * The one-time display is never refreshed away: it stays on screen
 * until the user taps "Done — I've saved it", and only then does the
 * list refresh. Revoking is a ConfirmDialog; a revoked key answers 401
 * from then on, and only a revoked key can be deleted (Delete appears
 * after revoking; deleting the row fully retires the key). While the
 * one-time key is on screen, two test buttons prove it works without
 * any tester app: "Test this key" (GET /api/v1/projects) and "Test
 * compute" (POST the documented beam example) — both use only the key
 * already on screen, never stored or sent anywhere else.
 *
 * Webhooks: a URL + events create an endpoint whose signing secret is
 * also shown once, under the same never-refresh rule. Deliveries are
 * listed per endpoint (latest 10) with their HTTP status, so a dead
 * endpoint is visible; a failed delivery can be re-sent from here.
 * Pausing an endpoint stops new deliveries without deleting the
 * subscription.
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
  // Busy state is plain useState, one flag per action — never a shared
  // useTransition. A transition's pending flag only clears once the
  // revalidated server render settles, and every api-action calls
  // revalidatePath("/settings"); on a slow render the whole card went
  // dead — Create key stayed disabled and the key box never appeared.
  // A plain flag clears in `finally` the moment the action answers, and
  // one action's busyness never blocks the others.
  const [creatingKey, setCreatingKey] = useState(false);
  const [revokingKey, setRevokingKey] = useState(false);
  const [deletingKey, setDeletingKey] = useState(false);
  const [creatingEndpoint, setCreatingEndpoint] = useState(false);
  const [deletingEndpoint, setDeletingEndpoint] = useState(false);
  const [togglingEndpoint, setTogglingEndpoint] = useState<string | null>(null);
  const [redelivering, setRedelivering] = useState<string | null>(null);

  // The list rows are local state, seeded from the server props — a
  // successful mutation updates the row at once instead of waiting on
  // the revalidated server render (which the service worker could serve
  // stale — the 2026-12-01 live check saw a revoked key keep its old row
  // until a reload). The row just changed never lies. Props re-seed the
  // lists when the server render does arrive. No manual router.refresh()
  // after a mutation: every api-action revalidates /settings, and that
  // revalidation re-renders the list once on its own (the create flow
  // proves it — the new row appears with no explicit refresh). An extra
  // refresh only forced a second back-to-back re-render of the same
  // list, and that churn detached the Delete button's node between
  // locate and click after a revoke (polish P7).
  const [keys, setKeys] = useState(initialKeys);
  const [endpoints, setEndpoints] = useState(initialEndpoints);
  useEffect(() => {
    setKeys(initialKeys);
  }, [initialKeys]);
  useEffect(() => {
    setEndpoints(initialEndpoints);
  }, [initialEndpoints]);

  // Key creation.
  const [keyName, setKeyName] = useState("");
  const [keyScopes, setKeyScopes] = useState<ApiKeyScope[]>(["compute:run"]);
  const [newKey, setNewKey] = useState<{ key: string; name: string; id: string } | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<ApiKeyRow | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [deleteKeyTarget, setDeleteKeyTarget] = useState<ApiKeyRow | null>(null);
  const [deleteKeyError, setDeleteKeyError] = useState<string | null>(null);
  // One-time key tests — result text only; the key itself is never stored.
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testingKind, setTestingKind] = useState<"projects" | "compute" | null>(null);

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

  // Collapsible card (house <details> pattern, collapsed by default).
  // Auto-expands the moment a one-time key or secret is shown, so the
  // box is never hidden inside a collapsed card.
  const detailsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if ((newKey || newSecret) && detailsRef.current) {
      detailsRef.current.open = true;
    }
  }, [newKey, newSecret]);

  /** Dismiss a shown key: the user has saved it, so it is safe to
   *  refresh the list now (the new row appears). This is the one place
   *  a manual refresh belongs: dismissing is user-paced, seconds after
   *  the mutation, so no rapid double re-render churns the list. */
  function dismissKey() {
    setNewKey(null);
    setTestResult(null);
    router.refresh();
  }

  /** Dismiss a shown signing secret: same rule as dismissKey. */
  function dismissSecret() {
    setNewSecret(null);
    router.refresh();
  }

  function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }

  async function createKey() {
    if (creatingKey || !keyName.trim()) return;
    setKeyError(null);
    setNewKey(null);
    setTestResult(null);
    setCreatingKey(true);
    try {
      const res = await createApiKeyAction(keyName.trim(), keyScopes);
      if (res.ok) {
        // No router.refresh() here — the one-time key stays on screen
        // until the user dismisses it (dismissKey refreshes the list).
        setNewKey({ key: res.key, name: res.name, id: res.id });
        setKeyName("");
        toast.success("API key created", "Copy it now — it won't be shown again.");
      } else {
        setKeyError(res.error);
      }
    } catch {
      setKeyError("Could not reach the server — check your connection and try again.");
    } finally {
      setCreatingKey(false);
    }
  }

  async function revokeKey() {
    if (!revokeTarget || revokingKey) return;
    const targetId = revokeTarget.id;
    setRevokeError(null);
    setRevokingKey(true);
    try {
      const res = await revokeApiKeyAction(targetId);
      if (res.ok) {
        // Mark the row revoked at once — don't wait for the refresh.
        setKeys((prev) =>
          prev.map((k) => (k.id === targetId ? { ...k, revoked_at: new Date().toISOString() } : k)),
        );
        toast.success("API key revoked", revokeTarget.name);
        setRevokeTarget(null);
        // No refreshList(): the action revalidated /settings, so the
        // list re-renders once on its own.
      } else {
        setRevokeError(res.error);
      }
    } catch {
      setRevokeError("Could not reach the server — check your connection and try again.");
    } finally {
      setRevokingKey(false);
    }
  }

  /** Delete a REVOKED key: the row goes, and with it the only stored hash —
   *  the key can never authenticate again. Active keys offer Revoke only. */
  async function deleteKey() {
    if (!deleteKeyTarget || deletingKey) return;
    const targetId = deleteKeyTarget.id;
    setDeleteKeyError(null);
    setDeletingKey(true);
    try {
      const res = await deleteApiKeyAction(targetId);
      if (res.ok) {
        // Drop the row at once — don't wait for the refresh.
        setKeys((prev) => prev.filter((k) => k.id !== targetId));
        toast.success("API key deleted", deleteKeyTarget.name);
        setDeleteKeyTarget(null);
        // No refreshList(): the action revalidated /settings.
      } else {
        setDeleteKeyError(res.error);
      }
    } catch {
      setDeleteKeyError("Could not reach the server — check your connection and try again.");
    } finally {
      setDeletingKey(false);
    }
  }

  /** Test the one-time key on screen against the live /api/v1 routes — no
   *  tester app, no typing the key in, nothing stored. The key travels only
   *  in the Authorization header to this same origin. */
  async function testKey(kind: "projects" | "compute") {
    if (!newKey || testingKind) return;
    setTestingKind(kind);
    setTestResult(null);
    try {
      const headers = {
        Authorization: `Bearer ${newKey.key}`,
        ...(kind === "compute" ? { "Content-Type": "application/json" } : {}),
      };
      const res =
        kind === "projects"
          ? await fetch("/api/v1/projects", { headers })
          : await fetch("/api/v1/compute/struct.beam_simply_supported", {
              method: "POST",
              headers,
              body: JSON.stringify({
                inputs: {
                  span: { value: 8, unit: "m" },
                  udl: { value: 10, unit: "kN/m" },
                  point_loads: [{ magnitude: { value: 40, unit: "kN" }, position: { value: 4, unit: "m" } }],
                  distributed_loads: [],
                  applied_moments: [],
                },
              }),
            });
      const data = (await res.json().catch(() => null)) as {
        projects?: unknown[];
        results?: { key: string; value: number; unit?: string }[];
        // The v1 error shape is { error: { code, message, details? } } —
        // an OBJECT at runtime, whatever the old cast claimed. Never
        // interpolate it directly: apiErrorText extracts the message.
        error?: unknown;
        message?: string;
      } | null;
      // The API stamps last_used_at the moment a valid key
      // authenticates — before any scope check — so any answer but 401
      // means this key was just used, even a 403 (scope denied) or a
      // 503 (engine asleep). Paint that on the row at once: nothing
      // refreshes the list while the one-time key is on screen, so
      // without this the row kept reading "Never" until the dismiss
      // refresh, however many tests ran (polish P7). If the row hasn't
      // arrived from the revalidation re-render yet, this is a no-op
      // and the dismiss refresh brings the server value anyway.
      if (res.status !== 401) {
        const usedAt = new Date().toISOString();
        setKeys((prev) =>
          prev.map((k) => (k.id === newKey.id ? { ...k, last_used_at: usedAt } : k)),
        );
      }
      if (res.status === 401) {
        setTestResult("Doesn't work — wrong or revoked key (401). This key can't be fixed; create a new one.");
      } else if (res.status === 403) {
        setTestResult(
          kind === "projects"
            ? "This key can't read projects — it doesn't have the projects:read scope (403). The key itself works; create one with that scope if you need it."
            : "This key can't run computations — it doesn't have the compute:run scope (403). The key itself works; create one with that scope if you need it.",
        );
      } else if (kind === "compute" && res.status === 503) {
        setTestResult("The compute engine is asleep — wake it first (More → Compute engine → Wake) and retry. Nothing was substituted.");
      } else if (res.status === 404) {
        // The module key is validated against the web registry before the
        // engine is called, so a 404 here means the engine hasn't
        // recognised it yet (mid-deploy/cold-start) — say that, and ask
        // for a retry, instead of quoting a status code.
        setTestResult(
          "The compute engine didn't recognise the module on this try — it may still be starting after a deploy. Wait a minute and retry.",
        );
      } else if (!res.ok) {
        setTestResult(`The API answered ${res.status} — ${apiErrorText(data)}.`);
      } else if (kind === "projects") {
        const count = Array.isArray(data?.projects) ? data.projects.length : 0;
        setTestResult(
          count === 0
            ? "Works — this key read your projects (no projects yet)."
            : `Works — this key read your projects (${count} project${count === 1 ? "" : "s"} found).`,
        );
      } else {
        const byKey = new Map((data?.results ?? []).map((r) => [r.key, r]));
        const mMax = byKey.get("M_max");
        const rA = byKey.get("R_A");
        const rB = byKey.get("R_B");
        setTestResult(
          mMax && rA && rB
            ? `Compute works — M_max ${mMax.value} ${mMax.unit ?? ""} (R_A ${rA.value} ${rA.unit ?? ""}, R_B ${rB.value} ${rB.unit ?? ""}) on the 8 m beam test.`
            : "Compute answered 200 but the result didn't include M_max — please tell us, that's a bug.",
        );
      }
    } catch {
      setTestResult("Couldn't reach the API — check your connection and try again.");
    } finally {
      setTestingKind(null);
    }
  }

  async function createEndpoint() {
    if (creatingEndpoint || !hookUrl.trim()) return;
    setHookError(null);
    setNewSecret(null);
    setCreatingEndpoint(true);
    try {
      const res = await createWebhookEndpointAction(hookUrl.trim(), hookEvents);
      if (res.ok) {
        // No router.refresh() here either — same one-time rule as keys.
        setNewSecret({ secret: res.secret, url: res.url });
        setHookUrl("");
        toast.success("Webhook endpoint added", "Copy the signing secret now.");
      } else {
        setHookError(res.error);
      }
    } catch {
      setHookError("Could not reach the server — check your connection and try again.");
    } finally {
      setCreatingEndpoint(false);
    }
  }

  async function deleteEndpoint() {
    if (!deleteTarget || deletingEndpoint) return;
    const targetId = deleteTarget.id;
    setDeleteError(null);
    setDeletingEndpoint(true);
    try {
      const res = await deleteWebhookEndpointAction(targetId);
      if (res.ok) {
        // Drop the row at once — don't wait for the refresh.
        setEndpoints((prev) => prev.filter((e) => e.id !== targetId));
        toast.success("Webhook endpoint deleted", deleteTarget.url);
        setDeleteTarget(null);
        // No refreshList(): the action revalidated /settings.
      } else {
        setDeleteError(res.error);
      }
    } catch {
      setDeleteError("Could not reach the server — check your connection and try again.");
    } finally {
      setDeletingEndpoint(false);
    }
  }

  async function toggleEndpointActive(e: WebhookEndpointRow) {
    if (togglingEndpoint) return;
    setTogglingEndpoint(e.id);
    try {
      const res = await setWebhookEndpointActiveAction(e.id, !e.active);
      if (res.ok) {
        // Flip the row at once — don't wait for the refresh. The action
        // revalidated /settings, so the list re-renders once on its own.
        setEndpoints((prev) => prev.map((row) => (row.id === e.id ? { ...row, active: !e.active } : row)));
      } else {
        toast.error("Couldn't change the endpoint", res.error);
      }
    } catch {
      toast.error("Could not reach the server", "Check your connection and try again.");
    } finally {
      setTogglingEndpoint(null);
    }
  }

  async function toggleDeliveries(endpointId: string) {
    const open = !deliveriesOpen[endpointId];
    setDeliveriesOpen((prev) => ({ ...prev, [endpointId]: open }));
    if (open && !deliveries[endpointId]) {
      setDeliveriesLoading(endpointId);
      try {
        const rows = await listWebhookDeliveriesAction(endpointId);
        setDeliveries((prev) => ({ ...prev, [endpointId]: rows }));
      } catch {
        toast.error("Could not load deliveries", "Check your connection and try again.");
      } finally {
        setDeliveriesLoading(null);
      }
    }
  }

  async function redeliver(deliveryId: string, endpointId: string) {
    if (redelivering) return;
    setRedelivering(deliveryId);
    try {
      const res = await redeliverWebhookAction(deliveryId);
      if (res.ok) {
        toast.success("Delivery re-sent", "Check the endpoint for the new attempt.");
        const rows = await listWebhookDeliveriesAction(endpointId);
        setDeliveries((prev) => ({ ...prev, [endpointId]: rows }));
      } else {
        toast.error("Re-delivery failed", res.error);
      }
    } catch {
      toast.error("Could not reach the server", "Check your connection and try again.");
    } finally {
      setRedelivering(null);
    }
  }

  return (
    <details ref={detailsRef} className="card group" aria-label="API access">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">API access</h2>
        <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
      </summary>

      <div className="border-t border-border px-4 py-3">
        <p className="text-xs leading-relaxed text-muted">
          Personal keys for the public API (<span className="mono">/api/v1</span>) and
          outbound webhooks for your projects. Keys are personal — they see only
          your projects — and limited to 60 requests a minute.{" "}
          <Link href="/docs/api-webhooks" className="font-medium text-primary underline">
            API &amp; webhooks docs
          </Link>
        </p>
      </div>

      {/* ── API keys ─────────────────────────────────────────────────── */}
      <div className="space-y-3 border-t border-border px-4 py-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-faint">API keys</h3>

        {keys.length === 0 && !newKey && (
          <p className="text-sm text-muted">No API keys yet.</p>
        )}
        <ul className="divide-y divide-border">
          {keys.map((k) => (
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
                  className="btn btn-ghost h-9 text-danger disabled:opacity-60"
                >
                  Revoke
                </button>
              )}
              {k.revoked_at && (
                <button
                  type="button"
                  onClick={() => setDeleteKeyTarget(k)}
                  className="btn btn-ghost min-h-11 text-danger disabled:opacity-60"
                >
                  Delete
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
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => testKey("projects")}
                disabled={testingKind !== null}
                className="btn btn-soft min-h-11 disabled:opacity-60"
              >
                {testingKind === "projects" ? "Testing…" : "Test this key"}
              </button>
              <button
                type="button"
                onClick={() => testKey("compute")}
                disabled={testingKind !== null}
                className="btn btn-soft min-h-11 disabled:opacity-60"
              >
                {testingKind === "compute" ? "Testing…" : "Test compute"}
              </button>
            </div>
            {testResult && (
              <p role="status" className="mt-2 text-sm leading-relaxed">
                {testResult}
              </p>
            )}
            <p className="mt-2 text-xs text-faint">
              The tests use only this key, right here — nothing is typed in or stored. &ldquo;Test
              compute&rdquo; runs the documented 8 m beam (10 kN/m, 40 kN at midspan).
            </p>
            <button
              type="button"
              onClick={dismissKey}
              className="btn btn-primary mt-3 min-h-11 w-full sm:w-auto"
            >
              Done — I&apos;ve saved it
            </button>
            <p className="mt-2 text-xs text-faint">
              The list refreshes once you dismiss this — the new key appears there.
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
            disabled={creatingKey || !keyName.trim()}
            className="btn btn-primary min-h-10 disabled:opacity-60"
          >
            {creatingKey ? (
              "Creating…"
            ) : (
              <>
                <Icon name="plus" size={15} /> Create key
              </>
            )}
          </button>
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">How to use a key</h4>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>
              Create a key above with the scopes the call needs — <span className="mono">compute:run</span>{" "}
              to run a computation, <span className="mono">analyses:read</span> to read a saved analysis,{" "}
              <span className="mono">projects:read</span> to list projects.
            </li>
            <li>
              Send it as the <span className="mono">Authorization: Bearer oc_live_…</span> header on every
              call.
            </li>
            <li>
              Try it — list your projects (needs the <span className="mono">projects:read</span> scope):
            </li>
          </ol>
          <p className="flex flex-wrap items-center gap-2">
            <code className="mono break-all rounded bg-surface px-2 py-1 text-xs">
              curl https://omni-civ.vercel.app/api/v1/projects -H &quot;Authorization: Bearer
              oc_live_…&quot;
            </code>
            <CopyButton
              text='curl https://omni-civ.vercel.app/api/v1/projects -H "Authorization: Bearer oc_live_…"'
              label="Copy"
            />
          </p>
          <p className="text-xs leading-relaxed text-muted">
            Each key is limited to 60 requests a minute. A missing, wrong or revoked key answers 401; a key
            without the scope the route needs answers 403; an exhausted minute answers 429 — wait a minute
            and try again.
          </p>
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

        {endpoints.length === 0 && !newSecret && (
          <p className="text-sm text-muted">No webhook endpoints yet.</p>
        )}
        <ul className="divide-y divide-border">
          {endpoints.map((e) => (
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
                    disabled={deliveriesLoading === e.id}
                    className="btn btn-ghost h-9 disabled:opacity-60"
                  >
                    {deliveriesOpen[e.id] ? "Hide deliveries" : "Deliveries"}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleEndpointActive(e)}
                    disabled={togglingEndpoint === e.id}
                    className="btn btn-ghost h-9 disabled:opacity-60"
                  >
                    {togglingEndpoint === e.id
                      ? e.active
                        ? "Pausing…"
                        : "Resuming…"
                      : e.active
                        ? "Pause"
                        : "Resume"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(e)}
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
                              <span
                                className={
                                  d.status === "delivered"
                                    ? "text-success"
                                    : d.status === "pending"
                                      ? "text-muted"
                                      : "text-danger"
                                }
                              >
                                {d.status}
                                {d.response_status !== null ? ` · HTTP ${d.response_status}` : ""}
                              </span>
                            </p>
                            {d.error && <p className="mt-0.5 text-muted">{d.error}</p>}
                            <p className="mt-0.5 text-faint">{formatDate(d.created_at)}</p>
                          </div>
                          {(d.status === "failed" || d.status === "pending") && (
                            <button
                              type="button"
                              onClick={() => redeliver(d.id, e.id)}
                              disabled={redelivering === d.id}
                              className="btn btn-ghost h-8 disabled:opacity-60"
                            >
                              {redelivering === d.id ? "Re-sending…" : "Re-send"}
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
            <button
              type="button"
              onClick={dismissSecret}
              className="btn btn-primary mt-3 min-h-11 w-full sm:w-auto"
            >
              Done — I&apos;ve saved it
            </button>
            <p className="mt-2 text-xs text-faint">
              The list refreshes once you dismiss this — the new endpoint appears there.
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
            disabled={creatingEndpoint || !hookUrl.trim()}
            className="btn btn-primary min-h-10 disabled:opacity-60"
          >
            {creatingEndpoint ? (
              "Adding…"
            ) : (
              <>
                <Icon name="plus" size={15} /> Add endpoint
              </>
            )}
          </button>
        </div>

        <div className="space-y-2 border-t border-border pt-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-faint">
            How to receive events
          </h4>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
            <li>
              Your server must answer 2xx within 5 seconds, or the delivery is marked failed. There is no
              automatic retry — re-send a failed delivery from its endpoint above.
            </li>
            <li>
              Every delivery carries three headers: <span className="mono">X-OmniCiv-Event</span>,{" "}
              <span className="mono">X-OmniCiv-Timestamp</span> (unix seconds) and{" "}
              <span className="mono">X-OmniCiv-Signature</span>.
            </li>
            <li>
              Verify it: recompute HMAC-SHA256 over <span className="mono">&lt;timestamp&gt;.&lt;body&gt;</span>{" "}
              with your signing secret and compare it with the signature (<span className="mono">v1=&lt;hex&gt;</span>).
              Reject timestamps older than 5 minutes as possible replays.
            </li>
          </ol>
          <p className="text-xs leading-relaxed text-muted">
            An event looks like this (<span className="mono">analysis.completed</span>):
          </p>
          <pre className="overflow-x-auto rounded bg-surface px-3 py-2 text-xs">
            <code className="mono">{`{
  "event": "analysis.completed",
  "delivered_at": "2026-12-01T15:00:00.000Z",
  "data": {
    "analysis_slug": "my-analysis",
    "project_slug": "my-project",
    "module_key": "struct.beam_simply_supported",
    "title": "Beam analysis",
    "input_hash": "…",
    "engine_version": "0.1.0",
    "url": "/projects/my-project/analyses/my-analysis"
  }
}`}</code>
          </pre>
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
        pending={revokingKey}
        error={revokeError}
      />
      <ConfirmDialog
        open={deleteKeyTarget !== null}
        onClose={() => { setDeleteKeyTarget(null); setDeleteKeyError(null); }}
        onConfirm={deleteKey}
        title="Delete this revoked key?"
        description={
          deleteKeyTarget
            ? <>The key <span className="font-medium">{deleteKeyTarget.name}</span> ({deleteKeyTarget.key_prefix}…) is already revoked, so it can&apos;t be used. Deleting removes it from the list for good — there is nothing left to restore.</>
            : undefined
        }
        confirmLabel="Delete key"
        busyLabel="Deleting…"
        pending={deletingKey}
        error={deleteKeyError}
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
        pending={deletingEndpoint}
        error={deleteError}
      />
    </details>
  );
}
