import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

const COLORS = ["#F8B83E", "#FF7D92", "#6FD39A", "#59B9F2", "#8E78EC"];

const BITS = Array.from({ length: 16 }, (_, index) => ({
  x: Math.round(Math.cos((index / 16) * Math.PI * 2) * (90 + (index % 3) * 34)),
  y: Math.round(Math.sin((index / 16) * Math.PI * 2) * (70 + (index % 4) * 22) - 50),
  color: COLORS[index % COLORS.length],
}));

/** Taburan kertas warna sekali jalan, dipasang saat jawabannya tepat. */
export function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 z-10 top-[40%]">
      {BITS.map((bit, index) => (
        <span
          key={index}
          className={cn("eh-bit absolute h-3 w-3", index % 2 ? "rounded-full" : "rounded-[3px]")}
          style={{ background: bit.color, "--x": `${bit.x}px`, "--y": `${bit.y}px` } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

const SPREAD = [
  [-313, -107],
  [-298, -154],
  [-251, -148],
  [-242, -238],
  [-219, -140],
  [-163, -144],
  [-169, -135],
  [-112, -182],
  [-108, -186],
  [-94, -220],
  [-54, -135],
  [-44, -250],
  [-5, -161],
  [16, -192],
  [46, -134],
  [52, -118],
  [94, -233],
  [84, -136],
  [141, -102],
  [138, -151],
  [173, -163],
  [184, -247],
  [206, -208],
  [229, -169],
  [293, -137],
  [285, -160],
] as const;

/** Ledakan besar di belakang rubah, sekali saat bagiannya terlihat. */
export function Burst() {
  return (
    <Reveal from="still" className="absolute left-1/2 top-1/2">
      <span aria-hidden="true">
        {SPREAD.map(([x, y], index) => (
          <span
            key={x}
            className="eh-burst absolute"
            style={
              {
                "--x": `${x}px`,
                "--y": `${y}px`,
                animationDelay: `${0.7 + (index % 6) * 0.02}s`,
                width: 10 + (index % 3) * 2,
                height: 10 + ((index * 3) % 4) * 3,
                borderRadius: index % 5 === 2 ? 9 : 3,
                background: COLORS[index % COLORS.length],
              } as CSSProperties
            }
          />
        ))}
      </span>
    </Reveal>
  );
}

