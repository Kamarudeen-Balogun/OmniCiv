/**
 * Donation constants + pure helpers. Client-safe (no server imports) — the
 * Settings card and the public page both use these, and the DB layer
 * re-exports them so there is exactly one definition of each.
 */

/** Monthly hosting goal in US cents: three Render services on the $7 Starter
 *  instance, always-on instead of sleeping after 15 minutes idle (Render's
 *  published prices, checked late November 2026). One $21 gift covers one
 *  month of always-on hosting for the whole platform. */
export const MONTHLY_GOAL_USD_CENTS = 2100;

export const DONATION_PROVIDERS = ["paystack", "stripe", "bank", "cash", "other"] as const;
export type DonationProvider = (typeof DONATION_PROVIDERS)[number];

export type DonationRow = {
  id: string;
  amount_minor: number;
  currency: string;
  donor_name: string | null;
  message: string | null;
  provider: string | null;
  provider_ref: string | null;
  status: string;
  created_at: string;
};

/** Format an amount the way the donor gave it — no currency conversion,
 *  ever. USD 2100 cents → "$21"; other currencies use their own code. */
export function formatDonationAmount(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${currency} ${(amountMinor / 100).toFixed(2)}`;
  }
}
