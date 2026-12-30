"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Ellipsis, Flag } from "lucide-react";
import type { ChatReportReason, ClassChatDTO, ClassMessageDTO } from "@/types/eduhub";
import { useClassChat } from "@/hooks/eduhub/useClassChat";
import { MESSAGE_MAX } from "@/lib/classroom/chat-rules";
import { cn } from "@/lib/utils";
import { api, failureMessage } from "./api";
import { Avatar } from "@/components/kertas/Avatar";
import { Cut } from "@/components/kertas/parts";
import { Fox, FormError, Loaded } from "./ui";
import { ChatSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const REASONS: { value: ChatReportReason; label: string }[] = [
  { value: "rude", label: msg("Kasar atau mengejek") },
  { value: "unsafe", label: msg("Bikin nggak nyaman atau bahaya") },
  { value: "spam", label: msg("Ganggu atau berulang-ulang") },
];
const NEAR_BOTTOM = 80;

const clock = (iso: string) => new Date(iso).toLocaleTimeString(localeTag(), { hour: "2-digit", minute: "2-digit" });
const dayOf = (iso: string) => new Date(iso).toLocaleDateString(localeTag(), { weekday: "long", day: "numeric", month: "long" });

/** Tindakan untuk satu pesan. Isinya beda untuk pesan sendiri, pesan teman, dan guru. */
function MessageActions({
  message,
  isTeacher,
  path,
  onClose,
  onDone,
}: {
  message: ClassMessageDTO;
  isTeacher: boolean;
  path: string;
  onClose: () => void;
  onDone: (note: string) => void;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { moderation } = message;

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  async function run(note: string, action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      onDone(note);
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }

  const option = "min-h-[54px] w-full cursor-pointer rounded-full bg-[#EFE8FF] px-6 py-2 text-[17px] font-black shadow-[0_5px_0_rgb(36_20_63/.2)] hover:bg-[#E2D7FF] disabled:opacity-60";
  return (
    <dialog
      ref={ref}
      aria-label={message.isMe ? t("Pesanmu") : t("Pesan {senderName}", { senderName: message.senderName })}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="eh eh-pop m-auto w-[min(440px,calc(100vw-32px))] rounded-[30px] bg-white p-6 shadow-[0_10px_0_rgb(28_10_60/.35)] backdrop:bg-[#200840]/70"
    >
      <h2 className="eh-title text-[30px]">{message.isMe ? t("Pesanmu") : t("Pesan {senderName}", { senderName: message.senderName })}</h2>
      {message.body ? <p className="mt-2 line-clamp-4 break-words rounded-[18px] bg-[#F3EEFF] px-[18px] py-3 text-lg">{message.body}</p> : null}
      <div className="mt-4 flex flex-col gap-3">
        {message.body && !message.isMe && !isTeacher ? (
          message.reportedByMe ? (
            <p className="rounded-2xl bg-[#E5F8EB] px-4 py-3 font-extrabold text-[#0F5A37]">{t("Sudah kamu laporkan.")}</p>
          ) : (
            <>
              <p className="font-extrabold">{t("Kenapa dilaporkan?")}</p>
              {REASONS.map((reason) => (
                <button
                  key={reason.value}
                  type="button"
                  disabled={busy}
                  className={option}
                  onClick={() =>
                    void run(t("Laporanmu sudah masuk. Makasih sudah bilang."), () =>
                      api(`${path}/${message.id}/report`, { method: "POST", body: { reason: reason.value } })
                    )
                  }
                >
                  {t(reason.label)}
                </button>
              ))}
            </>
          )
        ) : null}
        {moderation?.openReports ? (
          <button
            type="button"
            disabled={busy}
            className={option}
            onClick={() => void run(t("Laporan ditutup."), () => api(`${path}/${message.id}/dismiss`, { method: "POST" }))}
          >
            {t("Pesannya aman, tutup laporan")}
          </button>
        ) : null}
        {moderation ? (
          <button
            type="button"
            disabled={busy}
            className={option}
            onClick={() =>
              void run(moderation.muted ? t("{senderName} bisa kirim pesan lagi.", { senderName: message.senderName }) : t("{senderName} nggak bisa kirim pesan dulu.", { senderName: message.senderName }), () =>
                api(`${path.replace(/\/chat$/, "")}/members/${moderation.senderId}/chat`, { method: "PATCH", body: { muted: !moderation.muted } })
              )
            }
          >
            {moderation.muted ? t("Izinkan kirim pesan lagi") : t("Bisukan murid ini")}
          </button>
        ) : null}
        {message.body && (message.isMe || isTeacher) ? (
          <button
            type="button"
            disabled={busy}
            className={cn(option, "text-[#96203A]")}
            onClick={() => void run(t("Pesan dihapus."), () => api(`${path}/${message.id}`, { method: "DELETE" }))}
          >
            {t("Hapus pesan")}
          </button>
        ) : null}
        <FormError>{error}</FormError>
      </div>
      <button type="button" disabled={busy} onClick={onClose} className="eh-btn eh-btn-white mt-5 w-full">
        {t("Tutup")}
      </button>
    </dialog>
  );
}

function Bubble({
  message,
  grouped,
  isTeacher,
  onOpen,
}: {
  message: ClassMessageDTO;
  grouped: boolean;
  isTeacher: boolean;
  onOpen: () => void;
}) {
  const t = useT();
  const { isMe, fromTeacher, body, moderation } = message;
  const canOpen = body !== null || moderation !== null;
  return (
    <li className={cn("flex items-end gap-2 md:gap-3.5", isMe && "flex-row-reverse", grouped ? "mt-2.5" : "mt-5")}>
      <span aria-hidden="true" className="w-11 flex-none md:w-[60px]">
        {grouped ? null : fromTeacher ? <Cut name="sekolah" width="100%" /> : <Avatar id={message.avatar} size={44} />}
      </span>
      <div className={cn("min-w-0 max-w-[min(66%,620px)]", isMe && "flex flex-col items-end")}>
        <div
          className={cn("max-w-full px-[18px] pb-3 pt-2.5 shadow-[0_5px_0_rgb(36_20_63/.16)]", isMe ? "rounded-[22px_22px_6px_22px]" : "rounded-[22px_22px_22px_6px]")}
          style={body === null ? { background: "rgba(255,255,255,.6)" } : isMe ? { background: "#5B2BE0", color: "#fff" } : { background: fromTeacher ? "#FFD23F" : "#fff" }}
        >
          {grouped ? null : (
            <p className="flex flex-wrap items-center gap-x-2 text-base font-black">
              <span className="break-words">{isMe ? t("Kamu") : message.senderName}</span>
              {fromTeacher && !isMe ? <span className="rounded-full bg-[#24143F] px-2.5 text-sm leading-6 text-white">{t("Guru")}</span> : null}
              {moderation?.muted ? <span className="rounded-full bg-[#EFE8D6] px-2.5 text-sm leading-6 text-[#24143F]">{t("Dibisukan")}</span> : null}
            </p>
          )}
          <p className="whitespace-pre-wrap break-words text-lg font-extrabold leading-snug [overflow-wrap:anywhere]">{body ?? t("Pesan ini sudah dihapus")}</p>
          <time dateTime={message.createdAt} className="block text-[15px]">
            {clock(message.createdAt)}
          </time>
        </div>
        {moderation?.openReports ? (
          <p className="mt-2 flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-base font-black text-[#96203A]">
            <Flag aria-hidden="true" className="h-4 w-4" strokeWidth={3} />
            {t("Dilaporkan {openReports} murid", { openReports: moderation.openReports })}
          </p>
        ) : null}
      </div>
      {canOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${isMe ? t("Hapus pesanmu") : isTeacher ? t("Atur pesan {senderName}", { senderName: message.senderName }) : t("Laporkan pesan {senderName}", { senderName: message.senderName })}, ${clock(message.createdAt)}`}
          className="eh-up grid h-11 w-11 flex-none cursor-pointer place-items-center self-center rounded-full bg-white/60 hover:bg-white"
        >
          <Ellipsis aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
        </button>
      ) : null}
    </li>
  );
}

function Composer({ path, onSent }: { path: string; onSent: () => Promise<void> }) {
  const t = useT();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // ID tetap sama saat dicoba ulang supaya pesannya tidak terkirim dua kali.
  const draftId = useRef<string | null>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const left = MESSAGE_MAX - text.length;

  async function send() {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError("");
    draftId.current ??= crypto.randomUUID();
    try {
      await api(path, { method: "POST", body: { id: draftId.current, body: text } });
      draftId.current = null;
      setText("");
      await onSent();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
      field.current?.focus();
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <FormError>{error}</FormError>
      <div className="flex items-end gap-3">
        <label className="min-w-0 flex-1">
          <span className="sr-only">{t("Tulis pesan")}</span>
          <textarea
            ref={field}
            rows={1}
            value={text}
            maxLength={MESSAGE_MAX}
            placeholder={t("Tulis pesan")}
            onChange={(event) => {
              setText(event.target.value);
              draftId.current = null;
            }}
            onKeyDown={(event) => {
              const typing = event.nativeEvent.isComposing || event.shiftKey || window.matchMedia("(pointer: coarse)").matches;
              if (event.key !== "Enter" || typing) return;
              event.preventDefault();
              void send();
            }}
            className="eh-field block max-h-36 !min-h-[56px] resize-none !rounded-[28px] !px-6 [field-sizing:content]"
          />
        </label>
        <button type="submit" disabled={busy || !text.trim()} aria-label={t("Kirim pesan")} className="eh-btn eh-btn-primary flex-none max-md:!px-5">
          {t("Kirim")}
        </button>
      </div>
      {left <= 100 ? <p className="mt-1 text-base font-extrabold">{t("Sisa {left} karakter", { left })}</p> : null}
    </form>
  );
}

function Room({ data, chat, backHref }: { data: ClassChatDTO; chat: ReturnType<typeof useClassChat>; backHref: string }) {
  const t = useT();
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [unseen, setUnseen] = useState(false);
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const olderFrom = useRef<number | null>(null);
  const { messages, isTeacher } = data;
  const newest = messages.at(-1);
  const oldest = messages[0];
  const opened = messages.find((message) => message.id === openId);

  // Pesan baru mengikuti ke bawah hanya kalau pembaca memang sedang di bawah.
  useLayoutEffect(() => {
    const box = list.current;
    if (box && (pinned.current || newest?.isMe)) box.scrollTop = box.scrollHeight;
    else setUnseen(true);
  }, [newest?.id, newest?.isMe]);

  // Pesan lama ditambahkan di atas tanpa menggeser posisi baca.
  useLayoutEffect(() => {
    const box = list.current;
    if (box && olderFrom.current !== null) box.scrollTop = box.scrollHeight - olderFrom.current;
    olderFrom.current = null;
  }, [oldest?.id]);

  function toBottom() {
    const box = list.current;
    if (box) box.scrollTop = box.scrollHeight;
  }

  async function attempt(action: () => Promise<unknown>) {
    setBusy(true);
    setNote("");
    try {
      await action();
    } catch (failure) {
      setNote(failureMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={t("Chat {className}", { className: data.className })} className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-3 pb-3 md:flex-wrap">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <Link href={backHref} className="k-stat flex-none !px-[18px]">
            {t("Kembali")}
          </Link>
          <div className="min-w-0">
            <h1 className="eh-title break-words text-[22px] md:text-[clamp(30px,3.4vw,48px)] md:!leading-none">{t("Chat {className}", { className: data.className })}</h1>
            <p className={cn("text-sm font-black leading-tight md:mt-1 md:text-base", isTeacher && "max-md:sr-only")}>{isTeacher ? t("Hanya anggota kelas ini yang bisa baca") : t("Gurumu bisa baca semua pesan di sini")}</p>
          </div>
        </div>
        {isTeacher ? (
          <button
            type="button"
            disabled={busy}
            className="eh-btn eh-btn-white eh-btn-sm flex-none max-md:!px-3"
            onClick={() =>
              void attempt(async () => {
                await api(chat.path, { method: "PATCH", body: { enabled: !data.enabled } });
                await chat.refresh();
              })
            }
          >
            {data.enabled ? t("Tutup chat") : t("Buka chat")}
          </button>
        ) : null}
      </header>

      <div className="relative min-h-0 flex-1">
        <div
          ref={list}
          role="log"
          aria-label={t("Pesan")}
          tabIndex={0}
          onScroll={(event) => {
            const box = event.currentTarget;
            pinned.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM;
            if (pinned.current) setUnseen(false);
          }}
          className="h-full overflow-y-auto overscroll-contain px-1 pb-5 pt-2 -outline-offset-4"
        >
          {data.hasOlder && oldest ? (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={busy}
                className="eh-btn eh-btn-white eh-btn-sm mb-2"
                onClick={() =>
                  void attempt(async () => {
                    const box = list.current;
                    olderFrom.current = box ? box.scrollHeight - box.scrollTop : null;
                    await chat.loadOlder(oldest.id);
                  })
                }
              >
                {t("Pesan sebelumnya")}
              </button>
            </div>
          ) : null}
          {messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-2 text-center">
              <div className="w-[170px]">
                <Fox mood="look" />
              </div>
              <h2 className="eh-title text-[32px]">{t("Belum ada pesan")}</h2>
              <p className="text-lg font-extrabold">{isTeacher ? t("Sapa muridmu, atau tulis pengumuman pertama.") : t("Sapa teman sekelasmu, atau tanya soal tugas.")}</p>
            </div>
          ) : (
            <ol>
              {messages.map((message, index) => {
                const previous = messages[index - 1];
                const newDay = !previous || dayOf(previous.createdAt) !== dayOf(message.createdAt);
                const grouped = !newDay && previous.isMe === message.isMe && previous.avatar === message.avatar && previous.senderName === message.senderName;
                return [
                  newDay ? (
                    <li key={`hari-${message.id}`} className="mt-4 text-center">
                      <span className="inline-block rounded-full bg-[#24143F] px-[18px] py-1.5 text-[15px] font-black text-white">{dayOf(message.createdAt)}</span>
                    </li>
                  ) : null,
                  <Bubble key={message.id} message={message} grouped={grouped} isTeacher={isTeacher} onOpen={() => setOpenId(message.id)} />,
                ];
              })}
            </ol>
          )}
        </div>
        <span className="sr-only" role="status" aria-live="polite">
          {unseen ? t("Pesan baru") : ""}
        </span>
        {unseen ? (
          <button type="button" onClick={toBottom} className="eh-btn eh-btn-gold eh-btn-sm eh-pop absolute bottom-3 left-1/2 -translate-x-1/2">
            {t("Pesan baru")}
          </button>
        ) : null}
      </div>

      <div data-board="1" className="k-card !rounded-[36px] p-3 md:p-3.5">
        <p role="status" className={cn("px-3 text-base font-black", chat.offline ? "text-[#96203A]" : "text-[#0F5A37]", (chat.offline || note) && "pb-2")}>
          {chat.offline ? t("Koneksinya putus. Lagi dicoba lagi.") : note}
        </p>
        {isTeacher && !data.enabled ? <p className="px-3 pb-2 text-base font-extrabold">{t("Chat lagi ditutup. Murid cuma bisa baca, kamu tetap bisa kirim pesan.")}</p> : null}
        {!isTeacher && (data.muted || !data.enabled) ? (
          <p className="px-5 py-3 text-center font-black">
            {data.muted ? t("Kamu lagi nggak bisa kirim pesan. Tanya gurumu, ya.") : t("Gurumu lagi menutup chat. Kamu masih bisa baca pesannya.")}
          </p>
        ) : (
          <Composer path={chat.path} onSent={() => {
              setNote("");
              return chat.refresh();
            }} />
        )}
      </div>

      {opened ? (
        <MessageActions
          key={opened.id}
          message={opened}
          isTeacher={isTeacher}
          path={chat.path}
          onClose={() => setOpenId(null)}
          onDone={(text) => {
            setOpenId(null);
            setNote(text);
            void chat.refresh();
          }}
        />
      ) : null}
    </section>
  );
}

export function ClassChat({ classId, backHref }: { classId: string; backHref: string }) {
  const t = useT();
  const chat = useClassChat(classId);
  // Kesalahan hanya menutup halaman saat belum ada pesan yang bisa ditampilkan.
  return (
    <Loaded state={{ data: chat.data, error: chat.error, reload: chat.reload }} loading={t("Lagi buka chat")} skeleton={<ChatSkeleton />}>
      {(data) => <Room data={data} chat={chat} backHref={backHref} />}
    </Loaded>
  );
}
