// Mesin gulir halaman depan: mengubah posisi gulir jadi angka untuk buku, dan membuat rodanya meluncur.
import type { Book } from "./scene";

export interface StoryState {
  /** Bab yang teksnya tampil, -1 di antara dua bab. */
  shown: number;
  /** Bab terdekat, untuk tab. */
  current: number;
  /** Bukunya sedang ditinggalkan menuju bagian berikutnya. */
  leaving: boolean;
  /** Sudah melewati cerita, jadi kepala halamannya diberi latar. */
  solid: boolean;
}

export const FIRST_STATE: StoryState = { shown: 0, current: 0, leaving: false, solid: false };

const LAST = 5;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export class StoryEngine {
  private book: Book | null = null;
  private state = FIRST_STATE;
  private frame = 0;
  private gliding: "wheel" | "jump" | null = null;
  private target = 0;
  private readonly calmQuery = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly near: HTMLElement[];
  private readonly story: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly trail: HTMLElement | null;
  private readonly cleanup: (() => void)[] = [];

  constructor(
    private readonly root: HTMLElement,
    private readonly onChange: (state: StoryState) => void
  ) {
    this.story = root.querySelector<HTMLElement>("[data-story]")!;
    this.stage = root.querySelector<HTMLElement>("[data-stage]")!;
    this.trail = root.querySelector<HTMLElement>("[data-trail]");
    this.near = [...root.querySelectorAll<HTMLElement>("[data-g]")];

    const listen = <K extends keyof WindowEventMap>(type: K, handler: (event: WindowEventMap[K]) => void, options?: AddEventListenerOptions) => {
      addEventListener(type, handler, options);
      this.cleanup.push(() => removeEventListener(type, handler, options));
    };
    listen("scroll", this.read, { passive: true });
    listen("resize", this.read);
    listen("pointerdown", this.stop, { passive: true });
    listen("keydown", this.stop);
    listen("pointermove", (event) => {
      if (!this.calm && event.pointerType === "mouse") root.style.setProperty("--mx", ((event.clientX / innerWidth) * 2 - 1).toFixed(3));
    }, { passive: true });
    root.addEventListener("wheel", this.wheel, { passive: false });
    root.addEventListener("click", this.follow);
    this.calmQuery.addEventListener("change", this.settle);

    // Gulir halus bawaan browser akan berebut dengan luncuran di bawah.
    const page = document.documentElement;
    const before = page.style.scrollBehavior;
    page.style.scrollBehavior = "auto";
    this.cleanup.push(() => {
      root.removeEventListener("wheel", this.wheel);
      root.removeEventListener("click", this.follow);
      this.calmQuery.removeEventListener("change", this.settle);
      page.style.scrollBehavior = before;
    });
    this.read();
  }

  get calm() {
    return this.calmQuery.matches || document.documentElement.dataset.reducedMotion === "true";
  }

  attach(book: Book | null) {
    this.book = book;
    this.read();
  }

  destroy() {
    this.stop();
    this.cleanup.forEach((undo) => undo());
  }

  goTo(chapter: number) {
    const { top, step } = this.measure();
    this.glide(top + chapter * step + 2);
  }

  private settle = () => {
    this.book?.kalem(this.calm);
    this.read();
  };

  private measure() {
    const box = this.story.getBoundingClientRect();
    return { top: box.top, step: Math.max(1, (box.height - innerHeight) / 5.9), bottom: box.bottom };
  }

  private read = () => {
    const { top, step, bottom } = this.measure();
    const raw = clamp(-top / step, 0, LAST);
    const from = Math.min(LAST - 1, Math.floor(raw));
    const part = raw - from;
    // Tiap bab berhenti sebentar supaya sempat dilihat, baru halamannya dibalik.
    let progress = from + part ** 3 * (part * (part * 6 - 15) + 10);
    if (this.calm) progress = Math.round(progress);
    this.book?.ke(progress);
    this.parallax();

    let leave = clamp((-top / step - 5.12) / 0.36, 0, 1);
    if (this.calm) leave = leave > 0.3 ? 1 : 0;
    this.stage.style.setProperty("--m", String(leave));
    this.book?.masuk(leave);

    const leaving = leave > 0.12;
    const current = Math.round(progress);
    const offset = progress - current;
    const next: StoryState = {
      current,
      leaving,
      shown: !leaving && offset < 0.27 && offset > -0.2 ? current : -1,
      solid: bottom - innerHeight * 0.8 < 90,
    };
    if ((Object.keys(next) as (keyof StoryState)[]).some((key) => next[key] !== this.state[key])) {
      this.state = next;
      this.onChange(next);
    }
  };

  private parallax() {
    const height = innerHeight;
    if (!this.calm) {
      for (const item of this.near) {
        // Awan dan bulan ikut induknya, karena geserannya sendiri akan mengacaukan hitungan.
        const box = (item.classList.contains("k-cloud") ? item.parentElement! : item).getBoundingClientRect();
        if (box.bottom < -300 || box.top > height + 300) continue;
        const amount = ((box.top + box.bottom) / 2 - height / 2) / (height / 2 + box.height / 2);
        item.style.setProperty("--g", clamp(amount, -1.2, 1.2).toFixed(3));
      }
    }
    const box = this.trail?.getBoundingClientRect();
    if (!this.trail || !box || box.bottom < 0 || box.top > height) return;
    const path = this.trail.querySelector("path")!;
    const view = this.trail.querySelector("svg")!.viewBox.baseVal;
    const walker = this.trail.querySelector<HTMLElement>("[data-walker]")!;
    const amount = this.calm ? 0.14 : clamp((height * 0.72 - box.top) / (box.height * 0.95), 0.03, 1);
    const point = path.getPointAtLength(path.getTotalLength() * amount);
    walker.style.left = `${(point.x / view.width) * 100}%`;
    walker.style.top = `${(point.y / view.height) * 100}%`;
  }

  private stop = () => {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.gliding = null;
  };

  /** Roda tetikus mengejar titik tujuan, bukan loncat per takik. */
  private wheel = (event: WheelEvent) => {
    if (this.calm || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const page = document.scrollingElement!;
    const max = page.scrollHeight - page.clientHeight;
    const delta = event.deltaY * (event.deltaMode === 1 ? 34 : event.deltaMode === 2 ? innerHeight : 1);
    if ((delta < 0 && page.scrollTop <= 0) || (delta > 0 && page.scrollTop >= max - 1)) return;
    event.preventDefault();
    const running = this.gliding === "wheel";
    this.target = clamp((running ? this.target : page.scrollTop) + clamp(delta, -420, 420), 0, max);
    if (running) return;
    this.stop();
    this.gliding = "wheel";
    let y = page.scrollTop;
    let last = performance.now();
    const step = (now: number) => {
      const seconds = clamp((now - last) / 1000, 0, 0.05);
      last = now;
      y += (this.target - y) * (1 - Math.exp(-seconds * 7.5));
      if (Math.abs(this.target - y) < 0.5) y = this.target;
      page.scrollTop = y;
      if (y === this.target) this.stop();
      else this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  };

  private glide(distance: number) {
    const page = document.scrollingElement!;
    const from = page.scrollTop;
    const to = clamp(from + distance, 0, page.scrollHeight - page.clientHeight);
    this.stop();
    if (this.calm) {
      page.scrollTop = to;
      return;
    }
    const duration = clamp(500 + Math.abs(to - from) * 0.16, 700, 1700);
    const start = performance.now();
    this.gliding = "jump";
    const step = (now: number) => {
      const amount = clamp((now - start) / duration, 0, 1);
      const eased = amount < 0.5 ? 4 * amount ** 3 : 1 - (-2 * amount + 2) ** 3 / 2;
      page.scrollTop = from + (to - from) * eased;
      if (amount < 1) this.frame = requestAnimationFrame(step);
      else this.stop();
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Tautan ke bagian di halaman ini meluncur, lalu fokusnya ikut pindah. */
  private follow = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const section = link && document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    this.glide(section.getBoundingClientRect().top - (parseFloat(getComputedStyle(section).scrollMarginTop) || 0));
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  };
}
