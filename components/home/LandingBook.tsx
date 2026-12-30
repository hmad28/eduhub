"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useT } from "@/components/i18n/LocaleProvider";
import { applyReducedMotionToDocument, readLocalPreferences } from "@/components/eduhub/client-api";
import { PaperLink, TITLE } from "@/components/kertas/parts";
import { usePaperPlay } from "@/components/kertas/usePaperPlay";
import { msg } from "@/lib/i18n/translate";
import type { LandingSubject } from "@/lib/landing-subjects";
import { FIRST_STATE, StoryEngine } from "./engine";
import { LandingFooter } from "./LandingFooter";
import { LandingHeader } from "./LandingHeader";
import { LandingSections } from "./LandingSections";
import type { Book } from "./scene";

const CHAPTERS = [
  { tab: msg("Pembuka"), color: "#8B74F0", title: msg("Buka bukunya, masuk ke dunianya."), text: msg("EduHub mengubah materi sekolah jadi petualangan yang bisa kamu jelajahi, dari SD sampai SMA.") },
  { tab: msg("IPA"), color: "#38B98C", title: msg("IPA jadi hutan."), text: msg("Rantai makanan jadi gampang dibayangin waktu katak, elang, dan jamurnya ada di depanmu.") },
  { tab: msg("Sejarah"), color: "#F58A4B", title: msg("Sejarah jadi perjalanan."), text: msg("Satu bab, satu pulau. Tiap pos yang selesai bikin pulaunya makin lengkap.") },
  { tab: msg("Matematika"), color: "#54A0FF", title: msg("Matematika jadi kota."), text: msg("Kubus, tabung, dan limas berdiri tegak. Kamu lihat bentuknya dulu, baru hitung rumusnya.") },
  { tab: msg("Ulangi"), color: "#E9A6FF", title: msg("Salah? Halamannya ditambal, bukan dibuang."), text: msg("EduHub melihat topik mana yang masih goyah, lalu menawarkan misi pendek dengan soal baru. Mau diambil atau lanjut, kamu yang pilih.") },
  { tab: msg("Materimu"), color: "#FFC94D", title: msg("Sekarang giliran materimu."), text: msg("Unggah catatan atau buku pelajaranmu. EduHub menyusunnya jadi peta, penjelasan, dan latihan.") },
];

// Tiga lembar kertas yang membesar menutupi buku saat cerita selesai.
const WAVES = [
  { from: 0.26, speed: 10.5, color: "#FF5C4D", path: "M267 141Q272 150 276 160Q280 171 280 181Q280 192 275 202Q271 212 263 219Q256 227 246 232Q237 237 228 241Q219 245 211 249Q202 253 194 257Q186 261 177 264Q169 268 159 269Q150 270 141 269Q131 268 123 264Q114 261 106 257Q98 253 89 249Q81 245 72 241Q63 237 54 232Q44 227 37 219Q29 212 25 202Q20 192 20 181Q20 171 24 160Q28 150 33 141Q39 132 43 125Q48 117 51 109Q54 101 56 92Q58 83 61 74Q65 65 70 56Q76 48 84 42Q92 36 101 32Q111 29 121 28Q130 27 140 26Q150 26 160 26Q170 27 179 28Q189 29 199 32Q208 36 216 42Q224 48 230 56Q235 65 239 74Q242 83 244 92Q246 101 249 109Q252 117 257 125Q261 132 267 141Z" },
  { from: 0.37, speed: 11.5, color: "#FFD03F", path: "M282 139Q280 150 276 160Q272 169 268 178Q263 187 259 195Q255 204 251 212Q247 220 241 228Q236 236 228 241Q220 247 212 250Q203 254 194 255Q185 257 176 259Q167 260 159 263Q150 266 140 269Q131 272 120 274Q109 276 98 275Q87 274 78 268Q68 262 63 253Q57 243 54 233Q51 222 51 211Q50 201 49 192Q48 183 45 175Q43 167 39 158Q36 150 33 141Q31 131 31 121Q31 111 35 102Q38 93 44 85Q49 77 56 70Q63 63 70 56Q77 50 85 43Q92 36 101 31Q109 25 119 22Q129 19 140 20Q150 22 159 26Q169 31 177 38Q184 44 191 50Q198 56 205 61Q212 65 220 68Q229 71 239 75Q249 78 258 84Q267 90 274 99Q280 108 282 118Q284 129 282 139Z" },
  { from: 0.48, speed: 14, color: "#45BBFF", path: "M272 140Q273 150 272 160Q271 169 268 178Q264 187 258 195Q252 202 246 209Q240 215 234 222Q228 228 223 236Q218 243 212 252Q206 260 199 268Q191 276 181 281Q172 286 161 287Q150 287 140 283Q130 279 121 272Q112 266 105 259Q98 252 92 246Q85 240 78 235Q71 229 63 224Q56 219 49 212Q42 205 38 196Q33 188 31 178Q29 169 29 160Q29 150 30 141Q30 131 31 121Q32 112 33 102Q35 91 39 82Q42 72 49 64Q56 56 65 51Q74 46 85 44Q95 43 105 43Q116 44 124 45Q133 45 142 44Q150 43 159 40Q168 38 178 36Q188 34 198 34Q209 34 219 38Q228 42 236 50Q243 57 248 66Q253 75 256 85Q260 94 263 103Q265 112 268 122Q270 131 272 140Z" },
];

const COMPACT = "(max-width: 1099px)";
const watchCompact = (notify: () => void) => {
  const query = matchMedia(COMPACT);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

type Device = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** HP yang memorinya kecil atau sedang hemat data cukup melihat gambar diamnya. */
function prefersStills(): boolean {
  const device = navigator as Device;
  return Boolean(device.connection?.saveData) || (device.deviceMemory ?? 8) <= 2;
}

export function LandingBook({ subjects, chapterCount, startCompact }: { subjects: LandingSubject[][]; chapterCount: number; startCompact: boolean }) {
  const compact = useSyncExternalStore(watchCompact, () => matchMedia(COMPACT).matches, () => startCompact);
  // Susunan laptop dan HP berbeda, jadi pengukurannya dimulai dari awal waktu berganti.
  return <Story key={String(compact)} compact={compact} subjects={subjects} chapterCount={chapterCount} />;
}

function Story({ compact, subjects, chapterCount }: { compact: boolean; subjects: LandingSubject[][]; chapterCount: number }) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<StoryEngine>(null);
  const [story, setStory] = useState(FIRST_STATE);
  const [scene, setScene] = useState<"loading" | "ready" | "stills">("loading");
  const { say, bubble } = usePaperPlay(root, "-28%");

  useEffect(() => {
    if (!root.current || !canvas.current) return;
    const board = canvas.current;
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
    const running = new StoryEngine(root.current, setStory);
    engine.current = running;
    let book: Book | undefined;
    let gone = false;
    const fail = () => {
      if (!gone) setScene("stills");
    };
    const small = innerWidth < 768 ? "-sm" : "";
    const start = prefersStills()
      ? Promise.reject(new Error("stills"))
      : import("./scene").then(({ openBook }) => {
          if (gone) return;
          book = openBook({
            kanvas: board,
            kalem: running.calm,
            gambar: {
              atlas: `/kertas/scene-atlas${small}.webp`,
              halaman: `/kertas/scene-pages${small}.webp`,
              emas: "/kertas/scene-gold.webp",
              sampul: "/kertas/scene-cover.webp",
              materi: "/kertas/scene-material.webp",
              wajah: `/kertas/faces${small}.webp`,
            },
            siap: () => setScene("ready"),
            gagal: fail,
            sapa: (name, x, y) => {
              const box = board.getBoundingClientRect();
              say.current(name, box.left + x, box.top + y);
            },
          });
          running.attach(book);
        });
    start.catch(fail);
    return () => {
      gone = true;
      running.destroy();
      book?.selesai();
      engine.current = null;
    };
  }, [say]);

  return (
    <div ref={root} id="atas" className="eh krt krt-raw" style={{ fontSize: 16, fontWeight: 700, lineHeight: "normal", color: "#FFFFFF", background: "#2B1C74", fontFeatureSettings: "normal" }}>
      <a href="#pelajaran" className="sr-only focus:not-sr-only focus:!fixed focus:!left-4 focus:!top-4 focus:!z-50 focus:!rounded-full focus:!bg-white focus:!px-5 focus:!py-3 focus:!font-black focus:!text-[#24143F]">
        {t("Lewati cerita")}
      </a>
      <LandingHeader compact={compact} solid={story.solid} dark={story.current === 5 || story.solid} />
      {bubble}
      <div data-story="1" style={{ position: "relative", height: "1103vh" }}>
        <div data-stage="1" data-leaving={story.leaving ? "1" : "0"} style={{ position: "sticky", top: 0, height: "100lvh", overflow: "hidden" }}>
          <canvas
            ref={canvas}
            role="img"
            aria-label={t("Buku pop-up raksasa. Dunianya berdiri dari halaman kertas: sekolah, hutan, candi, dan kota bangun ruang, bersama rubah EduHub.")}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", visibility: scene === "stills" ? "hidden" : undefined }}
          />
          {scene === "stills" ? (
            <div aria-hidden="true">
              {CHAPTERS.map((chapter, index) => (
                <Image key={chapter.tab} src={`/kertas/chapter-${index}${compact ? "-sm" : ""}.webp`} alt="" fill unoptimized className="object-cover transition-opacity duration-300" style={{ opacity: story.current === index ? 1 : 0 }} />
              ))}
            </div>
          ) : null}
          <div aria-hidden="true">
            {WAVES.map((wave) => (
              <svg key={wave.color} className="k-wave" viewBox="0 0 300 300" style={{ "--a": wave.from, "--b": wave.speed }}>
                <path d={wave.path} fill="#5A2408" opacity=".22" transform="translate(-3 -2) scale(1.03)" />
                <path d={wave.path} fill={wave.color} />
              </svg>
            ))}
          </div>
          {CHAPTERS.map((chapter, index) => (
            <section key={chapter.tab} className="k-chapter" data-on={story.shown === index ? "1" : "0"} aria-label={t(chapter.tab)} style={{ color: index === 5 ? "#2A1A4A" : "#FFFFFF" }}>
              <ChapterTitle index={index}>{t(chapter.title)}</ChapterTitle>
              <p className="k-chapter-text" style={{ margin: 0, maxWidth: index === 4 ? "40em" : "46em" }}>
                {t(chapter.text)}
              </p>
              {index === 0 ? (
                <div className="k-chapter-actions">
                  <PaperLink href="/learn" size={60} style={{ background: "#FFC94D", color: "#2A1A4A", padding: "0 30px", fontSize: 19 }}>
                    {t("Mulai petualangan")}
                  </PaperLink>
                  <button type="button" className="k-btn" onClick={() => engine.current?.goTo(1)} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 60, padding: "0 26px", boxSizing: "border-box", borderRadius: 999, border: "2.5px solid #FFFFFF", background: "transparent", color: "#FFFFFF", fontWeight: 900, fontSize: 19, cursor: "pointer" }}>
                    {t("Lihat isinya")}
                  </button>
                </div>
              ) : null}
              {index === 5 ? (
                <div className="k-chapter-actions">
                  <PaperLink href="/learn/new" size={60} style={{ background: "#4A1FB8", color: "#FFFFFF", padding: "0 30px", fontSize: 19 }}>
                    {t("Unggah materi")}
                  </PaperLink>
                  <PaperLink href="/learn" size={60} style={{ background: "#FFFFFF", color: "#2A1A4A", padding: "0 30px", fontSize: 19 }}>
                    {t("Coba tanpa akun")}
                  </PaperLink>
                </div>
              ) : null}
            </section>
          ))}
          <nav className="k-tabs" aria-label={t("Lompat ke bab")} style={{ bottom: "calc(100lvh - 100dvh)" }}>
            {CHAPTERS.map((chapter, index) => (
              <button key={chapter.tab} type="button" className="k-tab" onClick={() => engine.current?.goTo(index)} aria-current={story.current === index ? "true" : undefined} style={{ "--c": chapter.color }}>
                <span>{t(chapter.tab)}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
      <main style={{ overflowX: "clip", position: "relative", zIndex: 2, marginTop: "-80vh" }}>
        <LandingSections compact={compact} subjects={subjects} chapterCount={chapterCount} />
        <LandingFooter compact={compact} />
      </main>
    </div>
  );
}

function ChapterTitle({ index, children }: { index: number; children: string }) {
  const Tag = index ? "h2" : "h1";
  const size = index === 0 ? "clamp(40px, 5.6vw, 112px)" : index === 4 ? "clamp(38px, 4.6vw, 92px)" : "clamp(38px, 6.4vw, 128px)";
  return <Tag style={{ ...TITLE, lineHeight: 1.02, letterSpacing: "-0.015em", fontSize: size }}>{children}</Tag>;
}
