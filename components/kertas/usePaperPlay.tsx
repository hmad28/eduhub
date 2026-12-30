"use client";

import { useEffect, useRef, type RefObject } from "react";
import { msg } from "@/lib/i18n/translate";
import { useT } from "@/components/i18n/LocaleProvider";

/** Ucapan tiap tokoh waktu diklik. Bergantian dari atas ke bawah. */
const LINES: Record<string, string[]> = {
  r_lompat: [msg("Hai! Yuk mulai."), msg("Hup! Tinggi, kan?"), msg("Main bareng, yuk!")],
  r_teropong: [msg("Aku lihat ada ilmu di sana!"), msg("Wah, jauh juga ya."), msg("Petualangan berikutnya ke mana?")],
  r_ajar: [msg("Coba tanya aku apa aja."), msg("Pelan-pelan, pasti paham."), msg("Siap belajar?")],
  r_baca: [msg("Ssst, lagi seru bacanya."), msg("Satu halaman lagi, ya."), msg("Buku ini bagus, lho.")],
  r_tulis: [msg("Kucatat dulu, ya."), msg("Salah itu biasa."), msg("Catatanmu mana?")],
  r_joget: [msg("Asyik! Joget dulu."), msg("Kita berhasil!"), msg("Musiknya kencengin!")],
  r_jalan: [msg("Ayo, posnya udah dekat."), msg("Ransel siap!"), msg("Ikuti aku!")],
  katak: [msg("Krok! Belalang itu enak."), msg("Aku amfibi, lho.")],
  elang: [msg("Aku di puncak rantai makanan.")],
  kupu: [msg("Aku dulunya ulat, lho.")],
  cacing: [msg("Aku bikin tanah jadi gembur."), msg("Eh, geli!")],
  jamur: [msg("Aku ini pengurai.")],
  kubus: [msg("Balok dan kubus sama-sama punya 6 sisi.")],
  tabung: [msg("Alasku lingkaran.")],
  limas: [msg("Puncakku cuma satu.")],
  kerucut: [msg("Puncakku cuma satu.")],
};

export type Say = (name: string, x: number, y: number) => void;

/** Memutar ulang animasi CSS dengan memasang lagi atributnya. */
function replay(element: HTMLElement, attribute: string, value: string, duration: number, timers: Set<ReturnType<typeof setTimeout>>) {
  element.removeAttribute(attribute);
  void element.offsetWidth;
  element.setAttribute(attribute, value);
  const timer = setTimeout(() => {
    element.removeAttribute(attribute);
    timers.delete(timer);
  }, duration);
  timers.add(timer);
}

/**
 * Menghidupkan guntingan di dalam root: benda bergerak saat diklik, tokoh berganti ekspresi dan bicara,
 * dan bagian bertanda data-watch baru berdiri waktu terlihat.
 */
export function usePaperPlay(root: RefObject<HTMLElement | null>, /** Seberapa jauh bagiannya harus masuk layar sebelum berdiri. */ depth = "-6%") {
  const t = useT();
  const bubble = useRef<HTMLDivElement>(null);
  const say = useRef<Say>(() => undefined);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const turns = new Map<string, number>();
    let hide: ReturnType<typeof setTimeout> | undefined;

    say.current = (name, x, y) => {
      const lines = LINES[name];
      const box = bubble.current;
      if (!lines || !box) return;
      const turn = turns.get(name) ?? 0;
      turns.set(name, turn + 1);
      box.textContent = t(lines[turn % lines.length]);
      box.style.left = `${Math.max(135, Math.min(innerWidth - 135, x))}px`;
      box.style.top = `${Math.max(96, y)}px`;
      box.dataset.on = "1";
      clearTimeout(hide);
      hide = setTimeout(() => (box.dataset.on = "0"), 1900);
    };

    const acts = new WeakMap<Element, number>();
    const press = (event: MouseEvent) => {
      const target = event.target as Element;
      const face = target.closest<HTMLElement>("[data-face]");
      if (face) {
        const act = acts.get(face) ?? 0;
        acts.set(face, act + 1);
        replay(face, "data-act", String(act % 3), 1500, timers);
        const box = face.getBoundingClientRect();
        if (!target.closest("a, button")) say.current(face.dataset.face ?? "", box.left + box.width / 2, box.top - box.height * 0.24);
        return;
      }
      const thing = target.closest<HTMLElement>(".k-cut[data-move]");
      if (thing) replay(thing, "data-hit", "1", 850, timers);
    };
    element.addEventListener("click", press);

    let sight: IntersectionObserver | undefined;
    let arrivals: MutationObserver | undefined;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.reducedMotion !== "true") {
      element.setAttribute("data-alive", "1");
      const seen = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            (entry.target as HTMLElement).dataset.shown = "1";
            seen.unobserve(entry.target);
          }),
        { rootMargin: `0px 0px ${depth} 0px` }
      );
      sight = seen;
      const watch = () => element.querySelectorAll("[data-watch]:not([data-shown])").forEach((section) => seen.observe(section));
      watch();
      // Isi halaman bisa datang belakangan, misalnya setelah datanya sampai.
      arrivals = new MutationObserver(watch);
      arrivals.observe(element, { childList: true, subtree: true });
    }
    return () => {
      element.removeEventListener("click", press);
      element.removeAttribute("data-alive");
      sight?.disconnect();
      arrivals?.disconnect();
      timers.forEach(clearTimeout);
      clearTimeout(hide);
    };
  }, [root, t, depth]);

  return { say, bubble: <div ref={bubble} className="k-say" data-on="0" role="status" /> };
}
