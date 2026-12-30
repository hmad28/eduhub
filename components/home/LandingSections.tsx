"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useT } from "@/components/i18n/LocaleProvider";
import { Cut, Diorama, Layer, PaperCloud, PaperEdge, PaperLayers, PaperLink, TITLE, seeded, spriteSize, type Papers } from "@/components/kertas/parts";
import { SUBJECT_ART, type SpriteName } from "@/components/kertas/sprites";
import { msg } from "@/lib/i18n/translate";
import type { LandingSubject } from "@/lib/landing-subjects";
import { LandingQuiz } from "./LandingQuiz";
import { LandingTrail } from "./LandingTrail";

const ORDER = ["pelajaran", "siapa", "cara", "sumber", "coba", "guru", "ujian", "dimana", "mulai"] as const;
type SectionId = (typeof ORDER)[number];

const PAPERS: Record<SectionId, Papers> = {
  pelajaran: ["#2F6BFF", "#3D97FF", "#45BBFF"],
  siapa: ["#FF4F8B", "#A43DF0", "#6C35F0"],
  cara: ["#0FA3B1", "#14C4B4", "#2BE0BE"],
  sumber: ["#FF2E63", "#FF5C4D", "#FF8A3D"],
  coba: ["#17C3F0", "#3D8BFF", "#2563F5"],
  guru: ["#FF4F8B", "#8A2BD8", "#4A20B8"],
  ujian: ["#2BD0C0", "#2F8CFF", "#2A3BD0"],
  dimana: ["#FF9A2E", "#FF5FA2", "#D61F78"],
  mulai: ["#FF4F6D", "#FF8A2B", "#FFC531"],
};
const WHITE_TEXT: readonly SectionId[] = ["siapa", "coba", "guru", "ujian", "dimana"];
const NIGHT: readonly SectionId[] = ["guru", "ujian"];

const LEVELS = ["SD", "SMP", "SMA"] as const;
const SUBJECT_PAPER: Record<string, string> = {
  matematika: "#B49BFF", ipa: "#5FE39A", ips: "#FFD23F", fisika: "#45E0D0", kimia: "#FF8FB0", biologi: "#7FE36A", sejarah: "#FFAE57", geografi: "#5CC4FF",
  ekonomi: "#35D9B4", sosiologi: "#FF9C7A", "bahasa-indonesia": "#FF8A8A", "bahasa-inggris": "#6BB8FF", pkn: "#FF8464", "seni-budaya": "#FF9BE4", pjok: "#C6F03C",
};

const AUDIENCE: { fox: SpriteName; isle: SpriteName; title: string; text: string; back: SpriteName; front: SpriteName; drop: number }[] = [
  { fox: "r_lompat", isle: "pulauH", title: msg("Murid SD"), text: msg("Pelajaran pendek, langsung main soal."), back: "pohon1", front: "bunga", drop: 0 },
  { fox: "r_teropong", isle: "pulauT", title: msg("Murid SMP"), text: msg("Ulang bab yang belum nyantol."), back: "cemara1", front: "jamur", drop: 96 },
  { fox: "r_tulis", isle: "pulauK", title: msg("Murid SMA"), text: msg("Sampai Sosiologi, plus latihan ujian."), back: "candi2", front: "bunga", drop: 20 },
  { fox: "r_ajar", isle: "pulauP", title: msg("Guru"), text: msg("Ubah materi jadi tugas kelas."), back: "sekolah", front: "semak", drop: 116 },
];

const SOURCES: { balloon: SpriteName; title: string; text: string; link?: boolean; drop: number; tilt: number }[] = [
  { balloon: "balon", title: msg("Materimu sendiri"), text: msg("Catatan, buku, atau slide yang kamu unggah. Tiap soal menunjuk ke bagian asalnya."), drop: 30, tilt: -7 },
  { balloon: "balonT", title: msg("Buku Kemendikdasmen"), text: msg("Daftar mapel dan babnya mengikuti buku resmi di SIBI."), link: true, drop: 0, tilt: 6 },
  { balloon: "balonU", title: msg("AI, lalu dicek lagi"), text: msg("Gemini menulis, kunci jawabannya diperiksa ulang. AI masih bisa salah, jadi soal bisa dilaporkan."), drop: 70, tilt: -6 },
];

const REVIEW = [
  { name: msg("Komponen ekosistem"), ok: true },
  { name: msg("Produsen dan fotosintesis"), ok: true },
  { name: msg("Aliran rantai makanan"), ok: false },
  { name: msg("Pengurai dan keseimbangan"), ok: true },
];

/** Ukuran di HP kira-kira separuh ukuran laptop. */
const scale = (compact: boolean, value: number) => (compact ? Math.trunc(value * 0.52) : value);

function Section({ id, compact, style, children }: { id: SectionId; compact: boolean; style?: CSSProperties; children: ReactNode }) {
  const index = ORDER.indexOf(id);
  const papers = PAPERS[id];
  return (
    <section id={id} className="k-section" data-watch="1" suppressHydrationWarning style={{ background: papers[0], color: WHITE_TEXT.includes(id) ? "#FFFFFF" : undefined, ...style }}>
      {index ? <PaperEdge papers={papers} variant={index % 2 ? 1 : 0} /> : null}
      <PaperLayers papers={papers} phase={index * 1.3 + 0.4} compact={compact} openTop={index === 0} plain={NIGHT.includes(id)} />
      {children}
    </section>
  );
}

function Heading({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <h2 className="k-h2" style={{ ...TITLE, ...style }}>
      {children}
    </h2>
  );
}

function Stars({ count, seed, compact }: { count: number; seed: number; compact: boolean }) {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    const left = compact ? (random() < 0.5 ? 1 + random() * 2.5 : 96 + random() * 2) : 2 + random() * 95;
    const top = 16 + random() * 78;
    const size = [4, 5, 7][Math.floor(random() * 3)];
    return <div key={index} aria-hidden="true" className="k-star" style={{ position: "absolute", left: `${`${left.toFixed(1)}%`}`, top: `${`${top.toFixed(1)}%`}`, width: size, height: size, borderRadius: "50%", background: "#FFF3C9", animationDelay: `${`-${(random() * 2.6).toFixed(1)}s`}` }} />;
  });
}

function Subjects({ compact, subjects, chapterCount }: { compact: boolean; subjects: LandingSubject[][]; chapterCount: number }) {
  const t = useT();
  const board = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(0);
  const [index, setIndex] = useState(0);
  const list = subjects[level];
  const picked = list[index];
  const few = list.length < 9;

  const thing = (subject: LandingSubject, position: number) => {
    const art = SUBJECT_ART[subject.id];
    const [, , width, height] = spriteSize(art);
    const fit = Math.min((compact ? 92 : few ? 170 : 128) / width, (compact ? 88 : few ? 134 : 122) / height);
    return (
      <button
        key={subject.id}
        type="button"
        className="k-thing"
        aria-pressed={position === index}
        onClick={() => {
          setIndex(position);
          board.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        }}
      >
        <Cut name={art} width={Math.trunc(width * fit)} className="k-stand" delay={position * 50} />
        <span>{t(subject.name)}</span>
      </button>
    );
  };
  const things = list.map(thing);
  const half = Math.ceil(things.length / 2);
  const row = (items: ReactNode[], gap: number, style?: CSSProperties) => <div style={{ ...{ display: "flex", justifyContent: "center", gap: few ? gap : 6, height: 176 }, ...style }}>{items}</div>;

  return (
    <Section id="pelajaran" compact={compact} style={{ paddingTop: 40, paddingBottom: 120 }}>
      <PaperCloud x={compact ? -26 : -6} top={compact ? "11%" : "8%"} width={scale(compact, 330)} travel={scale(compact, -160)} />
      <PaperCloud x={82} top="3%" width={scale(compact, 380)} travel={scale(compact, -260)} />
      {compact ? null : <PaperCloud x={88} top="62%" width={260} travel={-120} />}
      <div className="k-in k-center">
        <Heading>{t("Ada pelajaran apa aja?")}</Heading>
        <p className="k-lead">{t("{count} bab, dari kelas 1 SD sampai kelas 12 SMA. Klik bendanya!", { count: chapterCount })}</p>
        <div className="k-pill" role="group" aria-label={t("Jenjang")}>
          {LEVELS.map((name, position) => (
            <button
              key={name}
              type="button"
              className="k-pill-lg"
              aria-pressed={position === level}
              onClick={() => {
                setLevel(position);
                setIndex(0);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="k-in" style={{ marginTop: compact ? 34 : 10 }}>
        {compact ? null : (
          <div style={{ position: "absolute", left: "50%", top: 58, translate: "-50% 0" }}>
            <div className="k-float">
              <Cut name="pulauH" width={1300} />
            </div>
          </div>
        )}
        {/* Kuncinya jenjang, jadi bendanya berdiri lagi waktu jenjangnya diganti. */}
        <div key={level} style={{ position: "relative" }}>
          {compact ? (
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "22px 3%" }}>{things}</div>
          ) : (
            <>
              {row(things.slice(0, half), 46)}
              {row(things.slice(half), 90, { marginTop: 6 })}
            </>
          )}
        </div>
        {compact ? null : <div style={{ height: 340 }} />}
        <div
          ref={board}
          className="k-card"
          data-board="1"
          aria-live="polite"
          style={{ scrollMargin: "90px 0 26px", position: "relative", boxSizing: "border-box", width: compact ? "100%" : 820, maxWidth: 820, margin: compact ? "34px auto 0" : "-250px auto 0", padding: compact ? "24px 18px 26px" : "28px 36px 32px", background: SUBJECT_PAPER[picked.id], border: "9px solid #FFFFFF", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center" }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", gap: "4px 16px" }}>
            <h3 style={{ ...TITLE, fontSize: compact ? 34 : 44 }}>{t(picked.name)}</h3>
            {picked.chapterCount ? <span style={{ fontWeight: 900, fontSize: 19 }}>{t("{chapterCount} bab", { chapterCount: picked.chapterCount })}</span> : null}
          </div>
          <p style={{ margin: 0, fontWeight: 800, fontSize: 17 }}>
            {picked.sample ? t("Contoh isi kelas {grade}", { grade: picked.sample.grade }) : t("Daftar babnya menyusul. Sambil nunggu, unggah materimu sendiri, yuk.")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 9 }}>
            {picked.sample?.titles.map((title) => (
              <span key={title} className="k-chip" lang="id">
                {title}
              </span>
            ))}
          </div>
          <Link href="/learn" style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: "#24143F", fontWeight: 900, fontSize: 18, textDecoration: "underline", textUnderlineOffset: 4 }}>
            {t("Mulai dari sini")}
          </Link>
        </div>
      </div>
    </Section>
  );
}

function Audience({ compact }: { compact: boolean }) {
  const t = useT();
  const width = compact ? 250 : 320;
  return (
    <Section id="siapa" compact={compact}>
      <PaperCloud x={-4} top="-90px" width={scale(compact, 420)} travel={scale(compact, -200)} />
      <PaperCloud x={87} top="60px" width={scale(compact, 300)} travel={scale(compact, -320)} />
      <div className="k-in">
        <div className="k-center">
          <Heading>{t("Cocok buat siapa?")}</Heading>
          <p className="k-lead">{t("Belajar sendiri bisa, bareng kelas juga bisa.")}</p>
        </div>
        <ul style={{ ...{ listStyle: "none", margin: compact ? "30px 0 0" : "46px 0 0", padding: 0, display: "flex" }, ...(compact ? { flexDirection: "column", gap: 26 } : { justifyContent: "space-between" }) }}>
          {AUDIENCE.map((item, index) => {
            const school = item.back === "sekolah";
            return (
              <li key={item.title} style={{ ...{ display: "flex", flexDirection: "column", alignItems: "center" }, ...(compact ? { alignSelf: index % 2 ? "flex-end" : "flex-start" } : { marginTop: item.drop }) }}>
                <Diorama width={width} ratio="1 / 1.12" className="k-float" style={{ flex: "none" }}>
                  <Layer z={-50} x={50} bottom={0}>
                    <Cut name={item.isle} width={width} />
                  </Layer>
                  <Layer z={-10} x={school ? 30 : 24} bottom={41}>
                    <Cut name={item.back} width={Math.trunc(width * (school ? 0.52 : 0.3))} className="k-stand" delay={index * 120} />
                  </Layer>
                  <Layer z={50} x={57} bottom={34}>
                    <Cut name={item.fox} width={Math.trunc(width * 0.6)} className="k-stand" delay={150 + index * 120} />
                  </Layer>
                  <Layer z={80} x={84} bottom={38}>
                    <Cut name={item.front} width={Math.trunc(width * (item.front === "semak" ? 0.24 : 0.14))} className="k-stand" delay={300 + index * 120} />
                  </Layer>
                </Diorama>
                <div className="k-card k-rise" style={{ padding: "16px 22px 18px", "--d": `${`${index * 120}ms`}`, marginTop: compact ? -58 : -74, position: "relative", textAlign: "center", maxWidth: 270, boxSizing: "border-box" }}>
                  <h3 style={{ ...TITLE, fontSize: compact ? 28 : 32 }}>{t(item.title)}</h3>
                  <p style={{ margin: "5px 0 0", fontWeight: 800, fontSize: 17, lineHeight: 1.3, textWrap: "balance" }}>{t(item.text)}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="k-rise" style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: compact ? 50 : 64 }}>
          <Cut name="pesawat" width={compact ? 96 : 170} />
          <p className="k-card" style={{ margin: `0 0 0 ${compact ? "-6px" : "-10px"}`, padding: "14px 24px", fontWeight: 800, fontSize: compact ? 16 : 19, lineHeight: 1.35 }}>
            {t("Sekolah di luar Indonesia? Petualangannya bisa dibuat dalam bahasa Inggris.")}
          </p>
        </div>
      </div>
    </Section>
  );
}

function Sources({ compact }: { compact: boolean }) {
  const t = useT();
  return (
    <Section id="sumber" compact={compact}>
      <PaperCloud x={-13} top="-60px" width={scale(compact, 440)} travel={scale(compact, -220)} />
      <PaperCloud x={84} top="48%" width={scale(compact, 320)} travel={scale(compact, -300)} />
      <div className="k-in">
        <div className="k-center">
          <Heading>{t("Materinya dari mana?")}</Heading>
        </div>
        <div style={{ ...{ display: "flex", marginTop: compact ? 26 : 34 }, ...(compact ? { flexDirection: "column", gap: 34 } : { gap: 30, alignItems: "flex-start" }) }}>
          {SOURCES.map((item, index) => (
            <div key={item.title} style={{ ...{ display: "flex", flexDirection: "column", alignItems: "center" }, ...(compact ? {} : { marginTop: item.drop, flex: "1 1 0" }) }}>
              <div className="k-float" style={{ animationDelay: `${`-${(index * 2.1).toFixed(1)}s`}`, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div data-g="1" style={{ position: "relative", zIndex: 1, transform: `${`rotate(calc(var(--g, 0) * ${item.tilt}deg))`}`, transformOrigin: "50% 100%" }}>
                  <Cut name={item.balloon} width={compact ? 170 : 330} className="k-rise" delay={index * 160} />
                </div>
                <div className="k-card k-rise" style={{ "--d": `${`${index * 160 + 120}ms`}`, marginTop: compact ? -16 : -30, padding: compact ? "26px 22px 20px" : "44px 28px 26px", maxWidth: 350, boxSizing: "border-box", textAlign: "center" }}>
                  <h3 style={{ ...TITLE, fontSize: compact ? 29 : 35 }}>{t(item.title)}</h3>
                  <p style={{ margin: "9px 0 0", fontWeight: 800, fontSize: 18, lineHeight: 1.38, textWrap: "balance" }}>{t(item.text)}</p>
                  {item.link ? (
                    <a href="https://buku.kemendikdasmen.go.id" target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", minHeight: 48, color: "#4A1FB8", fontWeight: 900, fontSize: 18, textDecoration: "underline", textUnderlineOffset: 4 }}>
                      {t("Buka SIBI")}
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

function Teachers({ compact }: { compact: boolean }) {
  const t = useT();
  const width = compact ? 350 : 760;
  return (
    <Section id="guru" compact={compact}>
      <PaperCloud x={-6} top="-90px" width={scale(compact, 460)} travel={scale(compact, -240)} />
      <Stars count={compact ? 14 : 34} seed={5} compact={compact} />
      <div className="k-in" style={compact ? { display: "flex", flexDirection: "column", alignItems: "center", gap: 30 } : { display: "grid", gridTemplateColumns: "minmax(0, 1fr) 760px", gap: 20, alignItems: "center" }}>
        <Pitch compact={compact} title={t("Guru yang pegang kendali")} text={t("AI menyiapkan, guru meninjau dan mengubahnya. Bagikan lewat kode kelas, lalu lihat topik mana yang perlu diulang.")}>
          <PaperLink href="/teacher">{t("Buka studio guru")}</PaperLink>
        </Pitch>
        <Diorama width={width} ratio={compact ? "1 / 1.56" : "1 / 1.02"}>
          <Layer z={-70} x={50} bottom={0}>
            <Cut name="pulauU" width={width} />
          </Layer>
          <Layer z={-20} x={compact ? 52 : 60} bottom={compact ? 38 : 42}>
            <div className="k-card" style={{ width: compact ? 290 : 470, boxSizing: "border-box", padding: compact ? "18px 18px 14px" : "28px 32px 22px", border: compact ? "6px solid #FFD23F" : "9px solid #FFD23F" }}>
              <h3 style={{ ...TITLE, fontSize: compact ? 23 : 34, textAlign: "left" }}>{t("Tinjau dulu, baru bagikan")}</h3>
              <div style={{ fontWeight: 800, fontSize: 15, margin: "3px 0 6px", textAlign: "left" }}>{t("Contoh tampilan")}</div>
              {REVIEW.map((item, index) => (
                <div key={item.name} className="k-rise" style={{ "--d": `${`${450 + index * 170}ms`}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: compact ? 50 : 60, fontSize: compact ? 15 : 19, fontWeight: 900, textAlign: "left", lineHeight: 1.2 }}>
                  <span>{t(item.name)}</span>
                  <span style={{ flex: "none", padding: "6px 13px", borderRadius: 999, background: item.ok ? "#B8F5D2" : "#FFD23F", color: item.ok ? "#0F4A30" : "#24143F", fontSize: compact ? 14 : 16 }}>{item.ok ? t("Disetujui") : t("Perlu dicek")}</span>
                </div>
              ))}
            </div>
          </Layer>
          <Layer z={90} x={17} bottom={compact ? 19 : 30}>
            <Cut name="r_ajar" width={Math.trunc(width * (compact ? 0.32 : 0.4))} className="k-stand" delay={250} />
          </Layer>
          <Layer z={60} x={compact ? 78 : 88} bottom={compact ? 25 : 36}>
            <Cut name="jamur" width={Math.trunc(width * (compact ? 0.13 : 0.09))} className="k-stand" delay={500} />
          </Layer>
        </Diorama>
      </div>
    </Section>
  );
}

/** Judul, satu kalimat, dan satu tombol di samping sebuah panggung. */
function Pitch({ compact, title, text, children }: { compact: boolean; title: string; text: string; children: ReactNode }) {
  return (
    <div style={{ ...{ display: "flex", flexDirection: "column", gap: 20 }, ...(compact ? { alignItems: "center", textAlign: "center" } : { alignItems: "flex-start" }) }}>
      <Heading style={compact ? undefined : { fontSize: "clamp(46px, 5.4vw, 88px)" }}>{title}</Heading>
      <p className="k-lead">{text}</p>
      {children}
    </div>
  );
}

function Exams({ compact }: { compact: boolean }) {
  const t = useT();
  const width = compact ? 340 : 620;
  return (
    <Section id="ujian" compact={compact} style={compact ? { paddingTop: 120, paddingBottom: 110 } : { paddingTop: 60, paddingBottom: 130 }}>
      <Stars count={compact ? 12 : 30} seed={8} compact={compact} />
      <div data-g="1" className="k-cloud" aria-hidden="true" style={{ right: compact ? "6%" : "9%", top: compact ? 20 : 40, "--px": `${`${scale(compact, -140)}px`}` }}>
        <div className="k-float">
          <Cut name="bulan" width={compact ? 84 : 190} />
        </div>
      </div>
      <div className="k-in" style={compact ? { display: "flex", flexDirection: "column", alignItems: "center", gap: 24 } : { display: "grid", gridTemplateColumns: "620px minmax(0, 1fr)", gap: 60, alignItems: "center" }}>
        <Diorama width={width} ratio="1 / .98">
          <Layer z={-60} x={50} bottom={0}>
            <Cut name="pulauT" width={width} />
          </Layer>
          <Layer z={-20} x={54} bottom={44}>
            <Cut name="kartu" width={Math.trunc(width * 0.62)} className="k-stand" style={{ rotate: "3deg" }} />
          </Layer>
          <Layer z={30} x={91} bottom={42}>
            <Cut name="pensil" width={Math.trunc(width * 0.115)} className="k-stand" delay={160} style={{ rotate: "9deg" }} />
          </Layer>
          <Layer z={80} x={22} bottom={32}>
            <Cut name="r_tulis" width={Math.trunc(width * 0.4)} className="k-stand" delay={300} />
          </Layer>
        </Diorama>
        <Pitch compact={compact} title={t("Mau langsung latihan ujian?")} text={t("Pilihan ganda, esai, timer, dan pembahasan.")}>
          <PaperLink href="/exam/setup">{t("Mulai latihan")}</PaperLink>
        </Pitch>
      </div>
    </Section>
  );
}

// Dunia yang berdiri dari layar HP: [benda, lebar, x, bottom, z, jeda].
const PHONE_WORLD: [SpriteName, number, number, number, number, number][] = [
  ["gunung", 390, 20, 36, -50, 0], ["pohon3", 140, 82, 33, -20, 120], ["sekolah", 430, 52, 29, 0, 220], ["pohon1", 160, 24, 22, 30, 320], ["cemara1", 140, 89, 20, 40, 380],
  ["bendera", 100, 70, 11, 60, 600], ["semak", 150, 82, 8, 70, 640], ["bunga", 58, 34, 8, 80, 680], ["r_lompat", 215, 51, 7, 100, 520],
];

function Anywhere({ compact }: { compact: boolean }) {
  const t = useT();
  const width = compact ? 346 : 960;
  const px = (value: number) => Math.trunc((value * width) / 960);
  return (
    <Section id="dimana" compact={compact}>
      <PaperCloud x={compact ? -12 : -4} top={compact ? "74%" : "26%"} width={scale(compact, 360)} travel={scale(compact, -260)} />
      <PaperCloud x={80} top={compact ? "3%" : "14%"} width={scale(compact, 320)} travel={scale(compact, -160)} />
      <div className="k-in k-center">
        <Heading>{t("Belajar di mana aja")}</Heading>
        <p className="k-lead">{t("Buka di HP, tablet, atau laptop. Lanjut dari pos terakhirmu.")}</p>
        <Diorama width={width} ratio="1 / .7">
          <Layer z={-60} x={50} bottom={0}>
            <div style={{ width: px(900), height: px(330), borderRadius: px(58), background: "#24143F", boxShadow: `${`0 ${px(22)}px 0 #120823, 0 ${px(70)}px ${px(70)}px -${px(20)}px rgba(40,8,70,.7)`}`, padding: px(22), boxSizing: "border-box" }}>
              <div style={{ width: "100%", height: "100%", borderRadius: px(38), overflow: "hidden", background: "linear-gradient(#5AC8FF 0 30%, #4FCB9C 30%)" }}>
                <svg aria-hidden="true" viewBox="0 0 680 214" preserveAspectRatio="none" style={{ width: "100%", height: "100%", display: "block" }}>
                  <path d="M0 60C120 20 240 60 360 44C500 26 600 60 680 30V214H0Z" fill="#6FDCA9" />
                  <path d="M340 60C300 110 420 130 340 214" fill="none" stroke="#FFF1D0" strokeWidth="26" />
                </svg>
              </div>
            </div>
          </Layer>
          {PHONE_WORLD.map(([name, size, x, bottom, z, delay]) => (
            <Layer key={name} z={px(z)} x={x} bottom={bottom}>
              <Cut name={name} width={px(size)} className="k-stand" delay={delay} />
            </Layer>
          ))}
        </Diorama>
      </div>
    </Section>
  );
}

// Benda di bukit terakhir. Yang wideOnly disembunyikan di HP supaya tidak berdesakan.
const HILL: { name: SpriteName; width: number; x: number; bottom: number; delay: number; wideOnly?: boolean; compactX?: number }[] = [
  { name: "cemara2", width: 150, x: 1, bottom: 60, delay: 0 },
  { name: "candi2", width: 230, x: 11, bottom: 70, delay: 100, wideOnly: true },
  { name: "pohon1", width: 170, x: 28, bottom: 84, delay: 200, wideOnly: true },
  { name: "rumah", width: 190, x: 65, bottom: 84, delay: 240, wideOnly: true },
  { name: "pohon3", width: 160, x: 81, bottom: 66, delay: 160, wideOnly: true },
  { name: "cemara1", width: 140, x: 91, bottom: 60, delay: 80, compactX: 74 },
  { name: "r_joget", width: 250, x: 41.5, bottom: 40, delay: 420, compactX: 29.5 },
  { name: "jamur", width: 90, x: 60.5, bottom: 34, delay: 560, compactX: 61 },
  { name: "bunga", width: 56, x: 38, bottom: 36, delay: 600, compactX: 23 },
];

function Sunrise({ compact }: { compact: boolean }) {
  const t = useT();
  return (
    <Section id="mulai" compact={compact} style={{ paddingBottom: 0 }}>
      <PaperCloud x={-15} top="-60px" width={scale(compact, 420)} travel={scale(compact, -200)} />
      <PaperCloud x={87} top="10%" width={scale(compact, 340)} travel={scale(compact, -160)} />
      <div className="k-in k-center" style={{ gap: 28, zIndex: 2 }}>
        <Heading style={{ fontSize: "clamp(50px, 8vw, 138px)", maxWidth: "8.4em" }}>{t("Pulau pertamamu sudah menunggu")}</Heading>
        <PaperLink href="/learn" tone="violet">
          {t("Mulai petualangan")}
        </PaperLink>
      </div>
      <div style={{ position: "relative", height: compact ? 300 : 520, margin: "0 calc(-1 * clamp(18px, 5vw, 90px))" }}>
        <div data-g="1" style={{ position: "absolute", left: "50%", bottom: compact ? 52 : 76, translate: "-50% 0", transform: "rotate(calc(var(--g, 0) * 40deg))" }}>
          <Cut name="matahari" width={compact ? 226 : 430} />
        </div>
        <svg aria-hidden="true" viewBox="0 0 1440 240" preserveAspectRatio="none" style={{ position: "absolute", left: 0, bottom: -1, width: "100%", height: compact ? 130 : 230, display: "block" }}>
          <path d="M0 90C260 10 460 70 720 50C980 30 1200 0 1440 80V240H0Z" fill="#1FA873" />
          <path d="M0 130C300 70 520 120 760 96C1000 72 1220 60 1440 124V240H0Z" fill="#45CF8C" />
        </svg>
        {HILL.filter((item) => !compact || !item.wideOnly).map((item) => (
          <div key={item.name} style={{ position: "absolute", left: `${`${compact ? (item.compactX ?? item.x) : item.x}%`}`, bottom: item.bottom }}>
            <Cut name={item.name} width={Math.trunc(item.width * (compact ? 0.56 : 1.25))} className="k-stand" delay={item.delay} />
          </div>
        ))}
      </div>
    </Section>
  );
}

export function LandingSections({ compact, subjects, chapterCount }: { compact: boolean; subjects: LandingSubject[][]; chapterCount: number }) {
  const t = useT();
  return (
    <>
      <Subjects compact={compact} subjects={subjects} chapterCount={chapterCount} />
      <Audience compact={compact} />
      <Section id="cara" compact={compact}>
        <PaperCloud x={80} top="-70px" width={scale(compact, 420)} travel={scale(compact, -240)} />
        <div className="k-in">
          <div className="k-center">
            <Heading>{t("20 halaman jadi 4 pos")}</Heading>
            <p className="k-lead" style={{ maxWidth: "32em" }}>
              {t("Masukkan PDF, DOCX, atau PPTX. Tiap pos satu pelajaran singkat plus latihan, dan tiap soal menunjuk ke materi asalnya.")}
            </p>
          </div>
          <LandingTrail compact={compact} />
        </div>
      </Section>
      <Sources compact={compact} />
      <Section id="coba" compact={compact}>
        <PaperCloud x={78} top="-80px" width={scale(compact, 440)} travel={scale(compact, -220)} />
        <LandingQuiz compact={compact} heading={<Heading>{t("Coba jawab satu!")}</Heading>} />
      </Section>
      <Teachers compact={compact} />
      <Exams compact={compact} />
      <Anywhere compact={compact} />
      <Sunrise compact={compact} />
    </>
  );
}
