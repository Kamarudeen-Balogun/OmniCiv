"use client";

import { useEffect, useState } from "react";

/**
 * Live online/offline state from the browser (`navigator.onLine` + the
 * `online` / `offline` events). Server-rendered as online so the first
 * paint never flashes an offline banner it hasn't earned.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
