"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { applyReducedMotionToDocument, readLocalPreferences } from "@/components/eduhub/client-api";
import { cn } from "@/lib/utils";
import { PaperLayers, type Papers } from "./parts";
import { usePaperPlay } from "./usePaperPlay";

/** Halaman tanpa menu di atas kertas berlapis: masuk, daftar, dan pilih kelas. */
export function PaperPage({ papers, phase, ink = "#24143F", className, bare = false, children }: { papers: Papers; phase: number; ink?: string; className?: string; /** Isinya mengatur jarak sendiri, misalnya karena punya kepala dan kaki yang menempel. */ bare?: boolean; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const { bubble } = usePaperPlay(root);
  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);
  return (
    <div ref={root} className="eh krt relative min-h-dvh overflow-x-clip" style={{ background: papers[0], color: ink }}>
      <div className="max-md:hidden">
        <PaperLayers papers={papers} phase={phase} />
      </div>
      <div className="md:hidden">
        <PaperLayers papers={papers} phase={phase} compact />
      </div>
      {bubble}
      <div data-watch="1" suppressHydrationWarning className={cn("relative flex min-h-dvh flex-col", !bare && "mx-auto max-w-[1240px] px-[18px] pb-10 pt-[18px] md:px-10 md:pb-[60px] md:pt-[34px]", className)}>
        {children}
      </div>
    </div>
  );
}
