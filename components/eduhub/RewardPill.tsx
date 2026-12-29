"use client";

import { Flame, Star } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { RewardsSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Sk } from "./ui";
import { useT } from "@/components/i18n/LocaleProvider";

function Short({ value, label }: { value: number; label: string }) {
  return (
    <span title={label}>
      {value} <span className="sr-only">{label}</span>
    </span>
  );
}

/** XP dan streak dari server. Tidak menampilkan angka apa pun sebelum datanya sampai. */
export function RewardPills({ className, short = false }: { className?: string; /** Angka saja, untuk bilah HP yang sempit. */ short?: boolean }) {
  const t = useT();
  const pathname = usePathname();
  const { data, reload } = useApi<RewardsSummaryDTO>("/me/rewards");
  useEffect(() => reload(), [pathname, reload]);
  if (!data) {
    return (
      <div aria-hidden="true" className={cn("flex gap-2", className)}>
        <Sk className="h-11 w-[88px] !rounded-full" />
        <Sk className="h-11 w-[88px] !rounded-full" />
      </div>
    );
  }
  const pill = "flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-base font-black";
  return (
    <div className={cn("flex gap-2", className)}>
      <span className={cn(pill, "bg-[#FFF1D8] text-[#6E3F05]")}>
        <Star aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
        {short ? <Short value={data.totalXp} label={t("XP")} /> : t("{totalXp} XP", { totalXp: data.totalXp })}
      </span>
      <span className={cn(pill, "bg-[#FFE8EC] text-[#96203A]")}>
        <Flame aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
        {short ? <Short value={data.currentStreakDays} label={t("hari belajar")} /> : t("{currentStreakDays} hari", { currentStreakDays: data.currentStreakDays })}
      </span>
    </div>
  );
}
