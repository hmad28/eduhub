"use client";

import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Baris menu ala setelan ponsel: ikon, nama, panah. */
export function ListRow({ icon: Icon, label, danger, ...target }: { icon: LucideIcon; label: string; danger?: boolean } & ({ href: string } | { onClick: () => void })) {
  const className = cn(
    "flex min-h-[58px] w-full cursor-pointer items-center gap-3.5 border-b-2 border-[#ECEDF5] px-4 text-left font-extrabold last:border-0 active:bg-[#F4F4FA]",
    danger && "text-[#96203A]"
  );
  const body = (
    <>
      <Icon aria-hidden="true" className={cn("h-6 w-6 flex-none", danger ? "" : "text-[#6346D9]")} strokeWidth={2.5} />
      <span className="min-w-0 flex-1">{label}</span>
      {danger ? null : <ChevronRight aria-hidden="true" className="h-5 w-5 flex-none text-[#8587A1]" strokeWidth={3} />}
    </>
  );
  return "href" in target ? (
    <Link href={target.href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={target.onClick} className={className}>
      {body}
    </button>
  );
}

export function RowGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-[22px] border-2 border-[#DADBEA]", className)}>{children}</div>;
}
