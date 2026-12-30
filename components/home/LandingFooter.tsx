"use client";

import Link from "next/link";
import { useT } from "@/components/i18n/LocaleProvider";
import { Cut, PaperLink, TITLE } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { msg } from "@/lib/i18n/translate";

const COLUMNS = [
  {
    title: msg("Belajar"),
    links: [
      { href: "/learn", label: msg("Semua mapel") },
      { href: "/learn/library", label: msg("Peta petualangan") },
      { href: "/learn/new", label: msg("Bikin petualangan") },
      { href: "/exam/setup", label: msg("Latihan ujian") },
    ],
  },
  {
    title: msg("Kenalan"),
    links: [
      { href: "#pelajaran", label: msg("Ada pelajaran apa") },
      { href: "#siapa", label: msg("Cocok buat siapa") },
      { href: "#cara", label: msg("Cara kerja") },
      { href: "#sumber", label: msg("Sumber materi") },
    ],
  },
  {
    title: msg("Untuk guru"),
    links: [
      { href: "/teacher", label: msg("Studio guru") },
      { href: "#guru", label: msg("Tinjau materi") },
    ],
  },
];

const LETTERS = [
  ["E", 14, "#FF5C7A"], ["d", 190, "#FFC531"], ["u", 362, "#2BE0BE"], ["H", 534, "#45B4FF"], ["u", 738, "#FF8A3D"], ["b", 910, "#B49BFF"],
] as const;

// Yang terkubur di tanah: [benda, lebar, x, y, miring, jeda].
type Buried = [SpriteName, number, number, number, number, number];
const BURIED_WIDE: Buried[] = [
  ["fosil", 150, 49, 9.5, 14, 0], ["tulang", 140, 43, 41, -20, 0], ["permata", 62, 55, 37, -12, 150], ["permata", 44, 59, 44, 16, 250], ["cacing", 150, 85.5, 57, 0, 200], ["tulang", 110, 66, 66, 24, 300],
];
const BURIED_COMPACT: Buried[] = [
  ["fosil", 58, 84, 28.5, 12, 0], ["cacing", 92, 64, 77.5, 0, 150], ["permata", 34, 90, 63, 14, 0],
];

const GRASS =
  "M0 0H1440V34C1420 30 1400 52 1360 52C1310 52 1290 66 1240 64C1196 62 1190 34 1150 32C1090 30 1080 78 1020 76C966 74 962 36 910 34C850 32 846 58 800 58C750 58 746 30 690 32C630 34 632 82 570 80C512 78 512 38 460 36C404 34 396 62 350 60C300 58 296 28 240 32C184 36 190 74 130 72C74 70 60 34 0 40Z";

function Soil({ path, color, top, height }: { path: string; color: string; top: string; height: number }) {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 1440 100" preserveAspectRatio="none" style={{ position: "absolute", left: 0, width: "100%", top: top, height: height, display: "block" }}>
        <path d={`${path}V100H0Z`} fill="#200840" opacity=".22" transform="translate(0 -6)" />
        <path d={`${path}V100H0Z`} fill={color} />
      </svg>
      <div style={{ position: "absolute", inset: `${`calc(${top} + ${height - 2}px) 0 0`}`, background: color }} />
    </>
  );
}

/** Liang rubah di bawah bukit. */
function Den({ compact }: { compact: boolean }) {
  const [width, height] = compact ? [330, 250] : [600, 410];
  const inside: [SpriteName, number, number, number, number][] = [["peti", 0.27, 17, 11, 0], ["r_baca", 0.36, 41, 10, 150], ["buku", 0.16, 71, 10, 300]];
  return (
    <div style={{ position: "relative", width: width, height: height, flex: "none" }}>
      <svg aria-hidden="true" viewBox="0 0 600 410" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
        <path d="M58 330C-10 250 20 96 150 44C270 -4 430 0 516 74C606 152 612 300 548 356C470 414 150 420 58 330Z" fill="#3A1152" />
        <path d="M86 318C30 246 60 120 170 74C280 34 410 38 486 98C562 160 566 282 516 328C440 378 170 386 86 318Z" fill="#FF8A3D" />
        <path d="M112 312C74 250 96 146 190 106C286 74 396 78 462 126C524 176 528 270 488 312C420 354 190 360 112 312Z" fill="#FFC531" />
        <path d="M96 316C200 292 400 290 508 314C500 340 470 356 430 362C330 374 200 372 136 348C116 340 102 328 96 316Z" fill="#C4562E" />
        <g className="k-lamp">
          <path d="M400 34V104" stroke="#3A1152" strokeWidth="6" />
          <path d="M366 128C366 104 382 94 400 94C418 94 434 104 434 128Z" fill="#E5484D" />
          <circle cx="400" cy="134" r="14" fill="#FFF6D8" />
        </g>
      </svg>
      {inside.map(([name, size, x, bottom, delay]) => (
        <div key={name} style={{ position: "absolute", left: `${`${x}%`}`, bottom: `${`${bottom}%`}` }}>
          <Cut name={name} width={Math.trunc(size * width)} className="k-stand" delay={delay} />
        </div>
      ))}
    </div>
  );
}

export function LandingFooter({ compact }: { compact: boolean }) {
  const t = useT();
  return (
    <footer id="kaki" className="k-foot" data-watch="1" suppressHydrationWarning style={{ position: "relative", background: "#8A3F86", color: "#FFFFFF", overflow: "hidden" }}>
      <Soil path="M0 60C240 10 420 90 720 50C1000 14 1200 80 1440 34" color="#6B2C78" top="30%" height={120} />
      <Soil path="M0 30C200 84 460 10 760 56C1040 96 1230 16 1440 58" color="#4C1D66" top="64%" height={110} />
      <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: -1, width: "100%", height: compact ? 44 : 96, display: "block", filter: "drop-shadow(0 7px 5px rgba(32,8,64,.3))" }}>
        <path d={GRASS} fill="#45CF8C" />
      </svg>
      {(compact ? BURIED_COMPACT : BURIED_WIDE).map(([name, width, x, y, tilt, delay], index) => (
        <div key={index} aria-hidden="true" style={{ position: "absolute", zIndex: 2, left: `${`${x}%`}`, top: `${`${y}%`}`, rotate: `${`${tilt}deg`}` }}>
          <Cut name={name} width={width} className="k-rise" delay={delay} />
        </div>
      ))}
      <div style={{ position: "relative", zIndex: 1, maxWidth: 1300, margin: "0 auto", padding: compact ? "92px 20px 0" : "150px 40px 0" }}>
        <div style={{ ...{ display: "flex", alignItems: "center" }, ...(compact ? { flexDirection: "column", textAlign: "center", gap: 26 } : { justifyContent: "space-between", gap: 40 }) }}>
          <div style={{ ...{ display: "flex", flexDirection: "column", gap: 22 }, ...(compact ? { alignItems: "center" } : { alignItems: "flex-start", maxWidth: 660 }) }}>
            <h2 style={{ ...TITLE, fontSize: "clamp(44px, 5.4vw, 90px)" }}>{t("Bab berikutnya, kamu yang tulis.")}</h2>
            <p className="k-lead">{t("Untuk SD, SMP, dan SMA. Bawa materimu sendiri juga boleh.")}</p>
            <PaperLink href="/learn/new">{t("Bikin petualangan")}</PaperLink>
          </div>
          <Den compact={compact} />
        </div>
        <div style={{ ...{ display: "grid", gap: "30px 24px", marginTop: compact ? 44 : 64 }, ...(compact ? { gridTemplateColumns: "1fr 1fr" } : { gridTemplateColumns: "repeat(3, auto)", justifyContent: "space-between", paddingRight: "21%" }) }}>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={t(column.title)}>
              <h3>{t(column.title)}</h3>
              {column.links.map((item) =>
                item.href.startsWith("#") ? (
                  <a key={item.href} href={item.href}>
                    {t(item.label)}
                  </a>
                ) : (
                  <Link key={item.href} href={item.href}>
                    {t(item.label)}
                  </Link>
                )
              )}
            </nav>
          ))}
        </div>
        <svg aria-hidden="true" viewBox={`14 0 1080 ${compact ? 270 : 262}`} style={{ display: "block", width: "100%", marginTop: compact ? 26 : 30, overflow: "visible" }}>
          {LETTERS.map(([letter, x, color]) => (
            <g key={x} className="k-letter">
              <text x={x} y="250" style={{ "--w": color }}>
                {letter}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div style={{ position: "relative", zIndex: 2, background: "#2B1048", padding: "10px clamp(20px, 5vw, 90px)" }}>
        <div style={{ maxWidth: 1300, margin: "0 auto", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0 26px" }}>
          <span style={{ fontSize: 16, minHeight: 44, display: "inline-flex", alignItems: "center" }}>© 2026 EduHub</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0 26px" }}>
            <Link href="/privacy">{t("Kebijakan privasi")}</Link>
            <Link href="/terms">{t("Syarat pakai")}</Link>
            <a href="#atas">{t("Kembali ke atas")}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
