"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { MethodCard } from "@/components/methods/MethodCard";
import type { Method } from "@/lib/data/methods";
import {
  getFavouriteMethods,
  getRecentMethods,
  recordRecentMethod,
  toggleFavouriteMethod,
} from "@/lib/methods/method-lists";

/**
 * The full "Recently used" list for /methods/recent — every method the
 * browser has recorded (last 6, most recent first, from
 * lib/methods/method-lists), each as the SAME MethodCard the catalog uses,
 * with the same actions (Run / Try it, star toggle). The catalog's top
 * section shows at most one of these; this page is where the rest live.
 *
 * Recents live in localStorage, so they resolve after mount: nothing
 * renders below the back link until `loaded`, so the server render never
 * flashes a wrong empty state. `RecentMethodsListView` is the pure
 * presentational half (props in, cards out) so the smoke test can render
 * the full list without a browser.
 */
export function RecentMethodsList({ methods }: { methods: Method[] }) {
  const [favourites, setFavourites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setFavourites(getFavouriteMethods());
    setRecent(getRecentMethods());
    setLoaded(true);
  }, []);

  const recentMethods = useMemo(
    () => recent.map((id) => methods.find((m) => m.id === id)).filter((m): m is Method => Boolean(m)),
    [recent, methods],
  );

  function onToggleFavourite(id: string) {
    toggleFavouriteMethod(id);
    setFavourites(getFavouriteMethods());
  }

  function onOpenMethod(id: string) {
    recordRecentMethod(id);
    setRecent(getRecentMethods());
  }

  return (
    <RecentMethodsListView
      methods={recentMethods}
      favourites={favourites}
      loaded={loaded}
      onToggleFavourite={onToggleFavourite}
      onOpenMethod={onOpenMethod}
    />
  );
}

export function RecentMethodsListView({
  methods,
  favourites,
  loaded,
  onToggleFavourite,
  onOpenMethod,
}: {
  methods: Method[];
  favourites: string[];
  loaded: boolean;
  onToggleFavourite: (id: string) => void;
  onOpenMethod: (id: string) => void;
}) {
  return (
    <div>
      <Link prefetch={false} href="/methods" className="inline-flex h-11 items-center gap-2 text-sm font-medium text-primary hover:underline">
        <Icon name="arrow-left" size={15} /> All methods
      </Link>
      {!loaded ? null : methods.length === 0 ? (
        <div className="card mt-3 py-16 text-center text-sm text-muted">
          <p>No recently used methods yet.</p>
          <p className="mt-1">Run a method from the catalog and it will show up here.</p>
          <Link prefetch={false} href="/methods" className="btn btn-primary mt-4 h-11">
            Browse methods
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">
            {methods.length} {methods.length === 1 ? "method" : "methods"} — most recent first.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {methods.map((m) => (
              <MethodCard
                key={m.id}
                method={m}
                favourite={favourites.includes(m.id)}
                onToggleFavourite={onToggleFavourite}
                onOpenMethod={onOpenMethod}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
