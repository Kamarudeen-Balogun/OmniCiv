"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import type { UserView } from "@/lib/auth";
import { AUTH_DISABLED } from "@/lib/flags";
import { useTour } from "@/lib/stores/tour";

/**
 * Header account control: avatar button that opens a dropdown with the user's
 * identity, quick links, and a real sign-out (POST /auth/signout). When there
 * is no session (demo mode), it invites the user to sign in.
 */
export function UserMenu({ user }: { user: UserView | null }) {
  const [open, setOpen] = useState(false);
  // Set on submit — the POST navigates away, but the button must not
  // double-submit or sit silent in the gap before navigation starts.
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const startTour = useTour((s) => s.start);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!user) {
    return (
      <Link prefetch={false} href="/login" className="btn btn-primary h-9">
        Sign in
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Account"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-9 w-9 place-items-center rounded-full bg-primary text-[0.72rem] font-bold text-primary-fg transition-transform active:scale-95"
      >
        {user.initials}
      </button>

      {open ? (
        <div className="pop-in menu absolute right-0 top-11 z-50 w-60">
          <div className="flex items-center gap-3 border-b border-border px-3 pb-3 pt-1.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-[0.72rem] font-bold text-primary-fg">
              {user.initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>

          <div className="py-1">
            <Link prefetch={false} href="/settings" className="menu-item" onClick={() => setOpen(false)}>
              <Icon name="settings" size={16} className="text-muted" />
              Settings
            </Link>
            <Link prefetch={false} href={"/docs" as Route} className="menu-item" onClick={() => setOpen(false)}>
              <Icon name="file-text" size={16} className="text-muted" />
              Documentation
            </Link>
            <button
              type="button"
              className="menu-item w-full"
              onClick={() => {
                setOpen(false);
                startTour();
              }}
            >
              <Icon name="sparkle" size={16} className="text-muted" />
              Take a tour
            </button>
          </div>

          <form
            action="/auth/signout"
            method="post"
            className="border-t border-border pt-1"
            onSubmit={() => setSigningOut(true)}
          >
            {AUTH_DISABLED ? (
              <p className="flex items-center gap-2 px-3 py-2 text-xs text-muted">
                <Icon name="shield" size={15} className="shrink-0 text-info" />
                Demo mode — auth disabled
              </p>
            ) : (
              <button type="submit" disabled={signingOut} className="menu-item text-danger disabled:cursor-not-allowed disabled:opacity-50">
                {signingOut ? (
                  <>
                    <Icon name="activity" size={16} className="animate-spin" /> Signing out…
                  </>
                ) : (
                  <>
                    <Icon name="logout" size={16} />
                    Sign out
                  </>
                )}
              </button>
            )}
          </form>
        </div>
      ) : null}
    </div>
  );
}
