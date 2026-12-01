"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  CRYPTO_EVM_ADDRESS,
  CRYPTO_EVM_CHAINS,
  CRYPTO_SOLANA_ADDRESS,
} from "@/lib/donations";

/**
 * Donate with crypto — addresses only. There is no wallet connection, no
 * signing and no private key or seed phrase anywhere on this page: the
 * donor sends from their own wallet to the address shown, then emails the
 * transaction hash so the gift can be listed on the donor wall. The
 * addresses are shown in full — never truncated — so a donor can check
 * every character before sending.
 */
function CopyAddressButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard unavailable (insecure context / permissions) — ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="btn btn-soft h-11 w-full shrink-0 gap-1.5 sm:w-auto"
      aria-label={copied ? "Copied to clipboard" : label}
    >
      <Icon name={copied ? "check" : "copy"} size={16} />
      {copied ? "Copied" : label}
    </button>
  );
}

function AddressRow({
  heading,
  note,
  address,
  copyLabel,
}: {
  heading: string;
  note: string;
  address: string;
  copyLabel: string;
}) {
  return (
    <div className="mt-4 border-t border-border pt-4">
      <h3 className="font-medium">{heading}</h3>
      <p className="mt-1 text-sm text-muted">{note}</p>
      <p className="mt-3 break-all rounded-md border border-border bg-surface px-3 py-2.5 font-mono text-sm">
        {address}
      </p>
      <div className="mt-3">
        <CopyAddressButton text={address} label={copyLabel} />
      </div>
    </div>
  );
}

export function CryptoDonations() {
  return (
    <section className="card mt-6 p-5" aria-label="Donate with crypto">
      <h2 className="font-semibold">Donate with crypto</h2>
      <p className="mt-2 text-sm text-muted">
        Prefer crypto? Send any token on any of these chains. There is no wallet to connect here — send from
        your own wallet to the address below.
      </p>

      <AddressRow
        heading="EVM chains — one address"
        note={`One address for all of these chains: ${CRYPTO_EVM_CHAINS.join(", ")}. Any token on those chains is accepted — USDT, USDC, ETH, BNB, and the rest.`}
        address={CRYPTO_EVM_ADDRESS}
        copyLabel="Copy EVM address"
      />

      <AddressRow
        heading="Solana"
        note="SOL and any SPL token."
        address={CRYPTO_SOLANA_ADDRESS}
        copyLabel="Copy Solana address"
      />

      <p className="mt-4 text-sm text-muted">
        After sending, email the transaction hash and the amount to{" "}
        <a
          href="mailto:kamarudeen@codeflowx.dev?subject=OmniCiv%20crypto%20donation"
          className="underline"
        >
          kamarudeen@codeflowx.dev
        </a>{" "}
        so the gift can be listed on the donor wall. Gifts appear on the wall only once they are received
        and recorded, same as card donations.
      </p>
      <p className="mt-3 text-xs text-faint">
        Check the address matches exactly before you send — crypto transfers cannot be undone. OmniCiv never
        asks you to connect a wallet, sign a transaction here, or share a private key or seed phrase.
      </p>
    </section>
  );
}
