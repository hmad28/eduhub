"use client";

import Link, { useLinkStatus } from "next/link";
import { useT } from "@/components/i18n/LocaleProvider";
import { Cut } from "@/components/kertas/parts";
import { cn } from "@/lib/utils";
import type { Mark } from "./marks";

/** Gambarnya langsung bergerak begitu ditekan, walau halamannya masih di jalan. */
function MarkArt({ mark, width }: { mark: Mark; width: number }) {
  const { pending } = useLinkStatus();
  return (
    <span className={cn("block flex-none", pending && "eh-tap")}>
      <Cut name={mark.art} width={width} />
    </span>
  );
}

/** Pembatas buku di menu samping. */
export function BookMark({ mark, active, className }: { mark: Mark; active: boolean; className?: string }) {
  const t = useT();
  return (
    <Link href={mark.href} aria-current={active ? "page" : undefined} className={cn("k-mark flex-none", className)} style={{ "--c": mark.color, "--i": mark.ink }}>
      <span className="grid w-11 flex-none place-items-center">
        <MarkArt mark={mark} width={mark.art === "pulauH" ? 44 : 38} />
      </span>
      <span className="min-w-0">{t(mark.label)}</span>
    </Link>
  );
}

/** Pembatas yang sama di tepi bawah HP. Yang sedang dibuka lebih tinggi dan bernama. */
export function BookTabs({ marks, active }: { marks: Mark[]; active: string }) {
  const t = useT();
  return (
    <nav className="k-bottom print:!hidden md:hidden" aria-label={t("Navigasi bawah")}>
      {marks.map((mark) => {
        const on = mark.href === active;
        return (
          <Link key={mark.href} href={mark.href} aria-current={on ? "page" : undefined} style={{ "--c": mark.color, "--i": mark.ink }}>
            <MarkArt mark={mark} width={30} />
            <span className={on ? undefined : "sr-only"}>{t(mark.label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
