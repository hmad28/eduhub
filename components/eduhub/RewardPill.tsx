"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import type { RewardsSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Sk } from "./ui";
import { Cut } from "@/components/kertas/parts";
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
  const pill = "k-stat !min-h-11 !text-base md:!min-h-12 md:!text-lg";
  return (
    <div className={cn("flex gap-2", className)}>
      <span className={pill}>
        <Cut name="bintangB" width={28} />
        {short ? <Short value={data.totalXp} label={t("XP")} /> : t("{totalXp} XP", { totalXp: data.totalXp })}
      </span>
      <span className={pill}>
        <Cut name="api" width={22} />
        {short ? <Short value={data.currentStreakDays} label={t("hari belajar")} /> : t("{currentStreakDays} hari", { currentStreakDays: data.currentStreakDays })}
      </span>
    </div>
  );
}
