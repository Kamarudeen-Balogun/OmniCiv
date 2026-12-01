import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getDbContext } from "@/lib/db/context";
import {
  DONATION_PROVIDERS,
  type DonationProvider,
  type DonationRow,
} from "@/lib/donations";

export { DONATION_PROVIDERS, MONTHLY_GOAL_USD_CENTS, formatDonationAmount } from "@/lib/donations";
export type { DonationProvider, DonationRow } from "@/lib/donations";

/** Optional payment link (Paystack, Stripe, Ko-fi, …) set in Render as
 *  NEXT_PUBLIC_DONATE_URL. When it is unset the donate page says so plainly
 *  and points donors at the owner's email instead of showing a dead button. */
export const DONATE_URL = process.env.NEXT_PUBLIC_DONATE_URL ?? null;

export type DonationSummary = {
  /** Confirmed donations, newest first (wall). */
  donations: DonationRow[];
  /** Confirmed USD donations given in the current calendar month, in cents. */
  monthTotalCents: number;
  /** e.g. "December 2026" — the month the total belongs to. */
  monthLabel: string;
  /** True when the table is missing (migration not applied yet). */
  ready: boolean;
};

const EMPTY: DonationSummary = {
  donations: [],
  monthTotalCents: 0,
  monthLabel: monthLabel(new Date()),
  ready: false,
};

function monthLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function monthStartIso(d: Date): string {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

/** Public summary for /donate: confirmed donations + this month's USD total.
 *  Reads through the anon client (RLS: confirmed only). Graceful before the
 *  migration lands — an empty wall and $0, never a crash. */
export async function fetchDonationSummary(): Promise<DonationSummary> {
  const now = new Date();
  const summary: DonationSummary = {
    donations: [],
    monthTotalCents: 0,
    monthLabel: monthLabel(now),
    ready: true,
  };
  const db = getSupabaseServerClient();
  if (!db) return { ...EMPTY, ready: false };
  const { data, error } = await db
    .from("donations")
    .select("id, amount_minor, currency, donor_name, message, provider, provider_ref, status, created_at")
    .eq("status", "confirmed")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    // 42P01 = table missing (migration not applied yet): honest empty state.
    if ((error as { code?: string }).code === "42P01") return { ...EMPTY, monthLabel: summary.monthLabel };
    return { ...EMPTY, monthLabel: summary.monthLabel, ready: true };
  }
  const rows = (data ?? []) as DonationRow[];
  const start = monthStartIso(now);
  summary.donations = rows;
  summary.monthTotalCents = rows
    .filter((r) => r.currency === "USD" && r.created_at >= start)
    .reduce((s, r) => s + r.amount_minor, 0);
  return summary;
}

/** Admin check, mirroring the seed route: the caller's global role. */
async function isCallerAdmin(): Promise<boolean> {
  const { db, userId } = await getDbContext();
  const { data, error } = await db.from("profiles").select("role_global").eq("id", userId).maybeSingle();
  return !error && data?.role_global === "admin";
}

export type RecordDonationInput = {
  /** Dollars (accepts decimals, e.g. 21.5); stored as integer cents. */
  amountDollars: number;
  currency: string;
  donorName?: string;
  message?: string;
  provider: DonationProvider;
  providerRef?: string;
};

export type RecordDonationResult = { ok: true; row: DonationRow } | { ok: false; error: string };

function cleanText(s: string | undefined, max: number): string | null {
  const t = (s ?? "").trim();
  if (!t) return null;
  return t.slice(0, max);
}

/** Record a donation the owner has actually received. Admin only; writes
 *  through the service-role client (no public INSERT policy by design). */
export async function recordDonation(input: RecordDonationInput): Promise<RecordDonationResult> {
  if (!(await isCallerAdmin())) return { ok: false, error: "Only an admin can record donations." };
  const amount = input.amountDollars;
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    return { ok: false, error: "Amount must be more than $0 and at most $100,000." };
  }
  const currency = (input.currency ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: "Currency must be a 3-letter code (e.g. USD)." };
  if (!DONATION_PROVIDERS.includes(input.provider)) return { ok: false, error: "Pick how the donation arrived." };
  const donorName = cleanText(input.donorName, 80);
  const message = cleanText(input.message, 280);
  const providerRef = cleanText(input.providerRef, 120);
  const db = getAdminClient();
  const { data, error } = await db
    .from("donations")
    .insert({
      amount_minor: Math.round(amount * 100),
      currency,
      donor_name: donorName,
      message,
      provider: input.provider,
      provider_ref: providerRef,
      status: "confirmed",
    })
    .select("id, amount_minor, currency, donor_name, message, provider, provider_ref, status, created_at")
    .single();
  if (error) {
    if ((error as { code?: string }).code === "23505") {
      return { ok: false, error: "That receipt reference is already recorded." };
    }
    if ((error as { code?: string }).code === "42P01") {
      return { ok: false, error: "Donations need the pending database update first." };
    }
    return { ok: false, error: "Could not record the donation." };
  }
  return { ok: true, row: data as DonationRow };
}

/** All donations for the admin Settings card (confirmed + refunded). */
export async function listDonationsAdmin(): Promise<{ rows: DonationRow[]; ready: boolean }> {
  if (!(await isCallerAdmin())) return { rows: [], ready: false };
  const db = getAdminClient();
  const { data, error } = await db
    .from("donations")
    .select("id, amount_minor, currency, donor_name, message, provider, provider_ref, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return { rows: [], ready: false };
  return { rows: (data ?? []) as DonationRow[], ready: true };
}

/** Mark a donation refunded (it leaves the public wall and the monthly
 *  total). Admin only. Kept as a row, never deleted — the record stands. */
export async function markDonationRefunded(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await isCallerAdmin())) return { ok: false, error: "Only an admin can change donations." };
  const db = getAdminClient();
  const { error } = await db.from("donations").update({ status: "refunded" }).eq("id", id);
  if (error) return { ok: false, error: "Could not mark the donation refunded." };
  return { ok: true };
}
