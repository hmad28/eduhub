import Image from "next/image";
import { cn } from "@/lib/utils";

export type EduMascotMood =
  | "idle"
  | "thinking"
  | "encourage"
  | "celebrate"
  | "resting";

export type EduMascotSize = "sm" | "md" | "lg";

export interface EduMascotProps {
  mood?: EduMascotMood;
  size?: EduMascotSize;
  decorative?: boolean;
  alt?: string;
  className?: string;
}

const MOOD_ASSET_MAP: Record<EduMascotMood, string> = {
  idle: "/eduhub/mascot-idle.svg",
  thinking: "/eduhub/mascot-thinking.svg",
  encourage: "/eduhub/mascot-encourage.svg",
  celebrate: "/eduhub/mascot-celebrate.svg",
  resting: "/eduhub/mascot-resting.svg",
};

const MOOD_ALT_MAP: Record<EduMascotMood, string> = {
  idle: "Rubah penjelajah EduHub sedang menyapa ramah",
  thinking: "Rubah penjelajah EduHub sedang berpikir",
  encourage: "Rubah penjelajah EduHub sedang tersenyum menyemangati",
  celebrate: "Rubah penjelajah EduHub sedang merayakan pencapaian",
  resting: "Rubah penjelajah EduHub sedang beristirahat tenang",
};

const SIZE_CONFIG: Record<
  EduMascotSize,
  { width: number; height: number; className: string }
> = {
  sm: { width: 56, height: 63, className: "h-[63px] w-14" },
  md: { width: 96, height: 108, className: "h-[108px] w-24" },
  lg: { width: 144, height: 162, className: "h-[162px] w-36" },
};

/**
 * Displays the original EduHub explorer fox companion illustration across five moods.
 */
export function EduMascot({
  mood = "idle",
  size = "md",
  decorative = false,
  alt,
  className,
}: EduMascotProps) {
  const dimensions = SIZE_CONFIG[size];
  const resolvedAlt = decorative ? "" : (alt ?? MOOD_ALT_MAP[mood]);

  return (
    <Image
      src={MOOD_ASSET_MAP[mood]}
      alt={resolvedAlt}
      width={dimensions.width}
      height={dimensions.height}
      unoptimized
      aria-hidden={decorative ? true : undefined}
      className={cn(
        "inline-block shrink-0 select-none object-contain",
        dimensions.className,
        className,
      )}
    />
  );
}
