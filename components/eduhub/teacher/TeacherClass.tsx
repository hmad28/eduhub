"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, MessagesSquare } from "lucide-react";
import type { ClassMemberProgressDTO, ClassProgressDTO, ClassroomDetailDTO, ClassroomPublicationDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "../api";
import { ConfirmDialog } from "../ConfirmDialog";
import { FormError, Loaded, Meter, Segmented, UnreadBadge } from "../ui";
import { ClassCode } from "./ClassCode";

type Pending = { kind: "rotate" } | { kind: "archive"; item: ClassroomPublicationDTO } | { kind: "revoke"; member: ClassMemberProgressDTO };

function Progress({ classId, publicationId, onRevoke }: { classId: string; publicationId: string; onRevoke: (member: ClassMemberProgressDTO) => void }) {
  const progress = useApi<ClassProgressDTO>(`/classes/${classId}/publications/${publicationId}/progress`);
  const [filter, setFilter] = useState<"semua" | "bantu">("semua");
  return (
    <Loaded state={progress} loading="Memuat progres">
      {(data) => {
        const members = data.members.filter((member) => filter === "semua" || member.weakestTopic !== null);
        const measured = data.topicAggregates.filter((topic) => topic.observedResponses > 0);
        return (
          <div className="flex flex-wrap items-start gap-x-[52px] gap-y-9">
            <section aria-label="Progres murid" className="min-w-0 flex-[999_1_480px]">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
                <h3 className="eh-title text-[27px]">Progres murid</h3>
                <Segmented
                  label="Saring murid"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: "semua", label: "Semua" },
                    { value: "bantu", label: "Perlu dibantu" },
                  ]}
                />
              </div>
              <p className="mb-2 text-[#4A4C66]">
                {data.startedCount} dari {data.enrolledCount} murid sudah mulai, {data.completedCount} selesai.
              </p>
              {members.length ? (
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-base">
                    <thead>
                      <tr className="text-left text-[#4A4C66]">
                        <th scope="col" className="py-2 pr-3 font-extrabold">Nama</th>
                        <th scope="col" className="px-3 py-2 font-extrabold">Aktivitas</th>
                        <th scope="col" className="px-3 py-2 font-extrabold">Kesulitan</th>
                        <th scope="col" className="py-2 pl-3">
                          <span className="sr-only">Tindakan</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((member) => (
                        <tr key={member.userId} className="border-t-2 border-[#ECEDF5]">
                          <th scope="row" className="py-3 pr-3 text-left font-black">{member.name}</th>
                          <td className="w-[38%] px-3 py-3">
                            <div className="flex items-center gap-3">
                              <Meter
                                label={`Aktivitas ${member.name}`}
                                value={member.completedNodes}
                                max={member.totalRequiredNodes}
                                tone={member.weakestTopic ? "#FF7D92" : member.completedNodes === member.totalRequiredNodes ? "#3CCB82" : "#8E78EC"}
                                className="!h-3.5 min-w-[50px] flex-1"
                              />
                              <span className="whitespace-nowrap font-extrabold">
                                {member.completedNodes} dari {member.totalRequiredNodes}
                              </span>
                            </div>
                          </td>
                          <td className={cn("px-3 py-3", member.weakestTopic ? "text-[#96203A]" : "text-[#4A4C66]")}>
                            {member.weakestTopic ?? (member.started ? "Belum terlihat" : "Belum mulai")}
                          </td>
                          <td className="py-1 pl-3 text-right">
                            <button type="button" aria-label={`Keluarkan ${member.name}`} onClick={() => onRevoke(member)} className="min-h-11 cursor-pointer font-extrabold text-[#96203A] underline underline-offset-4">
                              Keluarkan
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-3xl bg-[#F7F7FC] px-6 py-5 text-[#4A4C66]">
                  {filter === "bantu" ? "Belum ada murid yang terlihat kesulitan." : "Belum ada murid. Bagikan kode kelasnya dulu."}
                </p>
              )}
            </section>
            <section aria-label="Jawaban tepat sekelas" className="flex-[1_1_280px]">
              <h3 className="eh-title mb-4 text-[27px]">Jawaban tepat sekelas</h3>
              {measured.length ? (
                <ul className="flex flex-col gap-3.5">
                  {measured.map((topic) => {
                    const percent = Math.round((topic.correctEquivalent / topic.observedResponses) * 100);
                    return (
                      <li key={topic.topicId} className="flex items-center gap-3.5">
                        <span className={cn("eh-title w-[62px] flex-none text-[25px]", percent < 60 ? "text-[#96203A]" : "text-[#167A4B]")}>{percent}%</span>
                        <span>
                          {topic.title}
                          <span className="block text-base text-[#4A4C66]">
                            {topic.observedResponses} jawaban dari {topic.attemptedStudents} murid
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-[#4A4C66]">Belum ada jawaban latihan.</p>
              )}
            </section>
          </div>
        );
      }}
    </Loaded>
  );
}

export function TeacherClass({ classId }: { classId: string }) {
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
        rotate: { title: "Ganti kode kelas?", label: "Ganti kode", text: "Kode lama langsung nggak berlaku. Murid yang sudah masuk tetap di kelas." },
        archive: { title: "Tutup tugas ini?", label: "Tutup tugas", text: "Murid yang sudah mulai masih bisa menyelesaikan. Yang belum mulai nggak bisa masuk lagi." },
        revoke: { title: "Keluarkan murid ini?", label: "Keluarkan", text: `${pending.kind === "revoke" ? pending.member.name : ""} nggak bisa membuka tugas kelas ini lagi.` },
      }[pending.kind]
    : null;

  return (
    <Loaded state={detail} loading="Memuat kelas">
      {(data) => {
        const current = data.publications.find((item) => item.publicationId === chosen) ?? data.publications[0];
        return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
              <div className="min-w-0">
                <Link href="/teacher" className="-ml-1 flex min-h-11 items-center gap-1 font-extrabold text-[#4A4C66]">
                  <ChevronLeft aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
                  Semua kelas
                </Link>
                <h1 className="eh-title break-words text-[clamp(34px,4.4vw,48px)]">{data.name}</h1>
                <p className="text-[#4A4C66]">
                  {data.memberCount ?? 0} murid{data.hasActiveInvite ? "" : ", belum ada kode aktif"}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
                <Link href={`/teacher/classes/${classId}/chat`} className="eh-btn eh-btn-primary max-sm:w-full">
                  <MessagesSquare aria-hidden="true" className="h-6 w-6" />
                  Chat kelas
                  <UnreadBadge count={data.unreadMessages} />
                </Link>
                {code ? (
                  <ClassCode code={code} />
                ) : (
                  <button type="button" onClick={() => setPending({ kind: "rotate" })} className="eh-btn eh-btn-white max-sm:w-full">
                    {data.hasActiveInvite ? "Ganti kode kelas" : "Buat kode kelas"}
                  </button>
                )}
              </div>
            </div>
            <FormError>{error}</FormError>
            {current ? (
              <section aria-label="Tugas" className="flex flex-col gap-6">
                <div className="flex flex-wrap items-end justify-between gap-4 rounded-[28px] bg-[#FFF1D8] px-6 py-5">
                  <label className="min-w-0 flex-[1_1_300px]">
                    <span className="mb-1.5 block font-extrabold">Tugas</span>
                    <select value={current.publicationId} onChange={(event) => setChosen(event.target.value)} className="eh-field">
                      {data.publications.map((item) => (
                        <option key={item.publicationId} value={item.publicationId}>
                          {item.title}
                          {item.archivedAt ? " (ditutup)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  {current.archivedAt ? (
                    <p className="py-3 font-extrabold text-[#6E3F05]">Tugas ini sudah ditutup.</p>
                  ) : (
                    <button type="button" onClick={() => setPending({ kind: "archive", item: current })} className="eh-btn eh-btn-white max-sm:w-full">
                      Tutup tugas
                    </button>
                  )}
                </div>
                <Progress key={`${current.publicationId}-${version}`} classId={classId} publicationId={current.publicationId} onRevoke={(member) => setPending({ kind: "revoke", member })} />
              </section>
            ) : (
              <section className="rounded-[28px] bg-[#FFF1D8] px-6 py-6">
                <h2 className="eh-title text-[27px]">Belum ada tugas</h2>
                <p className="mb-4 text-[#3A3B57]">Tinjau satu petualangan di studio, lalu bagikan ke kelas ini.</p>
                <Link href="/teacher" className="eh-btn eh-btn-primary">
                  Pilih petualangan
                </Link>
              </section>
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
