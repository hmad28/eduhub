"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new MutationObserver(onChange);
  query.addEventListener("change", onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-reduced-motion"] });
  return () => {
    query.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

const read = () =>
  document.documentElement.dataset.reducedMotion === "true" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Gabungan setelan perangkat dan tombol "Kurangi animasi" di pengaturan. */
export function useReducedMotionPref(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
