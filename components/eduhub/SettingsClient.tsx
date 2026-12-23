"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Camera,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useUploadThing } from "@/lib/storage/client";
import { cn } from "@/lib/utils";
import { AdventureButton } from "@/components/eduhub/AdventureButton";
import {
  EmptyStateCard,
  ErrorStateCard,
  LoadingStateCard,
} from "@/components/eduhub/StateCards";
import {
  DEFAULT_PREFERENCES,
  applyReducedMotionToDocument,
  deleteMaterialById,
  fetchMaterialsList,
  fetchUserPreferences,
  readLocalPreferences,
  saveUserPreferences,
  type FetchResult,
} from "@/components/eduhub/client-api";
import type { MaterialListItem, UserPreferencesDTO } from "@/types/eduhub";

const TIMEZONE_OPTIONS = [
  { value: "Asia/Jakarta", label: "WIB · Asia/Jakarta (UTC+7)" },
  { value: "Asia/Makassar", label: "WITA · Asia/Makassar (UTC+8)" },
  { value: "Asia/Jayapura", label: "WIT · Asia/Jayapura (UTC+9)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (UTC+8)" },
  { value: "UTC", label: "UTC (UTC+0)" },
] as const;

const ALLOWED_AVATAR_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

function formatDate(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  }
}

interface SwitchRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function PreferenceSwitchRow({
  id,
  label,
  description,
  checked,
  onToggle,
}: SwitchRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[14px] border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] p-4">
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="block cursor-pointer text-base font-semibold text-[var(--eduhub-text)]"
        >
          {label}
        </label>
        <p className="mt-1 text-sm leading-relaxed text-[var(--eduhub-muted)]">
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={cn(
          "relative inline-flex min-h-[44px] min-w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-[14px] px-1",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eduhub-bg)]",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative flex h-7 w-12 items-center rounded-full border-2 transition-colors duration-150",
            checked
              ? "border-[var(--eduhub-primary-pressed)] bg-[var(--eduhub-primary)]"
              : "border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)]",
          )}
        >
          <span
            className={cn(
              "h-5 w-5 rounded-full transition-[translate,background-color] duration-150",
              checked
                ? "translate-x-[22px] bg-white"
                : "translate-x-[2px] bg-[var(--eduhub-border-strong)]",
            )}
          />
        </span>
      </button>
    </div>
  );
}

/**
 * Settings screen managing optional avatar upload, accessibility preferences,
 * transparent AI/privacy notice, and the signed-in user's material library.
 */
export function SettingsClient() {
  const router = useRouter();
  const { data: session } = useSession();

  const [prefs, setPrefs] = useState<UserPreferencesDTO>(DEFAULT_PREFERENCES);
  const [prefsNote, setPrefsNote] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarStatus, setAvatarStatus] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [materialsLoading, setMaterialsLoading] = useState(true);
  const [materialsResult, setMaterialsResult] =
    useState<FetchResult<MaterialListItem[]> | null>(null);
  const [materialToDelete, setMaterialToDelete] =
    useState<MaterialListItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const cancelDeleteBtnRef = useRef<HTMLButtonElement | null>(null);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);
  const libraryHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const closeDeleteDialog = useCallback((focusFallbackToLibrary = false) => {
    setMaterialToDelete(null);
    window.requestAnimationFrame(() => {
      const trigger = deleteTriggerRef.current;
      deleteTriggerRef.current = null;
      if (!focusFallbackToLibrary && trigger && trigger.isConnected) {
        trigger.focus();
      } else {
        libraryHeadingRef.current?.focus();
      }
    });
  }, []);

  const { startUpload, isUploading } = useUploadThing("avatarUploader", {
    onClientUploadComplete: (res) => {
      const first = res[0];
      const nextUrl = first?.serverData?.url ?? first?.ufsUrl ?? null;
      if (nextUrl) {
        setAvatarUrl(nextUrl);
      }
      setAvatarStatus({
        tone: "success",
        text: "Foto profil berhasil diperbarui.",
      });
    },
    onUploadError: (error) => {
      setAvatarStatus({
        tone: "error",
        text:
          error.message ||
          "Gagal mengunggah foto profil. Pastikan layanan unggah sudah aktif.",
      });
    },
  });

  const loadMaterials = useCallback(async (signal?: AbortSignal) => {
    setMaterialsLoading(true);
    const result = await fetchMaterialsList(signal);
    if (signal?.aborted) return;
    setMaterialsResult(result);
    setMaterialsLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const localPrefs = readLocalPreferences();
      setPrefs(localPrefs);
      applyReducedMotionToDocument(localPrefs.reducedMotion);

      void (async () => {
        const result = await fetchUserPreferences(controller.signal);
        if (controller.signal.aborted) return;
        if (result.status === "ready") {
          setPrefs(result.data);
          applyReducedMotionToDocument(result.data.reducedMotion);
        } else if (result.status === "unavailable") {
          setPrefsNote({ tone: "info", text: result.message });
        } else if (result.status === "error") {
          setPrefsNote({ tone: "error", text: result.message });
        }
      })();

      void loadMaterials(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadMaterials]);

  const isDeleteDialogOpen = materialToDelete !== null;

  useEffect(() => {
    if (!isDeleteDialogOpen) return;
    cancelDeleteBtnRef.current?.focus();
  }, [isDeleteDialogOpen]);

  useEffect(() => {
    if (!materialToDelete) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !deletingId) {
        closeDeleteDialog(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [materialToDelete, deletingId, closeDeleteDialog]);

  const handleToggleReducedMotion = () => {
    setPrefs((prev) => {
      const next = { ...prev, reducedMotion: !prev.reducedMotion };
      applyReducedMotionToDocument(next.reducedMotion);
      return next;
    });
    setPrefsNote(null);
  };

  const handleToggleSound = () => {
    setPrefs((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
    setPrefsNote(null);
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    setPrefsNote(null);
    const result = await saveUserPreferences(prefs);
    setSavingPrefs(false);

    if (result.status === "saved") {
      setPrefs(result.data);
      setPrefsNote({
        tone: "success",
        text: "Preferensi belajar berhasil disimpan.",
      });
    } else if (result.status === "local_only") {
      setPrefsNote({ tone: "info", text: result.message });
    } else {
      setPrefsNote({ tone: "error", text: result.message });
    }
  };

  const handleAvatarSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setAvatarStatus({
        tone: "error",
        text: "Format gambar harus PNG, JPEG, atau WEBP.",
      });
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarStatus({
        tone: "error",
        text: "Ukuran foto profil maksimal 2 MB.",
      });
      return;
    }

    setAvatarStatus(null);
    try {
      await startUpload([file]);
    } catch {
      setAvatarStatus({
        tone: "error",
        text: "Layanan unggah foto belum tersedia di lingkungan ini.",
      });
    }
  };

  const handleConfirmDeleteMaterial = async () => {
    if (!materialToDelete) return;
    const target = materialToDelete;
    setDeletingId(target.id);
    setDeleteNotice(null);

    const outcome = await deleteMaterialById(target.id);
    setDeletingId(null);

    if (!outcome.ok) {
      setDeleteNotice({ tone: "error", text: outcome.message });
      closeDeleteDialog(false);
      return;
    }

    setMaterialsResult((prev) => {
      if (!prev || prev.status !== "ready") return prev;
      return {
        status: "ready",
        data: prev.data.filter((item) => item.id !== target.id),
      };
    });
    setDeleteNotice({
      tone: "success",
      text: `Materi "${target.fileName}" berhasil dihapus.`,
    });
    closeDeleteDialog(true);
  };

  const displayAvatar = avatarUrl ?? session?.user?.image ?? null;
  const displayName = session?.user?.name?.trim() || "Pelajar EduHub";
  const displayEmail = session?.user?.email?.trim() || "";
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--eduhub-muted)]">
          Profil &amp; Pengaturan
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold text-[var(--eduhub-text)] sm:text-3xl">
          Pengaturan Belajar
        </h1>
        <p className="mt-1 text-base leading-relaxed text-[var(--eduhub-muted)]">
          Atur preferensi aksesibilitas, foto profil, dan kelola dokumen materi
          pribadimu.
        </p>
      </header>

      {/* 1. Profil & Foto Avatar */}
      <section
        aria-labelledby="heading-profil"
        className="rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:p-6"
      >
        <h2
          id="heading-profil"
          className="font-display text-lg font-bold text-[var(--eduhub-text)] sm:text-xl"
        >
          Profil &amp; Avatar
        </h2>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            {displayAvatar ? (
              <Image
                src={displayAvatar}
                alt={`Foto profil ${displayName}`}
                width={64}
                height={64}
                unoptimized
                className="h-16 w-16 shrink-0 rounded-full border-2 border-[var(--eduhub-border)] object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[var(--eduhub-border)] bg-[var(--eduhub-primary-soft)] font-display text-xl font-bold text-[var(--eduhub-primary-pressed)]"
              >
                {initials || "E"}
              </div>
            )}

            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-[var(--eduhub-text)]">
                {displayName}
              </p>
              {displayEmail ? (
                <p className="truncate text-sm text-[var(--eduhub-muted)]">
                  {displayEmail}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-[var(--eduhub-muted)]">
                Format PNG, JPEG, atau WEBP (maksimal 2 MB).
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                void handleAvatarSelected(event);
              }}
              className="sr-only"
              aria-label="Pilih file foto profil"
            />
            <AdventureButton
              variant="secondary"
              loading={isUploading}
              loadingText="Mengunggah..."
              leftIcon={<Camera className="h-4 w-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Ubah Foto
            </AdventureButton>
          </div>
        </div>

        {avatarStatus ? (
          <p
            role={avatarStatus.tone === "error" ? "alert" : "status"}
            aria-live="polite"
            className={cn(
              "mt-4 rounded-[12px] px-3.5 py-2 text-sm font-medium",
              avatarStatus.tone === "success"
                ? "bg-[var(--eduhub-success-soft)] text-[var(--eduhub-success)]"
                : "bg-[var(--eduhub-danger-soft)] text-[var(--eduhub-danger)]",
            )}
          >
            {avatarStatus.text}
          </p>
        ) : null}
      </section>

      {/* 2. Preferensi Belajar */}
      <section
        aria-labelledby="heading-preferensi"
        className="rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:p-6"
      >
        <h2
          id="heading-preferensi"
          className="font-display text-lg font-bold text-[var(--eduhub-text)] sm:text-xl"
        >
          Preferensi Belajar
        </h2>

        <div className="mt-4 space-y-3">
          <PreferenceSwitchRow
            id="toggle-reduced-motion"
            label="Kurangi Gerakan (Reduced Motion)"
            description="Matikan transisi, animasi geser, dan efek tekan tombol agar lebih nyaman di mata."
            checked={prefs.reducedMotion}
            onToggle={handleToggleReducedMotion}
          />

          <PreferenceSwitchRow
            id="toggle-sound"
            label="Efek Suara (Opsional)"
            description="Nonaktif secara bawaan. Jika diaktifkan, suara singkat hanya diputar atas interaksi langsung."
            checked={prefs.soundEnabled}
            onToggle={handleToggleSound}
          />

          <div className="rounded-[14px] border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] p-4">
            <label
              htmlFor="select-timezone"
              className="block text-base font-semibold text-[var(--eduhub-text)]"
            >
              Zona Waktu
            </label>
            <p className="mt-1 text-sm text-[var(--eduhub-muted)]">
              Dipakai untuk menampilkan tanggal materi dan perhitungan hari
              belajar lokalmu.
            </p>
            <select
              id="select-timezone"
              value={prefs.timezone}
              onChange={(event) => {
                setPrefs((prev) => ({ ...prev, timezone: event.target.value }));
                setPrefsNote(null);
              }}
              className="mt-3 min-h-[44px] w-full rounded-[10px] border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-3.5 py-2 text-base text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 sm:max-w-sm"
            >
              {!TIMEZONE_OPTIONS.some((opt) => opt.value === prefs.timezone) ? (
                <option value={prefs.timezone}>{prefs.timezone}</option>
              ) : null}
              {TIMEZONE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <AdventureButton
            variant="primary"
            loading={savingPrefs}
            loadingText="Menyimpan..."
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            onClick={() => {
              void handleSavePreferences();
            }}
          >
            Simpan Preferensi
          </AdventureButton>
        </div>

        {prefsNote ? (
          <p
            role={prefsNote.tone === "error" ? "alert" : "status"}
            aria-live="polite"
            className={cn(
              "mt-4 rounded-[12px] px-3.5 py-2.5 text-sm font-medium",
              prefsNote.tone === "success" &&
                "bg-[var(--eduhub-success-soft)] text-[var(--eduhub-success)]",
              prefsNote.tone === "info" &&
                "border border-[var(--eduhub-border)] bg-[var(--eduhub-bg)] text-[var(--eduhub-muted)]",
              prefsNote.tone === "error" &&
                "bg-[var(--eduhub-danger-soft)] text-[var(--eduhub-danger)]",
            )}
          >
            {prefsNote.text}
          </p>
        ) : null}
      </section>

      {/* 3. Pemberitahuan Privasi & AI */}
      <section
        aria-labelledby="heading-privasi"
        className="rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-unit-sky-soft)] text-[var(--eduhub-unit-sky)]"
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="heading-privasi"
              className="font-display text-lg font-bold text-[var(--eduhub-text)] sm:text-xl"
            >
              Privasi &amp; Penggunaan AI
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[var(--eduhub-muted)]">
              <li>
                Konten latihan dan ringkasan yang dibantu AI bersifat pendukung
                belajar dan perlu ditinjau kembali sebelum dijadikan acuan
                utama.
              </li>
              <li>
                Daftar materi pribadi hanya dapat dilihat dan dihapus oleh akun
                pemiliknya; file mentah tidak dibagikan ke pengguna lain.
              </li>
              <li>
                Jangan mengunggah dokumen yang memuat data pribadi sensitif
                (seperti nomor identitas resmi atau data keuangan).
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Pustaka Materi Pribadi */}
      <section
        id="pustaka-materi"
        aria-labelledby="heading-pustaka"
        className="scroll-mt-24 space-y-4"
      >
        <div>
          <h2
            ref={libraryHeadingRef}
            id="heading-pustaka"
            tabIndex={-1}
            className="font-display text-xl font-bold text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 sm:text-2xl"
          >
            Pustaka Materi Pribadi
          </h2>
          <p className="mt-1 text-sm text-[var(--eduhub-muted)]">
            Dokumen teks yang pernah kamu unggah lewat akun ini.
          </p>
        </div>

        {deleteNotice ? (
          <p
            role={deleteNotice.tone === "error" ? "alert" : "status"}
            aria-live="polite"
            className={cn(
              "rounded-[12px] px-3.5 py-2.5 text-sm font-medium",
              deleteNotice.tone === "success"
                ? "bg-[var(--eduhub-success-soft)] text-[var(--eduhub-success)]"
                : "bg-[var(--eduhub-danger-soft)] text-[var(--eduhub-danger)]",
            )}
          >
            {deleteNotice.text}
          </p>
        ) : null}

        {materialsLoading ? (
          <LoadingStateCard
            title="Memuat pustaka materi pribadi..."
            description="Mengambil daftar dokumen tersimpan dari akunmu."
            rows={3}
          />
        ) : materialsResult?.status === "error" ? (
          <ErrorStateCard
            title="Daftar materi belum berhasil dimuat"
            message={materialsResult.message}
            onRetry={() => {
              void loadMaterials();
            }}
          />
        ) : materialsResult?.status === "ready" &&
          materialsResult.data.length > 0 ? (
          <ul className="space-y-3">
            {materialsResult.data.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div
                    aria-hidden="true"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--eduhub-primary-soft)] text-[var(--eduhub-primary)]"
                  >
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="break-words font-display text-base font-bold text-[var(--eduhub-text)]">
                      {item.fileName}
                    </p>
                    <p className="mt-0.5 text-sm text-[var(--eduhub-muted)]">
                      {item.charCount.toLocaleString("id-ID")} karakter &middot;{" "}
                      {formatDate(item.createdAt, prefs.timezone)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <AdventureButton
                    variant="destructive"
                    leftIcon={<Trash2 className="h-4 w-4" />}
                    onClick={(event) => {
                      deleteTriggerRef.current = event.currentTarget;
                      setMaterialToDelete(item);
                    }}
                  >
                    Hapus
                  </AdventureButton>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyStateCard
            mood="resting"
            title="Pustaka materi masih kosong"
            description="Belum ada dokumen yang tersimpan di akunmu. Kamu dapat mengunggah file PDF, DOCX, atau PPTX saat menyiapkan latihan di UjianKu klasik."
            actionLabel="Buka UjianKu Klasik"
            onAction={() => {
              router.push("/exam/setup");
            }}
          />
        )}
      </section>

      {/* Dialog Konfirmasi Hapus Materi */}
      {materialToDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24243A]/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && !deletingId) {
              closeDeleteDialog(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-delete-title"
            className="w-full max-w-md rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-6 shadow-xl"
          >
            <h3
              id="dialog-delete-title"
              className="font-display text-xl font-bold text-[var(--eduhub-text)]"
            >
              Hapus materi ini?
            </h3>
            <p className="mt-2 break-words text-sm leading-relaxed text-[var(--eduhub-muted)]">
              Teks materi{" "}
              <strong className="text-[var(--eduhub-text)]">
                {materialToDelete.fileName}
              </strong>{" "}
              akan dihapus permanen dari pustaka pribadimu.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AdventureButton
                ref={cancelDeleteBtnRef}
                variant="secondary"
                disabled={Boolean(deletingId)}
                onClick={() => closeDeleteDialog(false)}
              >
                Batal
              </AdventureButton>
              <AdventureButton
                variant="destructive"
                loading={deletingId === materialToDelete.id}
                loadingText="Menghapus..."
                onClick={() => {
                  void handleConfirmDeleteMaterial();
                }}
              >
                Ya, Hapus
              </AdventureButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
