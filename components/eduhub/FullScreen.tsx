"use client";

import type { ComponentProps } from "react";
import { usePathname } from "next/navigation";
import { Board } from "@/components/kertas/kit";
import { PaperPage } from "@/components/kertas/PaperPage";
import { StateMessage } from "./ui";

/** Alamat yang sudah punya kerangka menu beserta kertasnya. */
const FRAMED = /^\/(learn|settings|teacher|admin|exam\/(setup|result))/;

/** Satu pesan di tengah layar kosong: gagal, atau halaman tidak ada. Di dalam kerangka, tingginya mengikuti panel. */
export function FullScreen(props: ComponentProps<typeof StateMessage>) {
  const framed = FRAMED.test(usePathname() ?? "");
  const body = (
    <div className="grid eh-panel w-full place-items-center p-[18px]">
      <Board className="w-full max-w-[560px]">
        <StateMessage {...props} />
      </Board>
    </div>
  );
  return framed ? <div className="eh krt">{body}</div> : <PaperPage papers={["#2F6BFF", "#3D97FF", "#45BBFF"]} phase={1.4} bare>{body}</PaperPage>;
}
