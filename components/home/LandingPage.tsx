import Image from "next/image";
import Link from "next/link";
import { BookOpenCheck, Check, CircleAlert, FileText, PenLine, type LucideIcon } from "lucide-react";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { getT } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";
import { Logo } from "@/components/eduhub/Logo";
import { Art, Cloud, Fox, FoxShow, SubjectIcon, type FoxMood } from "@/components/eduhub/ui";
import { LandingHeader } from "./LandingHeader";
import { LandingQuiz } from "./LandingQuiz";
import { LandingTrail } from "./LandingTrail";
import { Burst } from "@/components/eduhub/Confetti";
import { Reveal } from "@/components/eduhub/Reveal";
import { Parallax } from "./Parallax";

const SIBI_URL = "https://buku.kemendikdasmen.go.id";

const SUBJECTS = [
  ["matematika", msg("Matematika"), "#E6DFFF"],
  ["ipa", msg("IPA"), "#D3F5E1"],
  ["ips", msg("IPS"), "#FFEFCF"],
  ["bahasa-indonesia", msg("Bahasa Indonesia"), "#FFE1E6"],
  ["bahasa-inggris", msg("Bahasa Inggris"), "#DDF1FF"],
  ["fisika", msg("Fisika"), "#E6DFFF"],
  ["biologi", msg("Biologi"), "#D3F5E1"],
  ["kimia", msg("Kimia"), "#FFE1E6"],
  ["sejarah", msg("Sejarah"), "#FFEFCF"],
  ["geografi", msg("Geografi"), "#DDF1FF"],
  ["ekonomi", msg("Ekonomi"), "#E6DFFF"],
] as const;

const AUDIENCE: { mood: FoxMood; tint: string; title: string; grades: string; text: string }[] = [
  { mood: "jump", tint: "#D3F5E1", title: msg("Murid SD"), grades: msg("Kelas 1 sampai 6"), text: msg("Pelajarannya pendek, lalu langsung main soal.") },
  { mood: "explore", tint: "#DDF1FF", title: msg("Murid SMP"), grades: msg("Kelas 7 sampai 9"), text: msg("Ulang bab yang belum nyantol sebelum ulangan.") },
  { mood: "write", tint: "#FFE1E6", title: msg("Murid SMA"), grades: msg("Kelas 10 sampai 12"), text: msg("Dari Fisika sampai Sosiologi, plus latihan ujian pakai timer.") },
  { mood: "teach", tint: "#FFEFCF", title: msg("Guru"), grades: msg("Semua jenjang"), text: msg("Ubah materimu jadi tugas, lalu lihat topik yang perlu diulang.") },
];

const SOURCES: { icon: LucideIcon; tint: string; ink: string; title: string; text: string; link?: boolean }[] = [
  {
    icon: FileText,
    tint: "#FFE1E6",
    ink: "#96203A",
    title: msg("Materimu sendiri"),
    text: msg("Catatan, buku, atau slide yang kamu unggah jadi bahan utamanya. Tiap soal menunjuk ke bagian asalnya."),
  },
  {
    icon: BookOpenCheck,
    tint: "#D3F5E1",
    ink: "#0F5A37",
    title: msg("Buku resmi Kemendikdasmen"),
    text: msg("Daftar mapel dan bab kelas 1 sampai 12 mengikuti buku pelajaran di SIBI, situs buku milik Kemendikdasmen."),
    link: true,
  },
  {
    icon: PenLine,
    tint: "#E6DFFF",
    ink: "#4830A9",
    title: msg("Ditulis AI, dicek lagi"),
    text: msg("Gemini menulis pelajaran dan soalnya, lalu tiap kunci jawaban diperiksa ulang. AI masih bisa salah, jadi soal bisa dilaporkan dan guru meninjau dulu sebelum membagikan."),
  },
];

const REVIEW = [
  { name: msg("Komponen ekosistem"), ok: true },
  { name: msg("Produsen dan fotosintesis"), ok: true },
  { name: msg("Aliran rantai makanan"), ok: false },
  { name: msg("Pengurai dan keseimbangan"), ok: true },
];

// Benda sekolah yang melayang di sekitar HP. `far` disembunyikan di layar kecil.
const SCHOOL_BITS = [
  { src: "cube-math", at: "left-[4%] top-[8%] w-[clamp(62px,10vw,120px)]", tilt: -10, speed: 0.34, turn: 0.05 },
  { src: "pencil", at: "left-[15%] top-[45%] w-[clamp(34px,4.6vw,62px)]", tilt: 28, speed: -0.22, turn: -0.09, far: true },
  { src: "globe", at: "left-[3%] top-[73%] w-[clamp(66px,9.6vw,130px)]", tilt: -8, speed: 0.5, turn: 0.03 },
  { src: "star", at: "left-[27%] top-[74%] w-[clamp(36px,5.4vw,70px)]", tilt: 14, speed: 0.16, turn: 0.14, far: true },
  { src: "flask", at: "right-[4%] top-[17%] w-[clamp(60px,8.8vw,114px)]", tilt: 14, speed: -0.3, turn: 0.06, far: true },
  { src: "cube-aa", at: "right-[14%] top-[47%] w-[clamp(60px,8.6vw,108px)]", tilt: 9, speed: 0.42, turn: -0.05, far: true },
  { src: "ruler", at: "right-[4%] top-[78%] w-[clamp(70px,10.6vw,142px)]", tilt: -12, speed: 0.12, turn: -0.07 },
  { src: "star", at: "right-[29%] top-[76%] w-[clamp(26px,3.6vw,48px)]", tilt: -12, speed: -0.4, turn: 0.2, far: true },
] as const;

// Benda yang mengelilingi rubah di penutup. `x` dalam piksel layar besar, setengahnya di HP.
const ORBIT = [
  { src: "star", x: -190, top: "4%", width: 58 },
  { src: "mini-globe", x: 190, top: "0%", width: 72 },
  { src: "mini-book", x: -170, top: "58%", width: 72 },
  { src: "mini-flask", x: 180, top: "56%", width: 66 },
  { src: "cube-ask", x: -290, top: "34%", width: 62 },
  { src: "star", x: 290, top: "40%", width: 40 },
] as const;

const PHONE_STOPS = [
  { x: 86, y: 380, top: "#3CCB82", side: "#167A4B", mark: "M76 380l7 7 14-13", filled: false },
  { x: 166, y: 326, top: "#3CCB82", side: "#167A4B", mark: "M156 326l7 7 14-13", filled: false },
  { x: 92, y: 248, top: "#8E78EC", side: "#4830A9", mark: "M87 240l14 8-14 8z", filled: true },
  { x: 158, y: 134, top: "#F8B83E", side: "#B97908", mark: "M158 124l4 7 8 1-6 6 2 8-8-4-8 4 2-8-6-6 8-1z", filled: true },
];

const FOOTER = [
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
      { href: "#siapa", label: msg("Cocok buat siapa") },
      { href: "#cara", label: msg("Cara kerja") },
      { href: "#sumber", label: msg("Sumber materi") },
      { href: "#pemulihan", label: msg("Misi pemulihan") },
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

const HEADING = "eh-title text-[clamp(36px,4.4vw,54px)] !leading-[1.04]";
const LEAD = "max-w-[28em] text-[18px] text-[#4A4C66] md:text-[20px]";
const COPY = "flex min-w-0 flex-col items-center gap-3 text-center md:gap-[18px] lg:items-start lg:text-left";
const SPLIT = "mx-auto grid max-w-[1120px] items-center gap-x-20 gap-y-8 px-5 md:gap-y-12 md:px-6 lg:grid-cols-2";

/** Gelombang pembatas. Digambar di tepi atas bagian baru, memakai warna bagian sebelumnya. */
function Wave({ color }: { color: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute inset-x-0 -top-px h-[60px] w-full">
      <path d="M0 0H1440V40C1280 90 1120 84 960 44S640 0 480 42 160 88 0 40Z" fill={color} />
    </svg>
  );
}

/** HP dengan peta belajar. Jalurnya tergambar dulu, lalu pos-posnya muncul satu per satu. */
function Phone() {
  return (
    <svg
      viewBox="4 0 258 472"
      aria-hidden="true"
      className="block h-auto w-full -rotate-[7deg] overflow-visible"
      fill="none"
      stroke="#24243A"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect x="26" y="16" width="230" height="450" rx="40" fill="#4830A9" />
      <rect x="10" y="6" width="230" height="450" rx="40" fill="#24243A" />
      <rect x="22" y="18" width="206" height="426" rx="30" fill="#CDEBFF" />
      <rect x="38" y="42" width="174" height="44" rx="13" fill="#6346D9" />
      <path d="M54 70h140" stroke="#4830A9" strokeWidth="9" />
      <path d="M54 70h84" stroke="#F8B83E" strokeWidth="9" />
      <path className="eh-draw" style={{ animationDelay: ".5s" }} pathLength={1} d="M86 380C190 372 188 310 126 292S70 220 142 196 184 150 158 134" stroke="#fff" strokeWidth="15" />
      {PHONE_STOPS.map((stop, index) => (
        <g key={stop.y} className="eh-part" style={{ animationDelay: `${0.5 + index * 0.25}s` }}>
          <ellipse cx={stop.x} cy={stop.y + 9} rx="29" ry="20" fill={stop.side} />
          <ellipse cx={stop.x} cy={stop.y} rx="29" ry="20" fill={stop.top} />
          <path d={stop.mark} stroke="#fff" strokeWidth={stop.filled ? 2 : 6} fill={stop.filled ? "#fff" : "none"} />
        </g>
      ))}
    </svg>
  );
}

export async function LandingPage() {
  const t = await getT();
  return (
    <div className="eh overflow-x-clip bg-white text-[18px]">
      <LandingHeader />
      <div id="atas" className="relative bg-[#C4E7FF] pt-[76px] md:pt-[88px]">
        <main id="isi" className="relative">
          <Cloud className="left-[6%] top-4 w-24 md:left-[7%] md:top-10 md:w-32" />
          <Cloud className="right-[26%] top-0 w-20 md:right-[50%] md:w-24" delay={4} />
          <section className="relative mx-auto flex max-w-[1160px] flex-col items-center gap-x-12 gap-y-5 px-5 pb-24 pt-6 md:px-6 lg:flex-row lg:pb-[140px] lg:pt-[76px]">
            <div className="order-1 flex w-full flex-col items-center gap-4 text-center md:gap-[22px] lg:-order-1 lg:flex-[1_1_470px] lg:items-start lg:text-left">
              <Reveal now>
                <h1 className="eh-title text-[clamp(42px,5.8vw,72px)] !leading-none tracking-[-.015em]">{t("Ubah catatanmu jadi petualangan belajar.")}</h1>
              </Reveal>
              <Reveal now delay={0.11}>
                <p className="max-w-[26em] text-[18px] text-[#34355A] md:text-[20px]">
                  {t("Unggah materi atau pilih topik. EduHub menyusunnya jadi pulau berisi pelajaran singkat, latihan, dan satu tantangan akhir.")}
                </p>
              </Reveal>
              <Reveal now delay={0.22} className="flex w-full flex-wrap justify-center gap-4 pt-1.5 lg:justify-start">
                <Link href="/learn" className="eh-btn eh-btn-primary eh-btn-lg max-sm:w-full">
                  {t("Mulai petualangan")}
                </Link>
                <a href="#coba" className="eh-btn eh-btn-white eh-btn-lg max-sm:w-full">
                  {t("Coba satu soal")}
                </a>
              </Reveal>
              <Reveal now delay={0.3}>
                <p className="-mt-1 text-[17px] font-extrabold text-[#34355A]">{t("Langsung coba, nggak perlu akun.")}</p>
              </Reveal>
            </div>
            <div className="relative w-full max-w-[430px] lg:max-w-none lg:flex-[1_1_520px]">
              <Cloud className="right-[-4%] top-[55%] w-28" delay={7} />
              <Reveal now from="rise" delay={0.15}>
                <div className="eh-bob relative">
                  <Art src="landing/hero" alt={t("Pulau belajar dengan gunung, jalan setapak, dan rubah penjelajah")} priority />
                  <div className="absolute left-[13.5%] top-[43.5%] w-[19%]">
                    <Reveal now from="drop" delay={1}>
                      <FoxShow moods={["idle", "look", "jump", "explore", "dance"]} />
                    </Reveal>
                  </div>
                </div>
              </Reveal>
              <Cloud className="bottom-[2%] left-[2%] w-24 md:w-36" delay={2} />
              <Cloud className="-bottom-[4%] right-[4%] w-28 md:w-44" delay={10} />
            </div>
          </section>
        </main>
        <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-[60px] w-full">
          <path d="M0 90H1440V50C1280 0 1120 6 960 46S640 90 480 48 160 2 0 50Z" fill="#fff" />
        </svg>
      </div>

      <section data-scene aria-label={t("Mata pelajaran")} className="eh-railbox overflow-hidden pb-6 pt-8 md:pt-10">
        <Reveal from="right">
          <div className="eh-rail flex w-max">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex">
                {SUBJECTS.map(([id, name, tint]) => (
                  <li
                    key={id}
                    className="eh-up eh-chip mr-4 flex h-16 items-center gap-3.5 whitespace-nowrap rounded-[20px] pl-2.5 pr-5 text-[17px] font-black md:h-[76px] md:rounded-3xl md:pl-3 md:pr-[26px] md:text-[19px]"
                    style={{ background: tint }}
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-white md:h-[54px] md:w-[54px] md:rounded-[17px]">
                      <SubjectIcon id={id} size={36} />
                    </span>
                    {t(name)}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </Reveal>
      </section>

      <section data-scene id="siapa" className="mx-auto max-w-[1120px] scroll-mt-28 px-5 pt-[76px] md:px-6 lg:pt-[110px]">
        <Reveal className="mx-auto flex max-w-[720px] flex-col items-center gap-3 text-center md:gap-4">
          <h2 className={HEADING}>{t("Cocok buat siapa?")}</h2>
          <p className={LEAD}>{t("Buat siapa pun yang mau paham pelajaran sekolah. Belajar sendiri bisa, bareng kelas juga bisa.")}</p>
        </Reveal>
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 md:mt-14 lg:grid-cols-4 lg:gap-x-6">
          {AUDIENCE.map((item, index) => (
            <li key={item.title}>
              <Reveal delay={index * 0.08} className="eh-wiggle flex flex-col items-center text-center">
                <div className="flex w-full max-w-[230px] justify-center rounded-t-[115px] rounded-b-[28px] pb-3 pt-9 md:pt-12" style={{ background: item.tint }}>
                  <div className="w-[62%]">
                    <Fox mood={item.mood} />
                  </div>
                </div>
                <h3 className="eh-title mt-4 text-[25px] md:text-[28px]">{t(item.title)}</h3>
                <p className="font-extrabold text-[#4830A9]">{t(item.grades)}</p>
                <p className="mt-1 text-[17px] leading-snug text-[#4A4C66]">{t(item.text)}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mx-auto mt-10 max-w-[36em] text-center text-[#4A4C66]">
          {t("Sekolahmu di luar Indonesia? Unggah materimu sendiri atau tulis topiknya. Petualangannya bisa dibuat dalam bahasa Inggris.")}
        </p>
      </section>

      <section data-scene id="cara" className={`${SPLIT} scroll-mt-28 py-[76px] lg:py-[140px]`}>
        <Reveal from="left" className={COPY}>
          <h2 className={`${HEADING} text-[#6346D9]`}>{t("Dari 20 halaman jadi 4 pos singkat")}</h2>
          <p className={LEAD}>{t("Masukkan PDF, DOCX, atau PPTX. Tiap pos berisi satu pelajaran singkat dan latihannya, dan setiap soal menunjuk ke bagian materi asalnya.")}</p>
        </Reveal>
        <Reveal from="still">
          <LandingTrail />
        </Reveal>
      </section>

      <section data-scene id="sumber" className="relative scroll-mt-20 bg-[#F4F1FF]">
        <Wave color="#fff" />
        <div className="mx-auto grid max-w-[1080px] items-center gap-x-16 gap-y-10 px-5 pb-[84px] pt-[112px] md:px-6 lg:grid-cols-[.8fr_1fr] lg:pb-[120px] lg:pt-[150px]">
          <Reveal from="left" className={COPY}>
            <h2 className={HEADING}>{t("Materinya dari mana?")}</h2>
            <p className={LEAD}>{t("Dari materi yang kamu kasih dan daftar bab buku resmi. AI yang menyusunnya jadi pelajaran dan soal.")}</p>
            <div className="mt-2 w-[clamp(150px,20vw,230px)]">
              <Fox mood="read" />
            </div>
          </Reveal>
          <ol className="flex flex-col">
            {SOURCES.map((item, index) => (
              <li key={item.title} className="border-t-2 border-[#DCD4FB] py-6 first:border-t-0 first:pt-0 last:pb-0">
                <Reveal from="right" delay={index * 0.1} className="eh-wiggle flex gap-4 md:gap-5">
                  <span className="grid h-14 w-14 flex-none place-items-center rounded-[18px] border-[2.5px] border-[#24243A]" style={{ background: item.tint, color: item.ink }}>
                    <item.icon aria-hidden="true" className="h-7 w-7" strokeWidth={2.6} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="eh-title text-[25px]">{t(item.title)}</h3>
                    <p className="mt-1 text-[#3A3B57]">{t(item.text)}</p>
                    {item.link ? (
                      <a href={SIBI_URL} target="_blank" rel="noopener noreferrer" className="eh-link inline-flex min-h-11 items-center">
                        {t("Buka SIBI Kemendikdasmen")}
                      </a>
                    ) : null}
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section data-scene id="coba" className="relative scroll-mt-16">
        <Wave color="#F4F1FF" />
        <div className="mx-auto grid max-w-[1080px] items-center gap-x-20 gap-y-8 px-5 pb-[84px] pt-[112px] md:px-6 lg:grid-cols-[.8fr_1fr] lg:pb-[140px] lg:pt-[140px]">
          <Reveal from="left" className={COPY}>
            <h2 className={`${HEADING} text-[#167A4B]`}>{t("Coba jawab. Salah juga nggak apa-apa.")}</h2>
            <p className={LEAD}>{t("Tiap jawaban langsung ada penjelasannya. Nggak ada nyawa yang habis dan nggak ada pos yang terkunci.")}</p>
          </Reveal>
          <Reveal delay={0.1} className="flex justify-center">
            <LandingQuiz />
          </Reveal>
        </div>
      </section>

      <section data-scene id="pemulihan" className="relative scroll-mt-10 bg-[#FFC94D]">
        <Wave color="#fff" />
        <div className="mx-auto grid max-w-[1080px] items-center gap-x-[72px] gap-y-8 px-5 pb-[104px] pt-[112px] md:px-6 lg:grid-cols-2 lg:pb-[140px] lg:pt-[150px]">
          <Reveal from="left" className={COPY}>
            <h2 className="eh-title text-[clamp(38px,5vw,62px)] !leading-none">{t("Sering keliru? Ada misi pemulihannya.")}</h2>
            <p className={`${LEAD} !text-[#3D3216]`}>
              {t("EduHub melihat topik mana yang masih goyah dari jawabanmu, lalu menawarkan misi pendek dengan soal baru. Mau diambil atau lanjut, kamu yang pilih.")}
            </p>
          </Reveal>
          <Parallax speed={0.12} className="mx-auto w-full max-w-[460px]">
            <Reveal from="rise" delay={0.1}>
              <div className="eh-bob relative">
                <Art src="landing/recovery" />
                <div className="absolute left-[35.5%] top-[-1%] w-[29%]">
                  <Reveal from="drop" delay={0.7}>
                    <div className="eh-hop">
                      <Fox />
                    </div>
                  </Reveal>
                </div>
              </div>
            </Reveal>
          </Parallax>
        </div>
      </section>

      <section data-scene id="guru" className="relative scroll-mt-10 bg-[#24243A] text-white">
        <Wave color="#FFC94D" />
        <div className="mx-auto grid max-w-[1080px] items-center gap-x-20 gap-y-8 px-5 pb-[76px] pt-[112px] md:px-6 lg:grid-cols-[.86fr_1fr] lg:pb-[110px] lg:pt-[140px]">
          <Reveal from="left" className={COPY}>
            <h2 className={HEADING}>{t("Guru yang menentukan, AI yang menyiapkan")}</h2>
            <p className={`${LEAD} !text-[#D3D4E6]`}>{t("Tinjau dan ubah tiap aktivitas sebelum terbit. Bagikan lewat kode kelas, lalu lihat topik mana yang perlu diulang bareng.")}</p>
            <Link href="/teacher" className="eh-up mt-2 inline-flex min-h-14 items-center rounded-2xl border-[2.5px] border-white px-7 text-[19px] font-black hover:bg-white hover:text-[#24243A]">
              {t("Buka studio guru")}
            </Link>
          </Reveal>
          <Reveal from="right" delay={0.08} className="relative pt-[84px]">
            <div className="absolute right-6 top-0 w-[116px]">
              <Fox mood="teach" />
            </div>
            <div className="relative rounded-3xl bg-white px-5 py-6 text-[#24243A] sm:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-2.5">
                <h3 className="eh-title text-[25px]">{t("Tinjau sebelum dibagikan")}</h3>
                <span className="text-base text-[#5A5D75]">{t("Contoh tampilan")}</span>
              </div>
              <ul>
                {REVIEW.map((item, index) => (
                  <li key={item.name} className="eh-wiggle flex items-center gap-3.5 border-t-2 border-[#E7E8F2] py-[13px]">
                    <Reveal from="pop" delay={0.7 + index * 0.26}>
                      <span className={`grid h-[30px] w-[30px] place-items-center rounded-[10px] ${item.ok ? "bg-[#E5F8EB] text-[#167A4B]" : "bg-[#FFF1D8] text-[#8B530C]"}`}>
                        {item.ok ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={4} /> : <CircleAlert aria-hidden="true" className="h-5 w-5" strokeWidth={3} />}
                      </span>
                    </Reveal>
                    <span className="min-w-0 flex-1">{t(item.name)}</span>
                    <span className={`text-base font-extrabold ${item.ok ? "text-[#167A4B]" : "text-[#8B530C]"}`}>{item.ok ? t("Disetujui") : t("Perlu dicek")}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      <section data-scene className="mx-auto flex max-w-[1080px] flex-col items-center gap-x-10 gap-y-4 px-5 py-16 text-center md:flex-row md:px-6 md:py-[88px] md:text-left">
        <Reveal from="pop" className="eh-wiggle w-[104px] flex-none">
          <Art src="icon-book" />
        </Reveal>
        <div className="min-w-0 flex-1">
          <h2 className="eh-title text-[36px]">{t("Mau langsung latihan ujian?")}</h2>
          <p className="mt-1.5 text-[19px] text-[#4A4C66]">{t("Latihan ujian dengan pilihan ganda, esai, timer, dan pembahasan.")}</p>
        </div>
        <Link href="/exam/setup" className="eh-btn eh-btn-white eh-btn-lg max-md:w-full">
          {t("Mulai latihan")}
        </Link>
      </section>

      <section data-scene className="relative overflow-hidden bg-[#D6F0FF]">
        <Wave color="#fff" />
        <div aria-hidden="true" className="absolute inset-0">
          {SCHOOL_BITS.map((item, index) => (
            <Parallax key={`${item.src}-${index}`} className={`absolute ${item.at} ${"far" in item ? "max-md:hidden" : ""}`} speed={item.speed} turn={item.turn}>
              <div className="eh-hang" style={{ animationDelay: `-${index * 0.7}s` }}>
                <Art src={`landing/${item.src}`} className={`rotate-[var(--tilt)]`} style={{ "--tilt": `${item.tilt}deg` }} />
              </div>
            </Parallax>
          ))}
        </div>
        <div className="relative mx-auto flex max-w-[700px] flex-col items-center px-6 pb-[130px] pt-[150px] text-center">
          <Reveal className="flex flex-col items-center gap-[18px]">
            <h2 className="eh-title text-[clamp(42px,6vw,76px)] !leading-none">{t("Belajar di mana aja")}</h2>
            <p className="max-w-[22em] text-[20px] text-[#3A3B57]">{t("Buka di HP, tablet, atau laptop. Tinggal masuk, lanjut dari pos terakhirmu.")}</p>
          </Reveal>
          <Parallax speed={0.08}>
            <Reveal from="rise" delay={0.15} className="eh-wiggle mt-14 w-[min(300px,62vw)]">
              <Phone />
            </Reveal>
          </Parallax>
        </div>
      </section>

      <section data-scene className="relative overflow-hidden bg-[#6346D9] text-white">
        <Image src="/eduhub/landing/mountains.svg" alt="" width={1440} height={620} unoptimized className="absolute inset-0 h-full w-full object-cover object-bottom" />
        <div className="relative mx-auto flex max-w-[900px] flex-col items-center gap-7 px-5 pb-[84px] pt-[92px] text-center md:px-6 md:pb-[90px] md:pt-[120px]">
          <Reveal className="flex w-full flex-col items-center gap-7">
            <h2 className="eh-title text-[clamp(42px,6vw,76px)] !leading-none">{t("Pulau pertamamu sudah menunggu")}</h2>
            <Link href="/learn" className="eh-btn eh-btn-gold eh-btn-lg max-sm:w-full">
              {t("Mulai petualangan")}
            </Link>
          </Reveal>
          <div className="relative mt-10 w-[210px] [--k:.5] md:[--k:1]">
            {ORBIT.map((item, index) => (
              <div key={`${item.src}-${index}`} aria-hidden="true" className="absolute -translate-x-1/2" style={{ left: `calc(50% + ${item.x}px * var(--k))`, top: item.top, width: item.width }}>
                <Reveal from="pop" delay={0.7 + index * 0.11}>
                  <div className="eh-hang" style={{ animationDuration: `${3 + index * 0.35}s`, animationDelay: `-${index * 0.7}s` }}>
                    <Art src={`landing/${item.src}`} />
                  </div>
                </Reveal>
              </div>
            ))}
            <Burst />
            <Reveal from="drop" delay={0.25} className="relative">
              <FoxShow moods={["celebrate", "dance", "jump"]} />
            </Reveal>
          </div>
        </div>
      </section>

      <footer data-scene className="relative bg-[#2E1F78] text-white">
        <Image
          src="/eduhub/landing/forest.svg"
          alt=""
          width={1440}
          height={180}
          unoptimized
          className="absolute bottom-full left-1/2 -mb-px h-auto w-full min-w-[1100px] max-w-none -translate-x-1/2"
        />
        <div className="absolute right-5 top-[-118px] w-[104px] md:right-[13%] md:top-[-146px] md:w-[128px]">
          <Reveal from="drop" delay={0.2}>
            <Fox mood="resting" />
          </Reveal>
        </div>
        <div className="relative mx-auto grid max-w-[1120px] grid-cols-2 gap-x-5 gap-y-8 px-5 pb-11 pt-11 md:grid-cols-[1.9fr_1fr_1fr_1fr] md:gap-x-10 md:px-6 md:pt-14">
          <div className="col-span-2 flex flex-col items-start gap-[18px] md:col-span-1">
            <Logo size={54} tone="onDark" />
            <p className="max-w-[20em] text-[19px] text-[#DDD6FF]">{t("Setiap pelajaran adalah petualangan baru. Untuk SD, SMP, dan SMA.")}</p>
            <LanguageSwitch full dark />
          </div>
          {FOOTER.map((column) => (
            <nav key={column.title} aria-label={t(column.title)}>
              <h3 className="eh-title mb-1.5 text-[21px] text-[#FFD98A]">{t(column.title)}</h3>
              <ul>
                {column.links.map((item) => (
                  <li key={item.label}>
                    <Link href={item.href} className="inline-flex min-h-11 items-center text-[17px] text-white transition-[translate,color] hover:translate-x-1 hover:text-[#FFD98A]">
                      {t(item.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mx-auto max-w-[1120px] px-5 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t-2 border-[#4B35A8] pt-3 text-base text-[#C9BEFF]">
            <span>© 2026 EduHub</span>
            <div className="flex flex-wrap items-center gap-x-6">
              <Link href="/privacy" className="inline-flex min-h-11 items-center font-extrabold text-white hover:text-[#FFD98A]">
                {t("Kebijakan privasi")}
              </Link>
              <Link href="/terms" className="inline-flex min-h-11 items-center font-extrabold text-white hover:text-[#FFD98A]">
                {t("Syarat pakai")}
              </Link>
            </div>
            <a href="#atas" className="inline-flex min-h-11 items-center font-extrabold text-white hover:text-[#FFD98A]">
              {t("Kembali ke atas")}
            </a>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="eh-title mt-[18px] flex h-[clamp(84px,19vw,250px)] select-none justify-center overflow-hidden text-[clamp(120px,30vw,400px)] !leading-[.92] !tracking-[-.04em] text-[#3D2B95]"
        >
          EduHub
        </div>
      </footer>
    </div>
  );
}
