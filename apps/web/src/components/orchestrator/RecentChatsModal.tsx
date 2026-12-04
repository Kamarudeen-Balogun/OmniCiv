"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { isOutsideTap } from "@/components/learn/modal-dismiss";
import { relativeTime } from "@/lib/db/relative-time";

/** One row of the recent-chats list — the thread's own data only. */
export type RecentChatRow = {
  id: string;
  title: string;
  updatedAt: number;
  messageCount: number;
  isCurrent: boolean;
};

/**
 * Recent chats as a modal — not an in-page expanding list.
 *
 * The list used to expand in the page flow above the conversation,
 * pushing the thread down every time it opened, and the Recent / New
 * chat buttons sat at the top of the page, so the user had to scroll
 * all the way up mid-conversation to reach them (user, 2026-12-04).
 * Now both buttons live in the sticky bar under the app header and the
 * list opens here, over the conversation, and closes without moving it.
 *
 * Follows the LearnRewardsModal / ConfirmDialog pattern: portaled to
 * <body>, Escape or a backdrop tap closes it, background scroll is
 * locked while open, the close button takes focus, and focus returns to
 * the trigger on close (the parent owns the trigger ref). On a phone
 * it is a bottom sheet (max 88dvh, scrolling inside, safe-area padding
 * so the last row stays reachable); on desktop a centered card. The
 * sheet is bottom-flush (round-6 lesson from the Learn modal: a float
 * off the bottom creates a dead zone the Android gesture bar swallows).
 * The TabBar is hidden while open (body `data-chat-recent-open` +
 * globals.css), same as the Learn modal.
 *
 * Tapping a thread opens it and closes the modal. Deleting is the
 * existing flow — the modal only asks, the parent shows the shared
 * ConfirmDialog (the modal closes first, so the confirm never stacks
 * under it). Opening the modal never deletes or alters a thread.
 */
export function RecentChatsModal({
  open,
  onClose,
  threads,
  onSelect,
  onDeleteRequest,
}: {
  open: boolean;
  onClose: () => void;
  threads: RecentChatRow[];
  onSelect: (id: string) => void;
  onDeleteRequest: (id: string, title: string) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (isOutsideTap(sheetRef.current, e.target)) onClose();
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown, true);
    document.body.dataset.chatRecentOpen = "true";
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown, true);
      delete document.body.dataset.chatRecentOpen;
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 px-3 pb-0 pt-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recent-chats-dialog-title"
      id="recent-chats-dialog"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={sheetRef}
        className="card flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl sm:max-w-2xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2
            id="recent-chats-dialog-title"
            className="flex items-center gap-2 text-base font-semibold"
          >
            <Icon name="clock" size={18} className="text-accent" /> Recent chats
            {threads.length > 0 ? (
              <span className="text-sm font-normal text-muted">({threads.length})</span>
            ) : null}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close recent chats"
            className="btn btn-ghost grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-5">
          {threads.length === 0 ? (
            <p className="py-3 text-sm text-muted">No previous chats on this device yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {threads.map((t) => (
                <li key={t.id} className="flex items-center gap-2 py-2">
                  <button
                    type="button"
                    onClick={() => onSelect(t.id)}
                    className="min-w-0 flex-1 rounded-lg px-1 py-1 text-left"
                  >
                    <span className="block break-words text-sm font-medium leading-snug line-clamp-2">
                      {t.title}
                      {t.isCurrent ? (
                        <span className="ml-2 inline-block rounded-full bg-primary-soft px-2 py-0.5 align-middle text-xs font-medium text-primary">
                          Current
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-faint">
                      {relativeTime(t.updatedAt)} · {t.messageCount}{" "}
                      {t.messageCount === 1 ? "message" : "messages"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest(t.id, t.title)}
                    aria-label={`Delete chat “${t.title}”`}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-text"
                  >
                    <Icon name="x" size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
