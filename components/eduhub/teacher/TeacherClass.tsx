"use client";

import { useState } from "react";
import Link from "next/link";
import type { ClassMemberProgressDTO, ClassProgressDTO, ClassroomDetailDTO, ClassroomPublicationDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "../api";
import { ConfirmDialog } from "../ConfirmDialog";
import { Board } from "@/components/kertas/kit";
import { Cut } from "@/components/kertas/parts";
import { FormError, Loaded, Meter, Segmented, UnreadBadge } from "../ui";
import { StudioRowsSkeleton, WorkSkeleton } from "../PanelLoading";
import { ClassCode } from "./ClassCode";
import { useT } from "@/components/i18n/LocaleProvider";

type Pending = { kind: "rotate" } | { kind: "archive"; item: ClassroomPublicationDTO } | { kind: "revoke"; member: ClassMemberProgressDTO };

function Activity({ member }: { member: ClassMemberProgressDTO }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3">
      <Meter
        label={t("Aktivitas {name}", { name: member.name })}
        value={member.completedNodes}
        max={member.totalRequiredNodes}
        tone={member.weakestTopic ? "#FF7D92" : member.completedNodes === member.totalRequiredNodes ? "#2FC98B" : "#8E6BFF"}
        track="#E6E0F5"
        className="!h-3.5 min-w-[50px] flex-1"
      />
      <span className="whitespace-nowrap font-extrabold">
        {t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: member.completedNodes, totalRequiredNodes: member.totalRequiredNodes })}
      </span>
    </div>
  );
}

function Progress({ classId, publicationId, onRevoke }: { classId: string; publicationId: string; onRevoke: (member: ClassMemberProgressDTO) => void }) {
  const t = useT();
  const progress = useApi<ClassProgressDTO>(`/classes/${classId}/publications/${publicationId}/progress`);
  const [filter, setFilter] = useState<"semua" | "bantu">("semua");
  return (
    <Loaded state={progress} loading={t("Memuat progres")} skeleton={<Board><StudioRowsSkeleton /></Board>}>
      {(data) => {
        const members = data.members.filter((member) => filter === "semua" || member.weakestTopic !== null);
        const measured = data.topicAggregates.filter((topic) => topic.observedResponses > 0);
        const weakest = measured.filter((topic) => topic.correctEquivalent / topic.observedResponses < 0.5).sort((a, b) => a.correctEquivalent / a.observedResponses - b.correctEquivalent / b.observedResponses)[0];
        return (
          <div className="grid items-start gap-[26px] xl:grid-cols-[minmax(0,1fr)_370px]">
            <Board aria-label={t("Progres murid")} className="min-w-0">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
                <h3 className="eh-title text-[32px]">{t("Progres murid")}</h3>
                <Segmented
                  label={t("Saring murid")}
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: "semua", label: t("Semua") },
                    { value: "bantu", label: t("Perlu dibantu") },
                  ]}
                />
              </div>
              <p className="mb-3">
                {t("{startedCount} dari {enrolledCount} murid sudah mulai, {completedCount} selesai.", { startedCount: data.startedCount, enrolledCount: data.enrolledCount, completedCount: data.completedCount })}
              </p>
              {members.length ? (
                <>
                <ul className="flex flex-col md:hidden">
                  {members.map((member) => (
                    <li key={member.userId} className="border-t-[3px] border-[#EFE8D6] pb-3 pt-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0 break-words text-lg font-black">{member.name}</span>
                        <button type="button" aria-label={t("Keluarkan {name}", { name: member.name })} onClick={() => onRevoke(member)} className="min-h-11 flex-none cursor-pointer font-black text-[#B3213F] underline underline-offset-4">
                          {t("Keluarkan")}
                        </button>
                      </div>
                      <Activity member={member} />
                      <p className={cn("mt-2 text-base", member.weakestTopic ? "font-black text-[#B3213F]" : "text-[#5B4A80]")}>
                        {member.weakestTopic ? t("Kesulitan: {topic}", { topic: member.weakestTopic }) : member.started ? t("Kesulitan belum terlihat") : t("Belum mulai")}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="relative overflow-x-auto max-md:hidden">
                  <table className="w-full min-w-[520px] border-collapse text-base">
                    <thead>
                      <tr className="text-left">
                        <th scope="col" className="py-2 pr-3 font-extrabold">{t("Nama")}</th>
                        <th scope="col" className="px-3 py-2 font-extrabold">{t("Aktivitas")}</th>
                        <th scope="col" className="px-3 py-2 font-extrabold">{t("Kesulitan")}</th>
                        <th scope="col" className="py-2 pl-3">
                          <span className="sr-only">{t("Tindakan")}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((member) => (
                        <tr key={member.userId} className="border-t-[3px] border-[#EFE8D6]">
                          <th scope="row" className="py-3 pr-3 text-left font-black">{member.name}</th>
                          <td className="w-[38%] px-3 py-3">
                            <Activity member={member} />
                          </td>
                          <td className={cn("px-3 py-3", member.weakestTopic ? "font-extrabold text-[#B3213F]" : "text-[#5B4A80]")}>
                            {member.weakestTopic ?? (member.started ? t("Belum terlihat") : t("Belum mulai"))}
                          </td>
                          <td className="py-1 pl-3 text-right">
                            <button type="button" aria-label={t("Keluarkan {name}", { name: member.name })} onClick={() => onRevoke(member)} className="min-h-11 cursor-pointer font-black text-[#B3213F] underline underline-offset-4">
                              {t("Keluarkan")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              ) : (
                <p className="rounded-[20px] bg-[#FFF3D6] px-6 py-5 font-extrabold">
                  {filter === "bantu" ? t("Belum ada murid yang terlihat kesulitan.") : t("Belum ada murid. Bagikan kode kelasnya dulu.")}
                </p>
              )}
            </Board>
            <div className="grid gap-[26px]">
            <Board aria-label={t("Jawaban tepat sekelas")}>
              <h3 className="eh-title text-[28px]">{t("Yang sudah nyantol")}</h3>
              <p className="mb-1">{t("Jawaban tepat sekelas.")}</p>
              {measured.length ? (
                <ul>
                  {measured.map((topic) => {
                    const percent = Math.round((topic.correctEquivalent / topic.observedResponses) * 100);
                    const low = percent < 60;
                    return (
                      <li key={topic.topicId} className="mt-[18px] grid grid-cols-[82px_minmax(0,1fr)] items-center gap-3">
                        <span className={cn("eh-title text-[36px] !leading-none", low ? "text-[#B3213F]" : "text-[#167A4B]")}>{percent}%</span>
                        <div>
                          <strong className="block break-words font-black leading-snug">{topic.title}</strong>
                          <span className="mb-1.5 block text-[15px]">
                            {t("{observedResponses} jawaban dari {attemptedStudents} murid", { observedResponses: topic.observedResponses, attemptedStudents: topic.attemptedStudents })}
                          </span>
                          <Meter label={topic.title} value={percent} max={100} tone={low ? "#FF7D92" : "#2FC98B"} track="#E6E0F5" className="!h-3.5" />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>{t("Belum ada jawaban latihan.")}</p>
              )}
            </Board>
            {weakest ? (
              <Board tone="#CFEFFF" className="flex items-end gap-4">
                <Cut name="r_ajar" width={112} />
                <div className="min-w-0 pb-1.5">
                  <h3 className="eh-title break-words text-[25px]">{t("{topic} perlu diulang", { topic: weakest.title })}</h3>
                  <p className="mt-1.5 leading-snug">{t("Kurang dari separuh jawaban sekelas tepat. Mungkin enak dibahas bareng.")}</p>
                </div>
              </Board>
            ) : null}
            </div>
          </div>
        );
      }}
    </Loaded>
  );
}

export function TeacherClass({ classId }: { classId: string }) {
  const t = useT();
  const detail = useApi<ClassroomDetailDTO>(`/classes/${classId}`);
  const [chosen, setChosen] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setError("");
    const body = { requestId: newRequestId() };
    try {
      if (pending.kind === "rotate") {
        setCode((await api<{ code: string }>(`/classes/${classId}/invites/rotate`, { method: "POST", body })).code);
      } else if (pending.kind === "archive") {
        await api(`/classes/${classId}/publications/${pending.item.publicationId}/archive`, { method: "POST", body });
      } else {
        await api(`/classes/${classId}/members/${pending.member.userId}/revoke`, { method: "POST", body });
      }
      detail.reload();
      setVersion((value) => value + 1);
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  const dialog = pending
    ? {
        rotate: { title: t("Ganti kode kelas?"), label: t("Ganti kode"), text: t("Kode lama langsung nggak berlaku. Murid yang sudah masuk tetap di kelas.") },
        archive: { title: t("Tutup tugas ini?"), label: t("Tutup tugas"), text: t("Murid yang sudah mulai masih bisa menyelesaikan. Yang belum mulai nggak bisa masuk lagi.") },
        revoke: { title: t("Keluarkan murid ini?"), label: t("Keluarkan"), text: t("{name} nggak bisa membuka tugas kelas ini lagi.", { name: pending.kind === "revoke" ? pending.member.name : "" }) },
      }[pending.kind]
    : null;

  return (
    <Loaded state={detail} loading={t("Memuat kelas")} skeleton={<WorkSkeleton />}>
      {(data) => {
        const current = data.publications.find((item) => item.publicationId === chosen) ?? data.publications[0];
        return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
              <div className="flex min-w-0 items-center gap-[22px]">
                <div className="w-[104px] flex-none md:w-[200px]">
                  <Cut name="sekolah" width="100%" />
                </div>
                <div className="min-w-0">
                  <Link href="/teacher" className="eh-link flex min-h-11 items-center max-md:hidden">
                    {t("Semua kelas")}
                  </Link>
                  <h1 className="eh-title break-words text-[clamp(38px,5vw,68px)] !leading-none">{data.name}</h1>
                  <p className="mt-1 text-lg font-black">{t("{value} murid{extra}", { value: data.memberCount ?? 0, extra: data.hasActiveInvite ? "" : t(", belum ada kode aktif") })}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
                <Link href={`/teacher/classes/${classId}/chat`} className="eh-btn eh-btn-primary max-sm:w-full">
                  {t("Chat kelas")}
                  <UnreadBadge count={data.unreadMessages} />
                </Link>
                {code ? (
                  <ClassCode code={code} />
                ) : (
                  <button type="button" onClick={() => setPending({ kind: "rotate" })} className="eh-btn eh-btn-white max-sm:w-full">
                    {data.hasActiveInvite ? t("Ganti kode kelas") : t("Buat kode kelas")}
                  </button>
                )}
              </div>
            </div>
            <FormError>{error}</FormError>
            {current ? (
              <section aria-label={t("Tugas")} className="flex flex-col gap-[26px]">
                <Board tone="#FFD23F" className="flex flex-wrap items-end justify-between gap-4">
                  <label className="min-w-0 flex-[1_1_300px]">
                    <span className="mb-2 block font-black">{t("Tugas")}</span>
                    <select value={current.publicationId} onChange={(event) => setChosen(event.target.value)} className="eh-field">
                      {data.publications.map((item) => (
                        <option key={item.publicationId} value={item.publicationId}>
                          {item.title}
                          {item.archivedAt ? ` (${t("ditutup")})` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {current.archivedAt ? (
                    <p className="py-3 font-black">{t("Tugas ini sudah ditutup.")}</p>
                  ) : (
                    <button type="button" onClick={() => setPending({ kind: "archive", item: current })} className="eh-btn eh-btn-ink max-sm:w-full">
                      {t("Tutup tugas")}
                    </button>
                  )}
                </Board>
                <Progress key={`${current.publicationId}-${version}`} classId={classId} publicationId={current.publicationId} onRevoke={(member) => setPending({ kind: "revoke", member })} />
              </section>
            ) : (
              <Board tone="#FFD23F">
                <h2 className="eh-title text-[27px]">{t("Belum ada tugas")}</h2>
                <p className="mb-4 text-lg">{t("Tinjau satu petualangan di studio, lalu bagikan ke kelas ini.")}</p>
                <Link href="/teacher" className="eh-btn eh-btn-primary">
                  {t("Pilih petualangan")}
                </Link>
              </Board>
            )}
            {dialog ? (
              <ConfirmDialog title={dialog.title} confirmLabel={dialog.label} busy={busy} onClose={() => setPending(null)} onConfirm={() => void confirm()}>
                {dialog.text}
              </ConfirmDialog>
            ) : null}
          </>
        );
      }}
    </Loaded>
  );
}
