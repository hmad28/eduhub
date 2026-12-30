import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { crop, findFace, findSprite, type SpriteName } from "./sprites";

/** Judul besar gaya buku. */
export const TITLE: CSSProperties = {
  fontFamily: 'var(--font-baloo), "Trebuchet MS", sans-serif',
  fontWeight: 800,
  lineHeight: 1,
  letterSpacing: "-0.02em",
  margin: 0,
  textWrap: "balance",
};

/** Warna kertas berlapis, dari tepi layar ke tengah. */
export type Papers = readonly [outer: string, middle: string, inner: string];

// Gerakan tiap benda waktu disorot atau diklik. Yang tidak disebut cukup bergoyang.
const MOVES: Record<string, string> = {
  matahari: "turn", bola: "turn", fosil: "turn", bintang: "turn", tulang: "turn",
  balon: "drift", balonT: "drift", balonU: "drift", awan1: "drift", pesawat: "drift", bulan: "drift",
  rumah: "hop", sekolah: "hop", peti: "hop", candi2: "hop", buku: "hop", koin: "hop", palet: "hop", hai: "hop", permata: "hop",
  tegakH: "hop", tegakM: "hop", tegakU: "hop", tegakB: "hop", tegakK: "hop", tegakO: "hop", kasRp: "hop", sobek: "hop",
  md_bintang: "hop", md_api: "hop", md_pulau: "hop", md_buku: "hop",
  magnet: "buzz", labu: "buzz", gunung: "buzz",
  jamur: "jelly", semak: "jelly", katak: "jelly", cacing: "jelly",
  av_beruang: "jelly", av_kelinci: "jelly", av_burung: "jelly", av_kucing: "jelly", av_panda: "jelly", av_ayam: "jelly", av_kodok: "jelly",
};

/** Satu guntingan kertas. Rubah, katak, dan cacing punya ekspresi, sisanya bergerak. */
export function Cut({ name, width, className, delay = 0, style }: { name: SpriteName; width: number | string; className?: string; /** Jeda berdiri dalam milidetik. */ delay?: number; style?: CSSProperties }) {
  const { sheet, box } = findSprite(name);
  const shared: CSSProperties = { width, aspectRatio: `${box[2]} / ${box[3]}`, "--d": `${delay}ms`, ...style };
  const happy = findFace(name, "a");
  const cheer = findFace(name, "b");
  if (happy && cheer) {
    return (
      <div aria-hidden="true" data-face={name} className={cn("k-face", className)} style={shared}>
        <div className="k-face-in">
          <div className="k-cut k-face-0" style={crop(sheet, box)} />
          <div className="k-cut k-face-a" style={crop("faces", happy)} />
          <div className="k-cut k-face-b" style={crop("faces", cheer)} />
        </div>
      </div>
    );
  }
  return <div aria-hidden="true" data-move={name.startsWith("pulau") ? undefined : (MOVES[name] ?? "sway")} className={cn("k-cut", className)} style={{ ...shared, ...crop(sheet, box) }} />;
}

/** Tinggi guntingan kalau lebarnya diketahui. */
export function heightFor(name: SpriteName, width: number): number {
  const { box } = findSprite(name);
  return (width * box[3]) / box[2];
}

export const spriteSize = (name: SpriteName) => findSprite(name).box;

/** Panggung kecil: tiap <Layer> berdiri di kedalaman berbeda, jadi ikut miring saat halaman digulir. */
export function Diorama({ width, ratio, className, style, children }: { width: number | string; ratio: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div data-g="1" className={cn("k-dio", className)} style={{ width, aspectRatio: ratio, ...style }}>
      <div className="k-dio-in">{children}</div>
    </div>
  );
}

/** x dan bottom dalam persen dari panggungnya, z dalam piksel ke arah pembaca. */
export function Layer({ z = 0, x, bottom, children }: { z?: number; x: number; bottom: number; children: ReactNode }) {
  return <div style={{ position: "absolute", left: `${`${x}%`}`, bottom: `${`${bottom}%`}`, translate: "-50% 0", transform: `${`translateZ(${z}px)`}` }}>{children}</div>;
}

export function PaperCloud({ x, top, width, travel }: { x: number; top: string; width: number; /** Jauh geraknya saat digulir. */ travel: number }) {
  return (
    <div aria-hidden="true" data-g="1" className="k-cloud" style={{ left: `${`${x}%`}`, top: top, "--px": `${`${travel}px`}` }}>
      <Cut name="awan1" width={width} />
    </div>
  );
}

/** Angka acak yang selalu sama untuk benih yang sama, supaya server dan browser menggambar hal yang sama. */
export function seeded(seed: number): () => number {
  let state = Math.floor(seed * 1000) + 7;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

const CONFETTI = ["#FFD23F", "#FF4F8B", "#2BE0BE", "#FFFFFF", "#6C35F0", "#45B4FF"];

/** Tepi kertas bergelombang dalam kotak 100 x 100. */
function sheetPath(index: number, phase: number, compact: boolean, openTop: boolean): string {
  const [rx, ry] = index ? [compact ? 50.5 : 46.6, 46.4] : [compact ? 53.5 : 50.6, 49.6];
  const points = Array.from({ length: 72 }, (_, i) => {
    const angle = (i * Math.PI) / 36;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const wobble = 1 + 0.026 * Math.sin(5 * angle + phase + index * 2) + 0.017 * Math.sin(9 * angle + phase * 2 + index);
    const x = 50 + rx * wobble * Math.sign(cos) * Math.abs(cos) ** 0.34;
    const y = 50 + ry * wobble * Math.sign(sin) * Math.abs(sin) ** 0.34;
    return openTop && y <= 22 ? [(x - 50) * (1 + (22 - y) / 60) + 50, y - (22 - y) * 0.5] : [x, y];
  });
  const middle = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  const curve = points.map((point, i) => `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${middle(point, points[(i + 1) % 72])}`);
  return `M${middle(points[71], points[0])}${curve.join("")}Z`;
}

/** Latar kertas berlapis di belakang isi halaman. Induknya harus position: relative. */
export function PaperLayers({ papers, phase, compact = false, openTop = false, plain = false }: { papers: Papers; phase: number; compact?: boolean; openTop?: boolean; /** Tanpa serpihan kertas. */ plain?: boolean }) {
  const random = seeded(phase);
  const between = (from: number, to: number) => from + random() * (to - from);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(random() * items.length)];
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "hidden", background: papers[0] }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}>
        {[0, 1].map((index) => {
          const path = sheetPath(index, phase, compact, openTop);
          return (
            <g key={index}>
              <path d={path} fill="#200840" opacity=".2" transform="translate(-.35 .5)" suppressHydrationWarning />
              <path d={path} fill={papers[index + 1]} suppressHydrationWarning />
            </g>
          );
        })}
      </svg>
      {Array.from({ length: plain ? 0 : compact ? 8 : 18 }, (_, index) => {
        const left = compact ? pick([between(-1.5, 0.6), between(97.6, 99.4)]) : pick([between(0.6, 4.6), between(95, 98.6)]);
        const top = between(openTop ? 14 : 5, 93);
        const width = pick([9, 12, 16]);
        const height = Math.round(width * pick([1, 0.5, 1.4]));
        return (
          <div
            key={index}
            style={{ position: "absolute", left: `${`${left.toFixed(1)}%`}`, top: `${`${top.toFixed(1)}%`}`, width: width, height: height, borderRadius: pick(["50%", "3px", "3px"]), background: pick(CONFETTI), rotate: `${`${Math.round(between(0, 180))}deg`}`, boxShadow: "0 4px 5px rgba(32,8,64,.25)" }}
          />
        );
      })}
    </div>
  );
}

const EDGES = [
  ["M0 96C190 40 330 60 520 92C720 126 840 40 1040 58C1220 74 1320 128 1440 84", "M0 58C200 4 350 26 540 52C740 80 830 8 1020 20C1200 34 1310 86 1440 44"],
  ["M0 60C180 118 340 104 540 66C740 28 880 104 1070 106C1240 108 1340 46 1440 72", "M0 24C190 80 360 60 550 26C740 -4 890 64 1080 62C1240 60 1340 6 1440 32"],
] as const;

/** Sobekan pembatas di atas bagian baru, menutupi ujung bagian sebelumnya. */
export function PaperEdge({ papers, variant }: { papers: Papers; variant: 0 | 1 }) {
  const [front, back] = EDGES[variant];
  return (
    <svg className="k-edge" aria-hidden="true" viewBox="0 0 1440 150" preserveAspectRatio="none">
      <path d={`${back}V150H0Z`} fill="#200840" opacity=".2" transform="translate(0 -7)" />
      <path d={`${back}V150H0Z`} fill={papers[1]} />
      <path d={`${front}V150H0Z`} fill="#200840" opacity=".18" transform="translate(0 -7)" />
      <path d={`${front}V150H0Z`} fill={papers[0]} />
    </svg>
  );
}

/** Tautan berbentuk tombol. */
export function PaperLink({ href, tone = "sun", size = 64, className, style, children }: { href: string; tone?: keyof typeof TONES; size?: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn("k-btn", className)}
      style={{ ...{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: size, padding: size >= 64 ? "0 34px" : "0 26px", boxSizing: "border-box", borderRadius: 999, fontWeight: 900, fontSize: size >= 64 ? 20 : 18, textAlign: "center", textDecoration: "none" }, ...TONES[tone], ...style }}
    >
      {children}
    </Link>
  );
}

export const TONES = {
  sun: { background: "#FFD23F", color: "#24143F" },
  violet: { background: "#5B2BE0", color: "#FFFFFF" },
  deep: { background: "#4A1FB8", color: "#FFFFFF" },
  ink: { background: "#24143F", color: "#FFFFFF" },
  white: { background: "#FFFFFF", color: "#24143F" },
} as const;


/** Benda di atas panggung dengan lebar persen, jadi ikut mengecil bersama panggungnya. */
export function Prop({ name, size, x, bottom, z = 0, delay }: { name: SpriteName; size: number; x: number; bottom: number; z?: number; /** Kalau diisi, bendanya berdiri setelah jeda ini. */ delay?: number }) {
  return (
    <div style={{ position: "absolute", left: `${`${x}%`}`, bottom: `${`${bottom}%`}`, width: `${`${size}%`}`, translate: "-50% 0", transform: `${`translateZ(${z}px)`}` }}>
      <Cut name={name} width="100%" className={delay === undefined ? undefined : "k-stand"} delay={delay} />
    </div>
  );
}
