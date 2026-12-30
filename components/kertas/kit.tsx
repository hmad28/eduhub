import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Diorama, Prop } from "./parts";
import type { SpriteName } from "./sprites";

/** Lebar dan jarak isi halaman yang ditulis langsung di atas kertas. */
export const PAGE = "mx-auto flex max-w-[1300px] flex-col gap-6 px-[18px] pb-10 pt-[18px] md:gap-[30px] md:px-[clamp(24px,3.75vw,54px)] md:pb-[90px] md:pt-[34px]";

export const ISLES: SpriteName[] = ["pulauH", "pulauK", "pulauU", "pulauP", "pulauT"];
/** Pulau untuk tema petualangan dari server. */
export const THEME_ISLE: Record<string, SpriteName> = { emerald: "pulauH", amber: "pulauK", indigo: "pulauU", rose: "pulauP", sky: "pulauT" };
/** Benda yang berdiri di pulau petualangan. */
export const THEME_ART: Record<string, SpriteName> = { emerald: "pohon1", amber: "rumah", indigo: "busur", rose: "buku", sky: "hai" };
/** Benda yang tinggi dan ramping digambar lebih kecil supaya tidak keluar dari pulaunya. */
const SLIM: readonly SpriteName[] = ["pohon1", "merahputih", "rumah", "kasRp", "candi2", "labu"];

/** Kartu putih, atau berwarna lewat tone. Diam saat disorot karena isinya untuk dibaca. */
export function Board({ tone, className, style, children, ...rest }: { id?: string; tone?: string; className?: string; style?: CSSProperties; children: ReactNode } & Record<`aria-${string}` | `data-${string}`, string | undefined | boolean>) {
  return (
    // Tanda "sudah terlihat" bisa terpasang sebelum React selesai menyambung halamannya.
    <section suppressHydrationWarning data-board="1" {...rest} className={cn("k-card k-board", className)} style={tone ? { background: tone, ...style } : style}>
      {children}
    </section>
  );
}

/** Judul halaman, satu kalimat penjelas, dan tombolnya di kanan. */
export function PageHead({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="eh-title break-words text-[clamp(38px,4vw,58px)] !leading-none">{title}</h1>
        {note ? <p className="mt-1.5 text-lg font-extrabold leading-snug">{note}</p> : null}
      </div>
      {children}
    </header>
  );
}

/** Tautan kembali. Di HP sudah ada di bilah atas. */
export function BackPill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="k-stat self-start !px-5 max-md:!hidden">
      {children}
    </Link>
  );
}

/** Pulau dengan satu benda di atasnya. */
export function Isle({ isle, art, order = 0, ratio = "1 / .86", className }: { isle: SpriteName; art?: SpriteName; order?: number; ratio?: string; className?: string }) {
  return (
    <Diorama width="100%" ratio={ratio} className={className}>
      <Prop name={isle} size={100} x={50} bottom={0} z={-20} />
      {art ? <Prop name={art} size={art === "bunga" ? 20 : SLIM.includes(art) ? 34 : 42} x={50} bottom={40} z={30} delay={order * 70} /> : null}
    </Diorama>
  );
}

/** Garis putus-putus berbentuk pulau yang belum datang. */
export function GhostIsle({ delay = 0 }: { delay?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 250 900 520" className="block w-full">
      <path className="k-ghost" style={{ animationDelay: `-${delay}s` }} d="M30 400C30 320 220 280 450 280S870 320 870 400C870 460 780 480 720 490C660 640 560 740 470 750C360 740 230 640 170 490C100 478 30 460 30 400Z" />
    </svg>
  );
}
