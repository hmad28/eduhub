"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Mengabari server halaman mana yang dibuka. Tanpa cookie dan tanpa ID pengguna. */
export function TrafficBeacon() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname) return;
    const first = last.current === null;
    last.current = pathname;
    fetch("/api/traffic", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname.slice(0, 300), referrer: first ? document.referrer.slice(0, 500) : null }),
    }).catch(() => {});
  }, [pathname]);
  return null;
}
