import type { ComponentProps } from "react";
import { StateMessage } from "./ui";

/** Satu pesan di tengah layar kosong: memuat, gagal, atau halaman tidak ada. */
export function FullScreen(props: ComponentProps<typeof StateMessage>) {
  return (
    <div className="eh grid min-h-dvh place-items-center bg-white p-5">
      <StateMessage {...props} />
    </div>
  );
}
