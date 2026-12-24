"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { Fox } from "@/components/eduhub/ui";
import { useT } from "@/components/i18n/LocaleProvider";
import { useReducedMotionPref } from "@/hooks/eduhub/useReducedMotionPref";

const ROUTE = "M150 392C200 424 268 424 292 388C318 346 420 372 440 312C458 252 312 262 322 196C332 126 470 176 486 96";
const CHECK = "l11 10 21-19";
// `at` adalah posisi pos di sepanjang jalur, 0 sampai 1.
const STOPS = [
  { x: 292, y: 388, at: 0.25, top: "#3CCB82", side: "#167A4B" },
  { x: 440, y: 312, at: 0.5, top: "#59B9F2", side: "#0369A1" },
  { x: 322, y: 196, at: 0.75, top: "#8E78EC", side: "#4830A9" },
  { x: 486, y: 96, at: 0.99, top: "#F8B83E", side: "#B97908" },
];
const END = { x: 486, y: 96 };

/** Rubah berjalan dari dokumen melewati pos belajar mengikuti gulir halaman. */
export function LandingTrail() {
  const t = useT();
  const reduced = useReducedMotionPref();
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const walker = useRef<HTMLDivElement>(null);
  const [reached, setReached] = useState(STOPS.length);
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 0.8", "end 0.75"] });
  const progress = useSpring(scrollYProgress, { stiffness: 60, damping: 20 });

  function place(value: number) {
    const line = path.current;
    if (!line || !walker.current) return;
    const at = reduced ? 1 : Math.max(0, Math.min(1, value));
    const point = line.getPointAtLength(line.getTotalLength() * at);
    line.style.strokeDashoffset = String(1 - at);
    walker.current.style.left = `${(point.x / 580) * 100}%`;
    walker.current.style.top = `${(point.y / 470) * 100}%`;
    setReached(STOPS.filter((stop) => at >= stop.at - 0.03).length);
  }

  useMotionValueEvent(progress, "change", place);
  useEffect(() => {
    // Samakan gambar awal dengan posisi gulir saat halaman dibuka.
    const frame = requestAnimationFrame(() => place(progress.get()));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  return (
    <div ref={box} role="img" aria-label={t("Rubah berjalan dari dokumen materi melewati empat pos belajar")} className="relative">
      <svg viewBox="0 0 580 470" aria-hidden="true" className="block h-auto w-full overflow-visible" fill="none" stroke="#24243A" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d={ROUTE} stroke="#E3E4EF" strokeWidth="28" />
        <path ref={path} d={ROUTE} pathLength={1} strokeDasharray="1 1" stroke="#FFD98A" strokeWidth="28" />
        <g className="eh-part">
          <g transform="translate(0 100) rotate(-7 110 190)">
            <rect x="24" y="82" width="160" height="210" rx="16" fill="#FFE8EC" />
            <rect x="40" y="66" width="160" height="210" rx="16" fill="#fff" />
            <rect x="60" y="88" width="66" height="30" rx="8" fill="#FF7D92" />
            <path className="eh-draw" style={{ animationDelay: "0.35s" }} pathLength={1} d="M64 142h112" stroke="#6FD39A" strokeWidth="9" />
            <path className="eh-draw" style={{ animationDelay: "0.55s" }} pathLength={1} d="M64 166h112" stroke="#59B9F2" strokeWidth="9" />
            <path className="eh-draw" style={{ animationDelay: "0.75s" }} pathLength={1} d="M64 190h84" stroke="#8E78EC" strokeWidth="9" />
            <path d="M64 226h50M64 250h70" stroke="#B9BBD2" strokeWidth="9" />
          </g>
        </g>
        {STOPS.map((stop, index) => (
          <g
            key={stop.x}
            className="[transform-box:fill-box] [transform-origin:50%_70%] transition-transform duration-500 ease-[cubic-bezier(.3,1.8,.5,1)]"
            style={{ transform: index < reached ? "scale(1)" : "scale(0)" }}
          >
            <ellipse cx={stop.x} cy={stop.y + 14} rx="44" ry="30" fill={stop.side} />
            <ellipse cx={stop.x} cy={stop.y} rx="44" ry="30" fill={stop.top} />
            {index < STOPS.length - 1 ? <path d={`M${stop.x - 17} ${stop.y}${CHECK}`} stroke="#fff" strokeWidth="8" /> : null}
          </g>
        ))}
      </svg>
      <div ref={walker} className="absolute w-[17%] -translate-x-1/2 -translate-y-[92%]" style={{ left: `${(END.x / 580) * 100}%`, top: `${(END.y / 470) * 100}%` }}>
        <Fox mood="walk" />
      </div>
    </div>
  );
}
