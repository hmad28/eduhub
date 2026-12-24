"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotionPref } from "@/hooks/eduhub/useReducedMotionPref";

const LIMIT = 420;

/** Bergeser dan berputar mengikuti gulir, dihitung dari jarak benda ke tengah layar. */
export function Parallax({ children, className, speed, turn = 0 }: { children: ReactNode; className?: string; speed: number; turn?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  useEffect(() => {
    const mover = ref.current;
    const frameBox = mover?.parentElement;
    if (!mover || !frameBox || reduced) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const box = frameBox.getBoundingClientRect();
      if (box.bottom < -LIMIT || box.top > innerHeight + LIMIT) return;
      const raw = (box.top + box.height / 2 - innerHeight / 2) * speed;
      const shift = Math.max(-LIMIT, Math.min(LIMIT, raw)) * (innerWidth < 760 ? 0.35 : 1);
      mover.style.transform = `translateY(${shift.toFixed(1)}px) rotate(${(shift * turn).toFixed(2)}deg)`;
    };
    const queue = () => {
      frame ||= requestAnimationFrame(place);
    };
    queue();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      mover.style.transform = "";
    };
  }, [reduced, speed, turn]);
  return (
    <div className={className}>
      <div ref={ref}>{children}</div>
    </div>
  );
}
