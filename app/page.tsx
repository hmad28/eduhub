import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Compass,
  FileText,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { EduMascot } from "@/components/eduhub/EduMascot";
import { WorldCard } from "@/components/eduhub/WorldCard";

export const metadata: Metadata = {
  title: "EduHub — Setiap Pelajaran Adalah Petualangan Baru",
  description:
    "Platform belajar interaktif untuk siswa SD, SMP, dan SMA di berbagai mata pelajaran. Susun rute belajar dari materi pelajaran, berlatih bertahap, atau gunakan mode UjianKu klasik.",
};

const LEARNING_STEPS = [
  {
    step: "1",
    title: "Pilih topik atau unggah materi",
    description:
      "Mulai dari topik mata pelajaran atau catatan berformat PDF, DOCX, dan PPTX sesuai kebutuhan belajarmu.",
    icon: FileText,
    tone: "bg-[var(--eduhub-unit-indigo-soft)] text-[var(--eduhub-unit-indigo)]",
  },
  {
    step: "2",
    title: "Pelajari lewat pos ringkas",
    description:
      "Materi dibagi menjadi pos-pos pendek yang mudah dibaca di layar ponsel maupun komputer.",
    icon: BookOpen,
    tone: "bg-[var(--eduhub-unit-emerald-soft)] text-[var(--eduhub-unit-emerald)]",
  },
  {
    step: "3",
    title: "Latihan dengan umpan balik jelas",
    description:
      "Kerjakan latihan rendah risiko dan baca pembahasan ramah untuk memahami bagian yang masih keliru.",
    icon: Compass,
    tone: "bg-[var(--eduhub-unit-sky-soft)] text-[var(--eduhub-unit-sky)]",
  },
  {
    step: "4",
    title: "Uji pemahaman di akhir rute",
    description:
      "Lanjutkan ke tantangan akhir atau latihan UjianKu klasik untuk mengevaluasi kesiapan belajarmu.",
    icon: ClipboardCheck,
    tone: "bg-[var(--eduhub-unit-amber-soft)] text-[var(--eduhub-unit-amber)]",
  },
] as const;

const PREVIEW_STOPS = [
  {
    src: "/eduhub/icon-book.svg",
    label: "Pos 1: Konsep Dasar",
    note: "Bacaan singkat & contoh",
  },
  {
    src: "/eduhub/icon-flag.svg",
    label: "Pos 2: Latihan Terarah",
    note: "Umpan balik langsung",
  },
  {
    src: "/eduhub/icon-medal.svg",
    label: "Pos 3: Tantangan Akhir",
    note: "Evaluasi pemahaman",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[var(--eduhub-bg)] text-[var(--eduhub-text)]">
      {/* Header Navigasi */}
      <header className="sticky top-0 z-20 border-b border-[var(--eduhub-border)] bg-[var(--eduhub-surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[14px] pr-2 text-lg font-extrabold text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
          >
            <Image
              src="/eduhub/icon-compass.svg"
              alt=""
              width={32}
              height={32}
              unoptimized
              aria-hidden="true"
              className="h-8 w-8 shrink-0"
            />
            <span className="font-display">EduHub</span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="flex flex-wrap items-center gap-2 sm:gap-3"
          >
            <Link
              href="#alur-belajar"
              className="hidden min-h-[44px] items-center rounded-[14px] px-3 text-sm font-semibold text-[var(--eduhub-muted)] transition-colors hover:text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 sm:inline-flex"
            >
              Alur Belajar
            </Link>
            <Link
              href="#mode-belajar"
              className="hidden min-h-[44px] items-center rounded-[14px] px-3 text-sm font-semibold text-[var(--eduhub-muted)] transition-colors hover:text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 sm:inline-flex"
            >
              Mode Belajar
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-4 text-sm font-semibold text-[var(--eduhub-text)] transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              Masuk
            </Link>
            <Link
              href="/learn"
              className="eduhub-tactile-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] bg-[var(--eduhub-primary)] px-4 text-sm font-semibold text-white shadow-[0_4px_0_var(--eduhub-primary-pressed)] transition-[background-color,box-shadow,transform,translate] duration-150 hover:bg-[#583CC8] active:translate-y-[2px] active:shadow-[0_2px_0_var(--eduhub-primary-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              Mulai Belajar
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-[1200px] px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <span className="inline-flex items-center rounded-full bg-[var(--eduhub-primary-soft)] px-3.5 py-1 text-xs font-bold uppercase tracking-wide text-[var(--eduhub-primary-pressed)]">
                Untuk Semua Mapel SD, SMP &amp; SMA
              </span>

              <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-[var(--eduhub-text)] sm:text-5xl">
                Setiap pelajaran adalah petualangan baru.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--eduhub-muted)] sm:text-lg">
                EduHub membantu siswa Matematika, IPA, IPS, Bahasa, Sejarah, dan
                mata pelajaran lainnya memahami materi langkah demi langkah
                melalui rute belajar interaktif. Mode latihan UjianKu klasik
                tetap tersedia kapan saja.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/learn"
                  className="eduhub-tactile-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] bg-[var(--eduhub-primary)] px-6 py-3 text-base font-semibold text-white shadow-[0_4px_0_var(--eduhub-primary-pressed)] transition-[background-color,box-shadow,transform,translate] duration-150 hover:bg-[#583CC8] active:translate-y-[2px] active:shadow-[0_2px_0_var(--eduhub-primary-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eduhub-bg)]"
                >
                  <span>Mulai Belajar</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>

                <Link
                  href="/exam/setup"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-6 py-3 text-base font-semibold text-[var(--eduhub-text)] transition-colors duration-150 hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eduhub-bg)]"
                >
                  <span>Latihan UjianKu Klasik</span>
                </Link>
              </div>

              <p className="mt-4 text-sm text-[var(--eduhub-muted)]">
                Guru atau pembimbing?{" "}
                <Link
                  href="/login"
                  className="inline-flex min-h-[44px] items-center font-semibold text-[var(--eduhub-primary-pressed)] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
                >
                  Masuk ke akun EduHub
                </Link>{" "}
                untuk menyiapkan rute belajar bersama kelas.
              </p>
            </div>

            {/* Pratinjau Jalur Belajar Universal (Ilustrasi Contoh) */}
            <div className="min-w-0 lg:col-span-6">
              <div className="rounded-[24px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--eduhub-muted)]">
                      Contoh alur rute belajar
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-[var(--eduhub-text)]">
                      Satu rute untuk semua mata pelajaran
                    </h2>
                  </div>
                  <EduMascot mood="encourage" size="md" decorative />
                </div>

                <div className="mt-4 overflow-hidden rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] p-4">
                  <Image
                    src="/eduhub/path-ribbon.svg"
                    alt="Ilustrasi jalur belajar bertahap EduHub"
                    width={320}
                    height={120}
                    unoptimized
                    className="h-auto w-full"
                  />
                </div>

                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {PREVIEW_STOPS.map((stop) => (
                    <li
                      key={stop.label}
                      className="flex items-start gap-2.5 rounded-[14px] border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] p-3 sm:flex-col sm:items-start"
                    >
                      <Image
                        src={stop.src}
                        alt=""
                        width={36}
                        height={36}
                        unoptimized
                        aria-hidden="true"
                        className="h-9 w-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--eduhub-text)]">
                          {stop.label}
                        </p>
                        <p className="text-xs text-[var(--eduhub-muted)]">
                          {stop.note}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Alur Belajar 4 Langkah */}
        <section
          id="alur-belajar"
          className="scroll-mt-24 border-y border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] py-14 sm:py-16"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-extrabold text-[var(--eduhub-text)] sm:text-4xl">
                Alur belajar yang jelas dan ringan
              </h2>
              <p className="mt-2 text-base leading-relaxed text-[var(--eduhub-muted)]">
                Dirancang agar siswa tetap fokus memahami konsep tanpa tekanan
                berlebih.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {LEARNING_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.step}
                    className="rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${item.tone}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-display text-sm font-bold text-[var(--eduhub-muted)]">
                        Langkah {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-bold text-[var(--eduhub-text)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--eduhub-muted)]">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mode Belajar & Pintu Masuk Guru */}
        <section
          id="mode-belajar"
          className="mx-auto max-w-[1200px] scroll-mt-24 px-4 py-14 sm:px-6 sm:py-16"
        >
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold text-[var(--eduhub-text)] sm:text-4xl">
              Pilih cara belajar yang paling cocok
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[var(--eduhub-muted)]">
              Kamu dapat belajar mandiri, berlatih soal gaya ujian melalui
              UjianKu klasik, atau menggunakan ruang kelas bersama guru.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            <WorldCard
              title="Ruang Belajar Mandiri"
              description="Contoh kartu dunia belajar. Kelola preferensi belajar, pustaka materi pribadi, dan kesiapan petualanganmu di satu tempat."
              context="personal"
              contextLabel="Mandiri"
              accent="indigo"
              completedNodes={0}
              totalNodes={4}
              href="/learn"
              ctaLabel="Buka Ruang Belajar"
            />

            <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)]">
              <div
                className="h-1.5 w-full bg-[var(--eduhub-unit-emerald)]"
                aria-hidden="true"
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-emerald-soft)] text-[var(--eduhub-unit-emerald)]"
                  >
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--eduhub-unit-emerald-soft)] px-3 py-1 text-xs font-semibold text-[var(--eduhub-unit-emerald)]">
                    Tersedia Sekarang
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--eduhub-text)]">
                  Latihan UjianKu Klasik
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--eduhub-muted)]">
                  Pilih jenjang, kelas, dan mata pelajaran untuk mengerjakan
                  latihan ujian pilihan ganda dan esai lengkap dengan
                  pembahasan.
                </p>
                <div className="mt-auto pt-5">
                  <Link
                    href="/exam/setup"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--eduhub-text)] transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
                  >
                    <span>Mulai Latihan Klasik</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>

            <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)]">
              <div
                className="h-1.5 w-full bg-[var(--eduhub-unit-amber)]"
                aria-hidden="true"
              />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-amber-soft)] text-[var(--eduhub-unit-amber)]"
                  >
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[var(--eduhub-unit-amber-soft)] px-3 py-1 text-xs font-semibold text-[var(--eduhub-unit-amber)]">
                    Untuk Guru
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--eduhub-text)]">
                  Mode Kelas &amp; Tinjauan Guru
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--eduhub-muted)]">
                  Rute belajar kelas wajib ditinjau guru sebelum diterbitkan ke
                  siswa. Studio kelas dan gabung kode sedang disiapkan pada
                  tahap pengembangan berikutnya.
                </p>
                <div className="mt-auto pt-5">
                  <Link
                    href="/login"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--eduhub-text)] transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
                  >
                    <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Masuk Akun</span>
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Catatan Transparansi AI & Privasi */}
        <section className="mx-auto max-w-[1200px] px-4 pb-16 sm:px-6">
          <div className="flex flex-col gap-4 rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:flex-row sm:items-start sm:p-6">
            <div
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-sky-soft)] text-[var(--eduhub-unit-sky)]"
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[var(--eduhub-text)]">
                Transparansi AI dan privasi belajar
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--eduhub-muted)]">
                Draft materi dan soal bantuan AI dapat mengandung kekeliruan
                sehingga perlu ditinjau kembali dan tidak digunakan sebagai
                nilai rapor resmi. Materi pribadi hanya dapat diakses oleh
                pemilik akun. Hindari mengunggah dokumen berisi data pribadi
                sensitif.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-[var(--eduhub-muted)]">
            EduHub &middot; Petualangan belajar universal &amp; latihan UjianKu klasik.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
            <Link
              href="/learn"
              className="inline-flex min-h-[44px] items-center text-[var(--eduhub-text)] hover:text-[var(--eduhub-primary-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              Ruang Belajar
            </Link>
            <Link
              href="/exam/setup"
              className="inline-flex min-h-[44px] items-center text-[var(--eduhub-text)] hover:text-[var(--eduhub-primary-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              Latihan UjianKu
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center text-[var(--eduhub-text)] hover:text-[var(--eduhub-primary-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              Dashboard Klasik
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[44px] items-center text-[var(--eduhub-text)] hover:text-[var(--eduhub-primary-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              Daftar Akun
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
