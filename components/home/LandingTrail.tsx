"use client";

import { useT } from "@/components/i18n/LocaleProvider";
import { Cut, Diorama, Layer, TITLE } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { msg } from "@/lib/i18n/translate";

const STOPS: { name: string; isle: SpriteName; art: SpriteName; artWidth: number }[] = [
  { name: msg("Komponen ekosistem"), isle: "pulauK", art: "bunga", artWidth: 56 },
  { name: msg("Produsen dan fotosintesis"), isle: "pulauP", art: "pohon1", artWidth: 150 },
  { name: msg("Aliran rantai makanan"), isle: "pulauU", art: "katak", artWidth: 130 },
  { name: msg("Pengurai dan keseimbangan"), isle: "pulauH", art: "jamur", artWidth: 112 },
];

// Letak pos dan jalannya di bidang gambar masing-masing susunan.
const WIDE = {
  width: 1300, height: 760, isle: 270,
  points: [[430, 470], [650, 210], [900, 480], [1140, 220]],
  road: "M170 300C190 470 300 540 430 490C560 440 520 250 650 232C790 215 760 480 900 500C1040 515 1010 260 1140 242",
};
const TALL = {
  width: 350, height: 1240, isle: 190,
  points: [[230, 330], [120, 560], [240, 800], [120, 1040]],
  road: "M120 170C300 210 290 290 230 350C120 440 60 500 120 585C200 680 320 720 240 825C150 930 40 960 120 1065",
};

const LINES = [
  [92, "#CFC6E8"], [80, "#CFC6E8"], [50, "#38B98C"], [88, "#CFC6E8"], [70, "#CFC6E8"],
] as const;

/** Tumpukan 20 halaman yang jadi jalan empat pos. Rubahnya berjalan mengikuti gulir, digerakkan engine.ts. */
export function LandingTrail({ compact }: { compact: boolean }) {
  const t = useT();
  const map = compact ? TALL : WIDE;
  return (
    <div data-trail="1" style={{ position: "relative", maxWidth: map.width, margin: "10px auto 0", aspectRatio: `${`${map.width} / ${map.height}`}` }}>
      <svg aria-hidden="true" viewBox={`0 0 ${map.width} ${map.height}`} preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
        <path d={map.road} fill="none" stroke="#FFFFFF" strokeWidth={compact ? 9 : 13} strokeLinecap="round" strokeDasharray={compact ? "1 22" : "1 32"} />
      </svg>
      <div className="k-rise" style={{ position: "absolute", left: compact ? "5%" : "3%", top: compact ? 10 : 60, width: compact ? 130 : 200, height: compact ? 165 : 250 }}>
        {[-9, 6, -2].map((tilt, index) => (
          <div key={tilt} style={{ position: "absolute", inset: 0, background: "#FFFDF6", borderRadius: 10, rotate: `${`${tilt}deg`}`, boxShadow: "0 10px 20px -6px rgba(30,8,60,.5)" }}>
            {index === 2 ? (
              <div style={{ padding: compact ? 12 : 18, color: "#24143F" }}>
                <div style={{ ...TITLE, fontSize: compact ? 20 : 25 }}>{t("Ekosistem")}</div>
                {LINES.map(([width, color], line) => (
                  <div key={line} style={{ height: compact ? 6 : 9, borderRadius: 9, marginTop: compact ? 8 : 10, width: `${`${width}%`}`, background: color }} />
                ))}
                <div style={{ marginTop: compact ? 9 : 14, fontWeight: 900, fontSize: compact ? 15 : 16 }}>{t("20 halaman")}</div>
              </div>
            ) : null}
          </div>
        ))}
      </div>
      {STOPS.map((stop, index) => {
        const [x, y] = map.points[index];
        const delay = 300 + index * 200;
        return (
          <div key={stop.name} style={{ position: "absolute", left: `${`${((x / map.width) * 100).toFixed(2)}%`}`, top: `${`${((y / map.height) * 100).toFixed(2)}%`}`, width: map.isle, marginLeft: -map.isle / 2 }}>
            <Diorama width={map.isle} ratio="900 / 530" style={{ marginTop: -Math.trunc(map.isle * 0.17) }}>
              <Layer z={-40} x={50} bottom={0}>
                <Cut name={stop.isle} width={map.isle} />
              </Layer>
              <Layer z={40} x={68} bottom={70}>
                <Cut name={stop.art} width={Math.trunc(stop.artWidth * (compact ? 0.62 : 0.9))} className="k-stand" delay={delay} />
              </Layer>
            </Diorama>
            <div className="k-rise k-card" style={{ position: "relative", zIndex: 2, "--d": `${`${delay}ms`}`, width: compact ? map.isle : map.isle - 30, boxSizing: "border-box", margin: `${`${-Math.trunc(map.isle * 0.3)}px auto 0`}`, padding: "11px 16px 13px", textAlign: "center", borderRadius: 22 }}>
              <div style={{ ...TITLE, fontSize: compact ? 24 : 29, color: "#5B2BE0" }}>{t("Pos {index}", { index: index + 1 })}</div>
              <div style={{ fontWeight: 900, fontSize: compact ? 15 : 17, lineHeight: 1.22, marginTop: 2 }}>{t(stop.name)}</div>
            </div>
          </div>
        );
      })}
      <div data-walker="1" style={{ position: "absolute", zIndex: 4, left: "34%", top: "60%", translate: "-50% -88%" }}>
        <Cut name="r_jalan" width={compact ? 92 : 150} />
      </div>
    </div>
  );
}
