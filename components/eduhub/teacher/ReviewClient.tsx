"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import type { AdventureDraftDTO, ClassroomSummaryDTO, DraftItemDTO, DraftTopicDTO, PatchAdventureDraftRequestDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "../api";
import { FormError, Loaded } from "../ui";
import { WorkSkeleton } from "../PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";

type Save = (patch: Pick<PatchAdventureDraftRequestDTO, "title" | "topics" | "items">) => Promise<string | null>;

const POOL_LABEL = { practice: msg("Latihan"), challenge: msg("Tantangan akhir"), recovery: msg("Cadangan pemulihan") } as const;

function EditActions({ busy, error, onSave, onCancel }: { busy: boolean; error: string; onSave: () => void; onCancel: () => void }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} onClick={onSave} className="eh-btn eh-btn-primary eh-btn-sm">
        {busy ? t("Menyimpan") : t("Simpan")}
      </button>
      <button type="button" disabled={busy} onClick={onCancel} className="eh-btn eh-btn-white eh-btn-sm">
        {t("Batal")}
      </button>
      <FormError>{error}</FormError>
    </div>
  );
}

function useEditor(save: Save) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(patch: Parameters<Save>[0]) {
    setBusy(true);
    const problem = await save(patch);
    setBusy(false);
    setError(problem ?? "");
    if (!problem) setEditing(false);
  }
  return { editing, busy, error, submit, open: () => setEditing(true), close: () => (setEditing(false), setError("")) };
}

function Field({ label, value, onChange, max }: { label: string; value: string; onChange: (value: string) => void; max: number }) {
  return (
    <label className="block">
      <span className="mb-1 block font-extrabold">{label}</span>
      <textarea rows={2} maxLength={max} value={value} onChange={(event) => onChange(event.target.value)} className="eh-field !min-h-[64px] !text-[17px]" />
    </label>
  );
}

function ItemEditor({ item, onSave, busy, error, onCancel }: { item: DraftItemDTO; onSave: (item: DraftItemDTO) => void; busy: boolean; error: string; onCancel: () => void }) {
  const t = useT();
  const [draft, setDraft] = useState(item);
  return (
    <div className="flex flex-col gap-4">
      <Field label={t("Soal")} max={500} value={draft.prompt} onChange={(prompt) => setDraft({ ...draft, prompt })} />
      {draft.kind === "mcq" ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-extrabold">{t("Pilihan. Tandai yang tepat.")}</legend>
          {draft.options.map((option, index) => (
            <div key={option.id} className="flex items-center gap-3">
              <label className="grid h-11 w-11 flex-none cursor-pointer place-items-center">
                <span className="sr-only">{t("Pilihan {index} tepat", { index: index + 1 })}</span>
                <input type="radio" name={`benar-${item.id}`} checked={draft.correctOptionId === option.id} onChange={() => setDraft({ ...draft, correctOptionId: option.id })} className="h-6 w-6 accent-[#167A4B]" />
              </label>
              <input
                aria-label={t("Pilihan {index}", { index: index + 1 })}
                value={option.text}
                maxLength={240}
                onChange={(event) => setDraft({ ...draft, options: draft.options.map((entry) => (entry.id === option.id ? { ...entry, text: event.target.value } : entry)) })}
                className="eh-field !min-h-12 !text-[17px]"
              />
            </div>
          ))}
        </fieldset>
      ) : draft.kind === "true_false" ? (
        <label className="block max-w-[240px]">
          <span className="mb-1 block font-extrabold">{t("Jawaban tepat")}</span>
          <select value={String(draft.correct)} onChange={(event) => setDraft({ ...draft, correct: event.target.value === "true" })} className="eh-field">
            <option value="true">{t("Benar")}</option>
            <option value="false">{t("Salah")}</option>
          </select>
        </label>
      ) : (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-extrabold">{t("Pasangan")}</legend>
          {draft.pairs.map((pair, index) => (
            <div key={pair.leftId} className="grid gap-2 sm:grid-cols-2">
              {(["left", "right"] as const).map((side) => {
                const id = side === "left" ? pair.leftId : pair.rightId;
                return (
                  <input
                    key={side}
                    aria-label={t("Pasangan {index}, {extra}", { index: index + 1, extra: side === "left" ? t("kiri") : t("kanan") })}
                    value={draft[side].find((entry) => entry.id === id)?.text ?? ""}
                    maxLength={240}
                    onChange={(event) => setDraft({ ...draft, [side]: draft[side].map((entry) => (entry.id === id ? { ...entry, text: event.target.value } : entry)) })}
                    className="eh-field !min-h-12 !text-[17px]"
                  />
                );
              })}
            </div>
          ))}
        </fieldset>
      )}
      <Field label={t("Penjelasan")} max={600} value={draft.explanation} onChange={(explanation) => setDraft({ ...draft, explanation })} />
      <EditActions busy={busy} error={error} onSave={() => onSave(draft)} onCancel={onCancel} />
    </div>
  );
}

function toPatchItem(item: DraftItemDTO): NonNullable<PatchAdventureDraftRequestDTO["items"]>[number] {
  const base = { id: item.id, prompt: item.prompt, explanation: item.explanation };
  if (item.kind === "mcq") return { ...base, kind: "mcq", options: item.options, correctOptionId: item.correctOptionId };
  if (item.kind === "true_false") return { ...base, kind: "true_false", correct: item.correct };
  return { ...base, kind: "matching", left: item.left, right: item.right, pairs: item.pairs };
}

function ItemCard({ item, editable, save }: { item: DraftItemDTO; editable: boolean; save: Save }) {
  const t = useT();
  const editor = useEditor(save);
  const doubtful = item.verificationStatus !== "verified";
  return (
    <li className={cn("rounded-[20px] border-[2.5px] px-5 py-4", doubtful ? "border-[#B52E47] bg-[#FFF5F6]" : "border-[#DADBEA]")}>
      {editor.editing ? (
        <ItemEditor item={item} busy={editor.busy} error={editor.error} onCancel={editor.close} onSave={(next) => void editor.submit({ items: [toPatchItem(next)] })} />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-x-4">
            <span className="text-base font-extrabold text-[#4A4C66]">
              {t(POOL_LABEL[item.poolKind])}
              {doubtful ? <span className="text-[#96203A]">{t(", perlu kamu perbaiki")}</span> : null}
            </span>
            {editable ? (
              <button type="button" onClick={editor.open} aria-label={t("Ubah soal: {prompt}", { prompt: item.prompt })} className="eh-link -my-2 min-h-11 cursor-pointer">
                {t("Ubah")}
              </button>
            ) : null}
          </div>
          <p className="font-black">{item.prompt}</p>
          {item.kind === "mcq" ? (
            <ul className="mt-1.5">
              {item.options.map((option) => (
                <li key={option.id} className={option.id === item.correctOptionId ? "font-black text-[#167A4B]" : "text-[#4A4C66]"}>
                  {option.text}
                  {option.id === item.correctOptionId ? ` (${t("tepat")})` : ""}
                </li>
              ))}
            </ul>
          ) : item.kind === "true_false" ? (
            <p className="mt-1.5 font-black text-[#167A4B]">{item.correct ? t("Benar") : t("Salah")}</p>
          ) : (
            <ul className="mt-1.5 font-extrabold text-[#167A4B]">
              {item.pairs.map((pair) => (
                <li key={pair.leftId}>
                  {item.left.find((entry) => entry.id === pair.leftId)?.text}: {item.right.find((entry) => entry.id === pair.rightId)?.text}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1.5 text-base text-[#4A4C66]">
            {item.explanation}
            {item.sourceRefs.length ? t(" (Sumber: {list})", { list: item.sourceRefs.map((ref) => t(ref)).join(", ") }) : ""}
          </p>
        </>
      )}
    </li>
  );
}

function TopicHeading({ topic, index, editable, save }: { topic: DraftTopicDTO; index: number; editable: boolean; save: Save }) {
  const t = useT();
  const editor = useEditor(save);
  const [title, setTitle] = useState(topic.title);
  const [objective, setObjective] = useState(topic.objective);
  if (editor.editing) {
    return (
      <div className="flex flex-col gap-4 rounded-[20px] bg-[#F7F7FC] p-5">
        <Field label={t("Judul pos {index}", { index: index + 1 })} max={80} value={title} onChange={setTitle} />
        <Field label={t("Tujuan")} max={240} value={objective} onChange={setObjective} />
        <EditActions
          busy={editor.busy}
          error={editor.error}
          onSave={() => void editor.submit({ topics: [{ id: topic.id, title, objective }] })}
          onCancel={() => {
            setTitle(topic.title);
            setObjective(topic.objective);
            editor.close();
          }}
        />
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4">
      <div className="min-w-0 flex-1">
        <h2 className="eh-title text-[28px]">
          {index + 1}. {topic.title}
        </h2>
        <p className="text-[#4A4C66]">{topic.objective}</p>
      </div>
      {editable ? (
        <button type="button" onClick={editor.open} aria-label={t("Ubah pos {index}", { index: index + 1 })} className="eh-link min-h-11 cursor-pointer">
          {t("Ubah")}
        </button>
      ) : null}
    </div>
  );
}

function PublishPanel({ draft }: { draft: AdventureDraftDTO }) {
  const t = useT();
  const router = useRouter();
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const [classId, setClassId] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const owned = classes.data?.filter((item) => item.role === "owner" && !item.archivedAt) ?? [];
  const blocked = draft.invalidItemCount > 0;

  async function publish() {
    setBusy(true);
    setError("");
    try {
      await api(`/classes/${classId}/publications`, {
        method: "POST",
        body: {
          adventureId: draft.adventureId,
          versionId: draft.versionId,
          expectedRevision: draft.revisionNo,
          reviewConfirmed: true,
          requestId: newRequestId(),
        },
      });
      router.push(`/teacher/classes/${classId}`);
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="bagikan" className="flex flex-col gap-4 rounded-[28px] bg-[#FFF1D8] px-6 py-6">
      <div>
        <h2 id="bagikan" className="eh-title text-[28px]">
          {t("Bagikan ke kelas")}
        </h2>
        <p className="text-[#3A3B57]">
          {blocked ? t("Masih ada {invalidItemCount} soal bertanda merah. Perbaiki dulu, baru bisa dibagikan.", { invalidItemCount: draft.invalidItemCount }) : t("Murid belum bisa lihat sebelum kamu bagikan.")}
        </p>
      </div>
      {classes.error ? <FormError>{classes.error}</FormError> : null}
      {classes.data && owned.length === 0 ? (
        <Link href="/teacher" className="eh-btn eh-btn-white self-start">
          {t("Buat kelas dulu")}
        </Link>
      ) : (
        <>
          <label className="block max-w-[420px]">
            <span className="mb-1.5 block font-extrabold">{t("Kelas")}</span>
            <select value={classId} onChange={(event) => setClassId(event.target.value)} className="eh-field">
              <option value="">{t("Pilih kelas")}</option>
              {owned.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-extrabold">
            <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="h-6 w-6 flex-none accent-[#6346D9]" />
            {t("Aku sudah membaca pelajaran dan memeriksa jawabannya")}
          </label>
          <FormError>{error}</FormError>
          <button type="button" disabled={blocked || !classId || !confirmed || busy} onClick={() => void publish()} className="eh-btn eh-btn-primary self-start max-sm:w-full">
            {busy ? t("Membagikan") : t("Setujui dan bagikan")}
          </button>
        </>
      )}
    </section>
  );
}

function Review({ draft, reload }: { draft: AdventureDraftDTO; reload: () => void }) {
  const t = useT();
  const editable = draft.state === "READY" || draft.state === "DRAFT";
  const [title, setTitle] = useState(draft.title);
  const save: Save = async (patch) => {
    try {
      await api(`/adventures/${draft.adventureId}/draft`, {
        method: "PATCH",
        body: { versionId: draft.versionId, expectedRevision: draft.revisionNo, ...patch },
      });
      reload();
      return null;
    } catch (failure) {
      return failureMessage(failure);
    }
  };
  const heading = useEditor(save);

  return (
    <>
      <div>
        <Link href="/teacher" className="-ml-1 inline-flex min-h-11 items-center gap-1 font-extrabold text-[#4A4C66] max-md:hidden">
          <ChevronLeft aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
          {t("Studio guru")}
        </Link>
        {heading.editing ? (
          <div className="flex flex-col gap-3">
            <Field label={t("Judul")} max={90} value={title} onChange={setTitle} />
            <EditActions
              busy={heading.busy}
              error={heading.error}
              onSave={() => void heading.submit({ title })}
              onCancel={() => {
                setTitle(draft.title);
                heading.close();
              }}
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-4">
            <h1 className="eh-title text-[clamp(28px,4.2vw,46px)]">{draft.title}</h1>
            {editable ? (
              <button type="button" onClick={heading.open} className="eh-link min-h-11 cursor-pointer">
                {t("Ubah judul")}
              </button>
            ) : null}
          </div>
        )}
        <p className="text-[#4A4C66]">
          {[
            draft.grade ? t("Kelas {grade}.", { grade: draft.grade }) : "",
            draft.sourceKind === "material" ? t("Dari {sourceTitle}.", { sourceTitle: draft.sourceTitle }) : t("Dari topik, tanpa materi rujukan."),
            t("Draf disusun AI."),
            draft.sourceTruncated ? t("Materinya panjang, jadi hanya sebagian yang dipakai.") : "",
            editable ? "" : t("Sudah dipakai, jadi isinya terkunci."),
          ]
            .filter(Boolean)
            .join(" ")}
        </p>
      </div>
      {draft.topics.map((topic, index) => {
        const lesson = draft.nodes.find((node) => node.topicId === topic.id && node.kind === "LESSON");
        return (
          <section key={topic.id} aria-label={t("Pos {index}", { index: index + 1 })} className="flex flex-col gap-4">
            <TopicHeading topic={topic} index={index} editable={editable} save={save} />
            {lesson ? (
              <details className="rounded-[20px] bg-[#EEE9FF] px-5 py-3">
                <summary className="min-h-11 cursor-pointer content-center font-black">{t("Baca pelajarannya")}</summary>
                <div className="flex flex-col gap-3 pb-2">
                  {lesson.lessonBlocks.map((block, position) => (
                    <p key={position}>
                      {block.kind === "example" ? t("Contoh: ") : block.kind === "callout" ? t("Ingat: ") : ""}
                      {block.text}
                    </p>
                  ))}
                </div>
              </details>
            ) : null}
            <ul className="grid items-start gap-3 lg:grid-cols-2">
              {draft.items
                .filter((item) => item.topicId === topic.id)
                .map((item) => (
                  <ItemCard key={item.id} item={item} editable={editable} save={save} />
                ))}
            </ul>
          </section>
        );
      })}
      {draft.state === "ACTIVE" ? (
        <p className="rounded-3xl bg-[#F7F7FC] px-6 py-5 text-[#4A4C66]">{t("Petualangan ini sudah kamu mainkan sendiri, jadi nggak bisa dibagikan. Buat yang baru dari studio guru.")}</p>
      ) : (
        <PublishPanel draft={draft} />
      )}
    </>
  );
}

export function ReviewClient({ adventureId }: { adventureId: string }) {
  const t = useT();
  const draft = useApi<AdventureDraftDTO>(`/adventures/${adventureId}/draft`);
  return (
    <Loaded state={draft} loading={t("Memuat draf")} skeleton={<WorkSkeleton />}>
      {(data) => <Review draft={data} reload={draft.reload} />}
    </Loaded>
  );
}
