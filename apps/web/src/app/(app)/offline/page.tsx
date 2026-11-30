import type { Metadata } from "next";
import { OfflineQueuePage } from "@/components/offline/OfflineQueuePage";

export const metadata: Metadata = {
  title: "Offline & field queue · OmniCiv",
  description:
    "Runs queued in the field to compute when back online, and saved results cached read-only on this device.",
};

/**
 * Offline & field queue — the page is a client component (it reads IndexedDB
 * on this device), so this wrapper only carries the metadata.
 */
export default function OfflinePage() {
  return <OfflineQueuePage />;
}
