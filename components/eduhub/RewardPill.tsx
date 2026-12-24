"use client";

import { Flame, Star } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { RewardsSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";

/** XP dan streak dari server. Tidak menampilkan angka apa pun sebelum datanya sampai. */
export function RewardPills({ className }: { className?: string }) {
  const pathname = usePathname();
  const { data, reload } = useApi<RewardsSummaryDTO>("/me/rewards");
  useEffect(() => reload(), [pathname, reload]);
  if (!data) return <div className={cn("min-h-11", className)} />;
  const pill = "flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-base font-black";
  return (
    <div className={cn("flex gap-2", className)}>
      <span className={cn(pill, "bg-[#FFF1D8] text-[#6E3F05]")}>
        <Star aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
        {data.totalXp} XP
      </span>
      <span className={cn(pill, "bg-[#FFE8EC] text-[#96203A]")}>
        <Flame aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
        {data.currentStreakDays} hari
      </span>
    </div>
  );
}
