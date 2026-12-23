"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  History,
  Settings2,
  Users,
} from "lucide-react";
import { EduMascot } from "@/components/eduhub/EduMascot";
import { RewardPill } from "@/components/eduhub/RewardPill";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/eduhub/StateCards";
import {
  fetchMaterialsList,
  fetchRewardsSummary,
  type FetchResult,
} from "@/components/eduhub/client-api";
import type { MaterialListItem, RewardsSummaryDTO } from "@/types/eduhub";

interface LearnLoadState {
  loading: boolean;
  rewards: FetchResult<RewardsSummaryDTO> | null;
  materials: FetchResult<MaterialListItem[]> | null;
}

const INITIAL_STATE: LearnLoadState = {
  loading: true,
  rewards: null,
  materials: null,
};

/**
 * Interactive learner home backed by real /api/materials and /api/me/rewards contracts.
 */
export function LearnHomeClient() {
  const { data: session } = useSession();
  const router = useRouter();
  const [state, setState] = useState<LearnLoadState>(INITIAL_STATE);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setState((prev) => ({ ...prev, loading: true }));
    const [rewardsResult, materialsResult] = await Promise.all([
      fetchRewardsSummary(signal),
      fetchMaterialsList(signal),
    ]);

    if (signal?.aborted) return;

    setState({
      loading: false,
      rewards: rewardsResult,
      materials: materialsResult,
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadData(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadData]);

  const rawName = session?.user?.name?.trim() ?? "";
  const firstName = rawName ? rawName.split(/\s+/)[0] : "Penjelajah";

  const xpValue = state.rewards?.status === "ready" ? state.rewards.data.totalXp : 0;
  const streakValue =
    state.rewards?.status === "ready" ? state.rewards.data.currentStreakDays : 0;
  const activeToday =
    state.rewards?.status === "ready" ? state.rewards.data.activeToday : false;
  const rewardsUnavailable = state.rewards?.status === "unavailable";
  const rewardsError =
    state.rewards?.status === "error" ? state.rewards.message : null;
  const materialsError =
    state.materials?.status === "error" ? state.materials.message : null;
  const materialCount =
    state.materials?.status === "ready" ? state.materials.data.length : 0;

  return (
    <div className="space-y-8">
      {/* Header Sapaan & Ringkasan Hadiah */}
      <section className="rounded-[24px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <EduMascot
              mood="idle"
              size="sm"
              decorative
              className="hidden sm:inline-block"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-[var(--eduhub-muted)]">
                Ruang Belajar
              </p>
              <h1 className="mt-1 font-display text-2xl font-extrabold text-[var(--eduhub-text)] sm:text-3xl">
                Halo, {firstName}
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-[var(--eduhub-muted)] sm:text-base">
                Siap melanjutkan belajarmu hari ini? Pilih latihan atau kelola
                materi pribadimu di bawah.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <RewardPill kind="xp" value={xpValue} label="Total XP belajar" />
            <RewardPill
              kind="streak"
              value={streakValue}
              activeToday={activeToday}
              label="Rangkaian hari belajar"
            />
          </div>
        </div>

        {rewardsUnavailable ? (
          <p className="mt-4 rounded-[12px] border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] px-3.5 py-2.5 text-sm text-[var(--eduhub-muted)]">
            {state.rewards?.status === "unavailable"
              ? state.rewards.message
              : null}{" "}
            Angka 0 di atas adalah nilai awal sebelum data server tersedia.
          </p>
        ) : null}
      </section>

      {/* Lanjutkan Petualangan */}
      <section aria-labelledby="heading-petualangan" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="heading-petualangan"
            className="font-display text-xl font-bold text-[var(--eduhub-text)] sm:text-2xl"
          >
            Lanjutkan Petualangan
          </h2>
          <Link
            href="/settings#pustaka-materi"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] px-2 text-sm font-semibold text-[var(--eduhub-primary-pressed)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
          >
            <span>Pustaka Materi</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        {state.loading ? (
          <LoadingStateCard
            title="Memuat ringkasan ruang belajar..."
            description="Mengambil informasi materi dan progres belajarmu."
            rows={3}
          />
        ) : rewardsError && materialsError ? (
          <ErrorStateCard
            title="Belum berhasil memuat data belajar"
            message={`${rewardsError} ${materialsError}`}
            onRetry={() => {
              void loadData();
            }}
          />
        ) : (
          <div className="space-y-4">
            {rewardsError ? (
              <ErrorStateCard
                title="Ringkasan XP dan streak belum tersedia"
                message={rewardsError}
                onRetry={() => {
                  void loadData();
                }}
              />
            ) : null}

            {materialsError ? (
              <ErrorStateCard
                title="Daftar materi pribadi belum berhasil dimuat"
                message={materialsError}
                onRetry={() => {
                  void loadData();
                }}
              />
            ) : null}

            <EmptyStateCard
              mood="idle"
              title="Belum ada petualangan aktif"
              description="Alur pembuatan dunia belajar AI sedang disiapkan dan akan segera hadir. Sambil menunggu, kamu bisa mengelola materi pribadi atau langsung berlatih dengan UjianKu klasik."
              actionLabel="Mulai Latihan UjianKu"
              onAction={() => {
                router.push("/exam/setup");
              }}
            />

            {state.materials?.status === "ready" && materialCount > 0 ? (
              <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-primary-soft)] text-[var(--eduhub-primary)]"
                  >
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-base font-bold text-[var(--eduhub-text)]">
                      {materialCount} materi pribadi tersimpan
                    </p>
                    <p className="text-sm text-[var(--eduhub-muted)]">
                      Tinjau atau hapus dokumen belajarmu melalui halaman
                      Pengaturan.
                    </p>
                  </div>
                </div>
                <Link
                  href="/settings#pustaka-materi"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[14px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-4 py-2 text-sm font-semibold text-[var(--eduhub-text)] transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
                >
                  <span>Kelola Materi</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {/* Dunia Kelas */}
      <section
        id="ruang-kelas"
        aria-labelledby="heading-ruang-kelas"
        className="scroll-mt-24 space-y-4"
      >
        <h2
          id="heading-ruang-kelas"
          className="font-display text-xl font-bold text-[var(--eduhub-text)] sm:text-2xl"
        >
          Ruang Kelas
        </h2>

        <div className="flex flex-col gap-4 rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-amber-soft)] text-[var(--eduhub-unit-amber)]"
            >
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-[var(--eduhub-text)]">
                Belum tergabung ke kelas
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--eduhub-muted)]">
                Fitur gabung kelas dengan kode undangan dan daftar petualangan
                kiriman guru sedang disiapkan dan akan segera hadir.
              </p>
            </div>
          </div>

          <Link
            href="/settings"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[14px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-4 py-2 text-sm font-semibold text-[var(--eduhub-text)] transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
          >
            <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Atur Profil</span>
          </Link>
        </div>
      </section>

      {/* Latihan Cepat UjianKu Klasik */}
      <section aria-labelledby="heading-latihan-klasik" className="space-y-4">
        <h2
          id="heading-latihan-klasik"
          className="font-display text-xl font-bold text-[var(--eduhub-text)] sm:text-2xl"
        >
          Latihan Cepat &middot; UjianKu Klasik
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/exam/setup"
            className="group flex min-h-[44px] items-start gap-4 rounded-[18px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] p-5 transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-emerald-soft)] text-[var(--eduhub-unit-emerald)]"
            >
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base font-bold text-[var(--eduhub-text)] group-hover:text-[var(--eduhub-primary-pressed)]">
                Buat Latihan Ujian Baru
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-[var(--eduhub-muted)]">
                Pilih jenjang, kelas, dan mata pelajaran atau unggah materi
                untuk berlatih pilihan ganda dan esai.
              </span>
            </span>
          </Link>

          <Link
            href="/dashboard"
            className="group flex min-h-[44px] items-start gap-4 rounded-[18px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] p-5 transition-colors hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-sky-soft)] text-[var(--eduhub-unit-sky)]"
            >
              <History className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base font-bold text-[var(--eduhub-text)] group-hover:text-[var(--eduhub-primary-pressed)]">
                Lihat Riwayat UjianKu
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-[var(--eduhub-muted)]">
                Pantau skor ujian sebelumnya dan ulangi pembahasan dari mode
                klasik.
              </span>
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
