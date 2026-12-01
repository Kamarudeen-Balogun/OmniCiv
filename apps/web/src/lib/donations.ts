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

/** Launch flag for donations. While false, /donate says "coming soon"
 *  and shows no way to give — no Donate button, no donate-by-email link,
 *  no crypto addresses. Flip to true when the payment link is ready and
 *  the Give buttons + crypto section appear as built; no rebuild needed.
 *  One constant on purpose: no env var, no admin UI for it. */
export const DONATIONS_OPEN = false;

export const DONATION_PROVIDERS = ["paystack", "stripe", "bank", "cash", "crypto", "other"] as const;
export type DonationProvider = (typeof DONATION_PROVIDERS)[number];

/** Crypto donation addresses — the owner's own wallets. One EVM address
 *  covers every EVM chain (the same address holds on all of them), so any
 *  token on any of those chains is accepted. No address for any other
 *  chain is on record — none is listed, and none is invented. */
export const CRYPTO_EVM_ADDRESS = "0xA5859e4e7eA0313E08dFE5CD8d1d964E948D362f";
export const CRYPTO_EVM_CHAINS = [
  "Ethereum",
  "BNB Smart Chain",
  "Base",
  "Arbitrum",
  "Polygon",
  "Robinhood Chain",
] as const;
export const CRYPTO_SOLANA_ADDRESS = "8dtFtN16zrhuEHR5PGWVvsXJFCnsgK593xWJLVdY7kkg";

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
