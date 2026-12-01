"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  markDonationRefundedAction,
  recordDonationAction,
} from "@/app/(app)/settings/actions";
import {
  DONATION_PROVIDERS,
  formatDonationAmount,
  type DonationProvider,
  type DonationRow,
} from "@/lib/donations";

/**
 * Donations section of Settings (admin only). Records gifts the owner has
 * actually received — bank transfer, payment link, cash — so the public
 * /donate page shows a real total and a real donor wall. Nothing here takes
 * a payment: there is no checkout on OmniCiv yet, and this card never
 * pretends otherwise. A refunded gift leaves the public wall and the monthly
 * total; the row is kept, marked refunded.
 */
export function DonationsCard({ initial }: { initial: DonationRow[] }) {
  const toast = useToast();
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [donorName, setDonorName] = useState("");
  const [message, setMessage] = useState("");
  const [provider, setProvider] = useState<DonationProvider>("bank");
  const [providerRef, setProviderRef] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [refundTarget, setRefundTarget] = useState<DonationRow | null>(null);
  const [refundPending, setRefundPending] = useState(false);

  function save() {
    setError(null);
    const dollars = Number(amount);
    if (!Number.isFinite(dollars) || dollars <= 0) {
      setError("Enter an amount more than 0.");
      return;
    }
    start(async () => {
      const res = await recordDonationAction({
        amountDollars: dollars,
        currency,
        donorName,
        message,
        provider,
        providerRef,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success("Donation recorded", "It now shows on /donate.");
      setAmount("");
      setDonorName("");
      setMessage("");
      setProviderRef("");
      router.refresh();
    });
  }

  async function confirmRefund() {
    if (!refundTarget) return;
    setRefundPending(true);
    const res = await markDonationRefundedAction(refundTarget.id);
    setRefundPending(false);
    setRefundTarget(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Donation marked refunded", "It left the public wall.");
    router.refresh();
  }

  return (
    <details className="card group">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-sm font-semibold">Donations</h2>
        <Icon name="chevron-down" size={16} className="text-faint transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-4 py-3">
        <p className="text-sm text-muted">
          Record a gift you have received, so /donate shows a real total and wall. The public page reads
          confirmed donations only.
        </p>
      </div>

      <div className="space-y-3 border-t border-border px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-muted">Amount</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="21"
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted">Currency (3-letter code)</span>
            <input
              type="text"
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase().slice(0, 3))}
              placeholder="USD"
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 uppercase"
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="text-muted">Donor name (blank = Anonymous)</span>
          <input
            type="text"
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            maxLength={80}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          <span className="text-muted">Message (shown on the wall, optional)</span>
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={280}
            className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="text-muted">How it arrived</span>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as DonationProvider)}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2"
            >
              {DONATION_PROVIDERS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-muted">Receipt reference (optional)</span>
            <input
              type="text"
              value={providerRef}
              onChange={(e) => setProviderRef(e.target.value)}
              maxLength={120}
              className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <button type="button" onClick={save} disabled={pending} className="btn btn-primary h-10 px-4 disabled:opacity-60">
          {pending ? "Recording…" : "Record donation"}
        </button>
      </div>

      {initial.length > 0 ? (
        <ul className="divide-y divide-border border-t border-border">
          {initial.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span>
                <span className="font-medium">{d.donor_name ?? "Anonymous"}</span>{" "}
                <span className="text-muted">
                  gave {formatDonationAmount(d.amount_minor, d.currency)}
                  {d.provider ? ` via ${d.provider}` : ""}
                  {d.status === "refunded" ? " — refunded" : ""}
                </span>
              </span>
              {d.status === "confirmed" ? (
                <button
                  type="button"
                  onClick={() => setRefundTarget(d)}
                  className="text-xs text-muted underline hover:text-text"
                >
                  Mark refunded
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-border px-4 py-3 text-sm text-muted">No donations recorded yet.</p>
      )}

      <ConfirmDialog
        open={refundTarget !== null}
        title="Mark this donation refunded?"
        description={
          refundTarget
            ? `${refundTarget.donor_name ?? "Anonymous"} gave ${formatDonationAmount(refundTarget.amount_minor, refundTarget.currency)}. It will leave the public wall and the monthly total. The record is kept, marked refunded.`
            : ""
        }
        confirmLabel="Mark refunded"
        pending={refundPending}
        onClose={() => setRefundTarget(null)}
        onConfirm={confirmRefund}
      />
    </details>
  );
}
