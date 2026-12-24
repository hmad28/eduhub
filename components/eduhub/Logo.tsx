import { cn } from "@/lib/utils";

interface LogoProps {
  /** Tinggi tanda dalam piksel. */
  size?: number;
  tone?: "default" | "onDark";
  className?: string;
}

const MARK =
  "M20 4H53.500A6.750 6.750 0 0 1 53.500 17.500H21.500A3 3 0 0 0 18.500 20.500V27A3 3 0 0 0 21.500 30H28A6.750 6.750 0 0 1 28 43.500H21.500A3 3 0 0 0 18.500 46.500V53A3 3 0 0 0 21.500 56H53.500A6.750 6.750 0 0 1 53.500 69.500H20A15 15 0 0 1 5 54.500V19A15 15 0 0 1 20 4Z";

/** Huruf E dari tiga jalur belajar; ujung jalur tengahnya pos emas. */
export function Logo({ size = 38, tone = "default", className }: LogoProps) {
  const dark = tone === "onDark";
  return (
    <span className={cn("inline-flex items-center", className)} style={{ gap: size * 0.24 }}>
      <svg viewBox="0 0 66 76" width={(size * 66) / 76} height={size} fill="none" aria-hidden="true" className="block flex-none"><path d={MARK} transform="translate(0 5)" fill={dark ? "#24243A" : "#4830A9"}/><circle cx="50" cy="41.700" r="9" fill="#C98A12"/><path d={MARK} fill={dark ? "#FFFFFF" : "#6346D9"}/><circle cx="50" cy="36.700" r="9" fill="#F8B83E"/></svg>
      <span className="eh-title" style={{ fontSize: size * 0.86, letterSpacing: "-0.03em", lineHeight: 1 }}>
        <span className={dark ? "text-white" : "text-[#24243A]"}>Edu</span>
        <span className={dark ? "text-[#F8B83E]" : "text-[#6346D9]"}>Hub</span>
      </span>
    </span>
  );
}
