import { Cut } from "./parts";
import type { SpriteName } from "./sprites";

/** Nomor avatar dari server, 0 sampai 11. */
const FACES: SpriteName[] = ["av_beruang", "av_kelinci", "av_burung", "av_kucing", "av_kodok", "av_panda", "av_ayam", "r_lompat", "katak", "cacing", "jamur", "bola"];
/** Guntingan yang lebih tinggi daripada lebar. */
const TALL: readonly SpriteName[] = ["r_lompat"];

export const avatarArt = (id: number): SpriteName => FACES[id % FACES.length];

export function Avatar({ id, size }: { id: number; size: number }) {
  const art = avatarArt(id);
  return (
    <span className="grid flex-none place-items-center" style={{ width: size, height: size }}>
      <Cut name={art} width={TALL.includes(art) ? size * 0.82 : size} />
    </span>
  );
}
