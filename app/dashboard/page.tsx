import { redirect } from "next/navigation";

/** Alamat lama riwayat UjianKu. Isinya sekarang ada di profil. */
export default function DashboardPage() {
  redirect("/settings?tab=ujian");
}
