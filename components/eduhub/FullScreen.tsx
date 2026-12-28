import type { ComponentProps } from "react";
import { StateMessage } from "./ui";

/** Satu pesan di tengah layar kosong: gagal, atau halaman tidak ada. Di dalam kerangka, tingginya mengikuti panel. */
export function FullScreen(props: ComponentProps<typeof StateMessage>) {
  return (
    <div className="eh grid eh-panel place-items-center bg-white p-5">
      <StateMessage {...props} />
    </div>
  );
}
