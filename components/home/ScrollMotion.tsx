"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "@/hooks/eduhub/useReducedMotionPref";

/** Muncul sekali saat masuk layar. Sebelum JavaScript jalan, isinya tetap terlihat. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<boolean | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        } else {
          setShown((value) => value ?? false);
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} data-shown={shown ?? undefined} className={cn("eh-reveal", className)} style={{ transitionDelay: shown ? `${delay}s` : undefined }}>
      {children}
    </div>
  );
}

/** Bergeser mengikuti gulir: `from` saat baru terlihat, `to` saat hampir lewat. */
export function Parallax({
  children,
  className,
  y = [60, -60],
  x = [0, 0],
  rotate = [0, 0],
}: {
  children: ReactNode;
  className?: string;
  y?: [number, number];
  x?: [number, number];
  rotate?: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });
  const moveX = useTransform(progress, [0, 1], x);
  const moveY = useTransform(progress, [0, 1], y);
  const turn = useTransform(progress, [0, 1], rotate);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduced ? undefined : { x: moveX, y: moveY, rotate: turn }}>{children}</motion.div>
    </div>
  );
}
