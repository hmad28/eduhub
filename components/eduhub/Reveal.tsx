"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type RevealFrom = "up" | "left" | "right" | "pop" | "rise" | "drop" | "peek" | "still";

/**
 * Muncul sekali saat bagiannya masuk layar. Semua `Reveal` di dalam satu `data-scene` mulai bersamaan,
 * lalu diatur urutannya lewat `delay`. Sebelum JavaScript jalan, isinya tetap terlihat.
 * `still` tidak bergerak sendiri, hanya memulai `eh-part`, `eh-draw`, dan `eh-burst` di dalamnya.
 * `now` dipakai di bagian paling atas supaya animasinya mulai sejak halaman digambar.
 */
export function Reveal({ children, className, delay = 0, from = "up", now = false }: { children?: ReactNode; className?: string; delay?: number; from?: RevealFrom; now?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<boolean | null>(now ? true : null);
  useEffect(() => {
    const element = ref.current;
    if (!element || now) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        } else {
          setShown((value) => value ?? false);
        }
      },
      { rootMargin: "0px 0px -24% 0px" },
    );
    observer.observe(element.closest("[data-scene]") ?? element);
    return () => observer.disconnect();
  }, [now]);
  return (
    <div ref={ref} data-from={from} data-shown={shown ?? undefined} className={cn("eh-reveal", className)} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}
