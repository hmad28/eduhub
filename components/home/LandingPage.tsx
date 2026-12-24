import Image from "next/image";
import Link from "next/link";
import { Check, CircleAlert } from "lucide-react";
import { Logo } from "@/components/eduhub/Logo";
import { Art, Cloud, Fox, SubjectIcon } from "@/components/eduhub/ui";
import { LandingHeader } from "./LandingHeader";
import { LandingQuiz } from "./LandingQuiz";
import { Parallax, Reveal } from "./ScrollMotion";

const SUBJECTS = [
  ["matematika", "Matematika", "#E2DBFF"],
  ["ipa", "IPA", "#D6F5E1"],
  ["ips", "IPS", "#FFEFC9"],
  ["bahasa-indonesia", "Bahasa Indonesia", "#FFDDE3"],
  ["bahasa-inggris", "Bahasa Inggris", "#D3EDFF"],
  ["fisika", "Fisika", "#E2DBFF"],
  ["biologi", "Biologi", "#D6F5E1"],
  ["kimia", "Kimia", "#FFDDE3"],
  ["sejarah", "Sejarah", "#FFEFC9"],
  ["geografi", "Geografi", "#D3EDFF"],
  ["ekonomi", "Ekonomi", "#D5F5F0"],
] as const;

const REVIEW = [
  { name: "Komponen ekosistem", ok: true },
  { name: "Produsen dan fotosintesis", ok: true },
  { name: "Aliran rantai makanan", ok: false },
  { name: "Pengurai dan keseimbangan", ok: true },
];

const SCHOOL_BITS = [
  { src: "cube-math", className: "left-[4%] top-[12%] w-[clamp(56px,9vw,120px)]", y: [90, -90], rotate: [-12, 14] },
  { src: "globe", className: "right-[5%] top-[8%] w-[clamp(60px,9vw,124px)]", y: [130, -110], rotate: [10, -10] },
  { src: "star", className: "left-[20%] bottom-[16%] w-[clamp(40px,6vw,84px)] max-md:hidden", y: [70, -120], rotate: [-20, 30] },
  { src: "flask", className: "right-[19%] bottom-[14%] w-[clamp(44px,7vw,92px)] max-md:hidden", y: [120, -70], rotate: [14, -12] },
  { src: "pencil", className: "left-[8%] bottom-[7%] w-[clamp(20px,2.8vw,38px)]", y: [60, -140], rotate: [28, 8] },
  { src: "ruler", className: "right-[4%] bottom-[8%] w-[clamp(52px,8vw,108px)]", y: [80, -100], rotate: [-8, 16] },
] as const;

const FOOTER = [
  {
    title: "Belajar",
    links: [
      { href: "/learn", label: "Semua mapel" },
      { href: "/learn/library", label: "Pustaka" },
      { href: "/exam/setup", label: "UjianKu klasik" },
    ],
  },
  {
    title: "Kenalan",
    links: [
      { href: "#cara", label: "Cara kerja" },
      { href: "#coba", label: "Coba soal" },
      { href: "#pemulihan", label: "Misi pemulihan" },
    ],
  },
  {
    title: "Untuk guru",
    links: [
      { href: "#guru", label: "Tinjau materi" },
      { href: "/teacher", label: "Studio guru" },
    ],
  },
];

function Wave({ color, className }: { color: string; className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className={`block h-[clamp(34px,6vw,86px)] w-full ${className}`}>
      <path d="M0 46C200 4 420 0 680 34S1200 84 1440 30V90H0Z" fill={color} />
    </svg>
  );
}

export function LandingPage() {
  const heading = "eh-title text-[clamp(38px,5.6vw,68px)] !leading-[1.02]";
  const body = "mt-4 max-w-[30em] text-[clamp(18px,1.6vw,21px)] text-[#4A4C66]";
  return (
    <div className="eh overflow-x-clip bg-white">
      <div id="atas" className="bg-[#C4E7FF] pt-3 md:pt-5">
        <LandingHeader />
        <main id="isi">
          <section className="relative mx-auto grid max-w-[1200px] items-center gap-x-8 gap-y-6 px-5 pb-6 pt-12 md:px-6 lg:grid-cols-[1fr_1.12fr] lg:pt-14">
            <Cloud className="left-[2%] top-6 w-32" />
            <Cloud className="right-[34%] top-2 w-28 max-lg:hidden" delay={4} />
            <Cloud className="right-0 top-[58%] w-40" delay={7} />
            <Cloud className="bottom-2 left-[38%] w-44 max-lg:hidden" delay={10} />
            <div className="relative">
              <h1 className="eh-title text-[clamp(44px,6.1vw,76px)] !leading-[.98]">Ubah catatanmu jadi petualangan belajar.</h1>
              <p className="mt-5 max-w-[27em] text-[clamp(18px,1.7vw,21px)] text-[#34355A]">
                Unggah materi atau pilih topik. EduHub menyusunnya jadi pulau berisi pelajaran singkat, latihan, dan satu tantangan akhir.
              </p>
              <div className="mt-7 flex flex-wrap gap-4">
                <Link href="/learn" className="eh-btn eh-btn-primary eh-btn-lg max-sm:w-full">
                  Mulai petualangan
                </Link>
                <a href="#coba" className="eh-btn eh-btn-white eh-btn-lg max-sm:w-full">
                  Coba satu soal
                </a>
              </div>
            </div>
            <Parallax y={[0, 60]} className="relative mx-auto w-full max-w-[640px]">
              <div className="eh-float relative">
                <Art src="landing/hero" alt="Pulau belajar dengan gunung, jalan setapak, dan rubah penjelajah" priority />
                <div className="eh-hop absolute left-[12.5%] top-[43%] w-[17.5%]">
                  <Fox />
                </div>
              </div>
            </Parallax>
          </section>
          <Wave color="#fff" className="-mb-px" />
        </main>
      </div>

      <section aria-label="Mata pelajaran" className="eh-railbox overflow-hidden py-9">
        <div className="eh-rail flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex">
              {SUBJECTS.map(([id, name, tint]) => (
                <li key={id} className="mr-4 flex min-h-[76px] items-center gap-3.5 whitespace-nowrap rounded-3xl pl-3.5 pr-7 text-xl font-black" style={{ background: tint }}>
                  <span className="grid h-[54px] w-[54px] place-items-center rounded-2xl bg-white">
                    <SubjectIcon id={id} size={36} />
                  </span>
                  {name}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>

      <section id="cara" className="mx-auto grid max-w-[1120px] scroll-mt-28 items-center gap-10 px-5 py-[clamp(56px,9vw,120px)] md:px-6 lg:grid-cols-2">
        <Reveal>
          <h2 className={`${heading} text-[#6346D9]`}>Dari 20 halaman jadi 4 pos singkat</h2>
          <p className={body}>Masukkan PDF, DOCX, atau PPTX. Tiap pos berisi satu pelajaran singkat dan latihannya, dan setiap soal menunjuk ke bagian materi asalnya.</p>
        </Reveal>
        <Parallax y={[50, -40]}>
          <Art src="landing/trail" />
        </Parallax>
      </section>

      <section id="coba" className="mx-auto grid max-w-[1120px] scroll-mt-28 items-center gap-10 px-5 py-[clamp(48px,8vw,110px)] md:px-6 lg:grid-cols-[.85fr_1fr]">
        <Reveal>
          <h2 className={`${heading} text-[#167A4B]`}>Coba jawab. Salah juga nggak apa-apa.</h2>
          <p className={body}>Tiap jawaban langsung ada penjelasannya. Nggak ada nyawa yang habis dan nggak ada pos yang terkunci.</p>
        </Reveal>
        <Reveal delay={0.1} className="flex justify-center lg:justify-end">
          <LandingQuiz />
        </Reveal>
      </section>

      <Wave color="#FFC94D" className="-mb-px" />
      <section id="pemulihan" className="scroll-mt-20 bg-[#FFC94D]">
        <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-5 py-[clamp(48px,7vw,96px)] md:px-6 lg:grid-cols-2">
          <Reveal>
            <h2 className={heading}>Sering keliru? Ada misi pemulihannya.</h2>
            <p className={`${body} !text-[#3D3216]`}>
              EduHub melihat topik mana yang masih goyah dari jawabanmu, lalu menawarkan misi pendek dengan soal baru. Mau diambil atau lanjut, kamu yang pilih.
            </p>
          </Reveal>
          <Parallax y={[70, -40]} className="mx-auto w-full max-w-[470px]">
            <div className="eh-float relative pt-[12%]">
              <Art src="landing/recovery" />
              <div className="eh-hop absolute left-[37%] top-0 w-[29%]">
                <Fox mood="encourage" />
              </div>
            </div>
          </Parallax>
        </div>
        <Wave color="#24243A" className="-mb-px" />
      </section>

      <section id="guru" className="scroll-mt-20 bg-[#24243A] text-white">
        <div className="mx-auto grid max-w-[1120px] items-center gap-10 px-5 py-[clamp(48px,7vw,96px)] md:px-6 lg:grid-cols-2">
          <Reveal>
            <h2 className={heading}>Guru yang menentukan, AI yang menyiapkan</h2>
            <p className={`${body} !text-[#D6D7E8]`}>
              Tinjau dan ubah tiap aktivitas sebelum terbit. Bagikan lewat kode kelas, lalu lihat topik mana yang perlu diulang bareng.
            </p>
            <Link href="/teacher" className="mt-7 inline-flex min-h-[54px] items-center rounded-[17px] border-[2.5px] border-white px-7 text-lg font-black hover:bg-white hover:text-[#24243A]">
              Buka studio guru
            </Link>
          </Reveal>
          <Parallax y={[60, -30]} rotate={[2.5, -1.5]}>
            <div className="rounded-[28px] bg-white px-5 py-6 text-[#24243A] sm:px-8">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="eh-title text-[25px]">Tinjau sebelum dibagikan</h3>
                <span className="text-base text-[#4A4C66]">Contoh tampilan</span>
              </div>
              <ul>
                {REVIEW.map((item) => (
                  <li key={item.name} className="flex items-center gap-3.5 border-t-2 border-[#ECEDF5] py-3.5">
                    <span className={`grid h-8 w-8 flex-none place-items-center rounded-full ${item.ok ? "bg-[#D6F5E1] text-[#167A4B]" : "bg-[#FFF1D8] text-[#8B530C]"}`}>
                      {item.ok ? <Check aria-hidden="true" className="h-5 w-5" strokeWidth={4} /> : <CircleAlert aria-hidden="true" className="h-5 w-5" strokeWidth={3} />}
                    </span>
                    <span className="flex-1 font-extrabold">{item.name}</span>
                    <span className={`text-base font-black ${item.ok ? "text-[#167A4B]" : "text-[#8B530C]"}`}>{item.ok ? "Disetujui" : "Perlu dicek"}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Parallax>
        </div>
      </section>

      <section className="mx-auto max-w-[1120px] px-5 pt-[clamp(56px,8vw,110px)] md:px-6">
        <Reveal className="flex flex-col items-center gap-x-10 gap-y-5 rounded-[32px] bg-[#EEE9FF] px-6 py-9 text-center md:flex-row md:px-11 md:text-left">
          <div className="w-[150px] flex-none">
            <Art src="paper" />
          </div>
          <div className="flex-1">
            <h2 className="eh-title text-[clamp(30px,3.6vw,42px)]">Mau langsung latihan ujian?</h2>
            <p className="mt-1.5 text-[#3A3B57]">Mode UjianKu klasik masih ada: pilihan ganda, esai, timer, dan pembahasan.</p>
          </div>
          <Link href="/exam/setup" className="eh-btn eh-btn-white eh-btn-lg">
            Buka UjianKu
          </Link>
        </Reveal>
      </section>

      <section className="relative overflow-clip px-5 py-[clamp(64px,10vw,140px)] text-center">
        {SCHOOL_BITS.map((item) => (
          <Parallax key={item.src} className={`absolute ${item.className}`} y={[...item.y]} rotate={[...item.rotate]}>
            <Art src={`landing/${item.src}`} />
          </Parallax>
        ))}
        <Reveal className="relative mx-auto flex max-w-[620px] flex-col items-center">
          <h2 className={heading}>Belajar di mana aja</h2>
          <p className={body}>Buka di HP, tablet, atau laptop. Tinggal masuk, lanjut dari pos terakhirmu.</p>
          <Image src="/eduhub/landing/phone.svg" alt="" width={270} height={480} unoptimized className="mt-9 h-auto w-[min(250px,58vw)]" />
        </Reveal>
      </section>

      <section className="relative overflow-clip bg-[#8E78EC] pt-[clamp(64px,8vw,110px)] text-center text-white">
        <Reveal className="relative z-[2] flex flex-col items-center px-5">
          <div className="w-[clamp(130px,16vw,190px)]">
            <Fox mood="celebrate" />
          </div>
          <h2 className="eh-title mt-3 max-w-[12em] text-[clamp(42px,6.6vw,80px)] !leading-none text-[#24243A]">Pulau pertamamu sudah menunggu</h2>
          <Link href="/learn" className="eh-btn eh-btn-gold eh-btn-lg mt-8">
            Mulai petualangan
          </Link>
        </Reveal>
        <Art src="landing/mountains" className="relative -mb-px -mt-[4%] min-h-[180px] object-cover object-top" />
      </section>

      <footer className="bg-[#4F33BD] text-white">
        <Art src="landing/forest" className="-mb-px min-h-[70px] object-cover object-bottom" />
        <div className="bg-[#30207A]">
          <div className="mx-auto grid max-w-[1120px] grid-cols-2 gap-x-6 gap-y-9 px-5 pb-10 pt-8 md:grid-cols-[1.6fr_1fr_1fr_1fr] md:px-6">
            <div className="col-span-2 md:col-span-1">
              <Logo size={42} tone="onDark" />
              <p className="mt-3 max-w-[17em] text-[#DDD6FF]">Setiap pelajaran adalah petualangan baru. Untuk SD, SMP, dan SMA.</p>
            </div>
            {FOOTER.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <h3 className="eh-title mb-1 text-[21px]">{column.title}</h3>
                <ul>
                  {column.links.map((item) => (
                    <li key={item.label}>
                      <Link href={item.href} className="inline-flex min-h-11 items-center text-[#DDD6FF] underline-offset-4 hover:text-white hover:underline">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
          <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-5 pb-7 text-[#DDD6FF] md:px-6">
            <span>© 2026 EduHub</span>
            <a href="#atas" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Kembali ke atas
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
