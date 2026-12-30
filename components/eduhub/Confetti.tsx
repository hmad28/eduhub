import { cn } from "@/lib/utils";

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
          style={{ background: bit.color, "--x": `${bit.x}px`, "--y": `${bit.y}px` }}
        />
      ))}
    </div>
  );
}
