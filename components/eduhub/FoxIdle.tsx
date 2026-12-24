"use client";

import { useEffect, useRef } from "react";

/** Rubah melambai. Digambar langsung, bukan lewat berkas gambar, supaya matanya bisa mengikuti kursor. */
export function FoxIdle() {
  const eyes = useRef<SVGGElement>(null);
  useEffect(() => {
    const follow = (event: PointerEvent) => {
      const pair = eyes.current;
      if (!pair) return;
      const box = pair.getBoundingClientRect();
      const x = event.clientX - box.left - box.width / 2;
      const y = event.clientY - box.top;
      const distance = Math.hypot(x, y) || 1;
      const reach = Math.min(3, distance / 60);
      pair.style.transform = `translate(${((x / distance) * reach).toFixed(2)}px, ${((y / distance) * reach).toFixed(2)}px)`;
    };
    addEventListener("pointermove", follow, { passive: true });
    return () => removeEventListener("pointermove", follow);
  }, []);
  return (
    <svg viewBox="7 6 143 177" fill="none" className="eh-fox-idle absolute inset-0 h-full w-full overflow-visible">
      <ellipse cx="80" cy="164" rx="38" ry="7" fill="#E8E5F8" />
      <g className="fx-tail">
        <path d="M46 138C26 136 16 120 20 102C23 90 34 86 42 94C48 100 50 116 52 132Z" fill="#F59E0B" stroke="#24243A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M20 104C22 92 31 87 38 92C36 101 29 107 20 108Z" fill="#FFF7ED" stroke="#24243A" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      <path d="M52 104C52 96 108 96 108 104L114 148C114 155 106 160 96 160H64C54 160 46 155 46 148L52 104Z" fill="#F59E0B" stroke="#24243A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M64 114C64 108 96 108 96 114L99 152C99 156 93 159 80 159C67 159 61 156 61 152L64 114Z" fill="#FFF7ED" />
      <rect x="54" y="150" width="18" height="12" rx="6" fill="#24243A" />
      <rect x="88" y="150" width="18" height="12" rx="6" fill="#24243A" />
      <path d="M52 114C42 118 39 128 44 134C48 138 55 135 58 128" fill="#F59E0B" stroke="#24243A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g className="fx-wave">
        <path d="M108 112C120 104 131 92 128 82C126 75 117 77 113 86L106 102" fill="#F59E0B" stroke="#24243A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="125" cy="82" r="5" fill="#FFF7ED" stroke="#24243A" strokeWidth="2.5" />
        <path d="M135 74C138 78 139 83 137 88" stroke="#6346D9" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <g className="fx-head">
        <path d="M44 54L38 22C37.5 19 40.5 17 43 18.5L68 34Z" fill="#F59E0B" stroke="#24243A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M47 47L43 26L61 37Z" fill="#FFF7ED" />
        <path d="M116 54L122 22C122.5 19 119.5 17 117 18.5L92 34Z" fill="#F59E0B" stroke="#24243A" strokeWidth="3" strokeLinejoin="round" />
        <path d="M113 47L117 26L99 37Z" fill="#FFF7ED" />
        <path d="M38 66C38 44 56 32 80 32C104 32 122 44 122 66C122 88 104 102 80 102C56 102 38 88 38 66Z" fill="#F59E0B" stroke="#24243A" strokeWidth="3" />
        <path d="M41 72C49 68 59 71 67 78C72 82 76 83 80 83C84 83 88 82 93 78C101 71 111 68 119 72C116 90 100 101 80 101C60 101 44 90 41 72Z" fill="#FFF7ED" />
        <ellipse cx="53" cy="79" rx="6" ry="3.5" fill="#FB7185" fillOpacity="0.35" />
        <ellipse cx="107" cy="79" rx="6" ry="3.5" fill="#FB7185" fillOpacity="0.35" />
        <g className="fx-blink">
          <g ref={eyes}>
            <circle cx="63" cy="64" r="5" fill="#24243A" />
            <circle cx="64.5" cy="62" r="1.8" fill="#FFFFFF" />
            <circle cx="97" cy="64" r="5" fill="#24243A" />
            <circle cx="98.5" cy="62" r="1.8" fill="#FFFFFF" />
          </g>
        </g>
        <ellipse cx="80" cy="76" rx="4.5" ry="3.2" fill="#24243A" />
        <path d="M74 84C77 88 83 88 86 84" stroke="#24243A" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="M46 95C60 104 100 104 114 95C116 102 113 109 107 112C93 118 67 118 53 112C47 109 44 102 46 95Z" fill="#6346D9" stroke="#24243A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M84 109L97 108L102 132C102.5 134.5 100.6 137 98 137H88C85.6 137 83.8 134.9 84.1 132.5L84 109Z" fill="#6346D9" stroke="#24243A" strokeWidth="3" strokeLinejoin="round" />
      <path d="M84.3 128H101.2" stroke="#167A4B" strokeWidth="4" strokeLinecap="round" />
      <path d="M92 114L93.4 117L96.7 117.5L94.3 119.8L94.9 123L92 121.5L89.1 123L89.7 119.8L87.3 117.5L90.6 117L92 114Z" fill="#F8B83E" stroke="#24243A" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}
