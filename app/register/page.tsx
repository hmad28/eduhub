import { RegisterForm } from "@/components/auth/RegisterForm";
import { isGoogleLoginConfigured } from "@/lib/feature-flags";
import { constructMetadata } from "@/lib/metadata";

// Ketersediaan Google dibaca saat halaman dibuka, bukan saat build.
export const dynamic = "force-dynamic";

export const metadata = constructMetadata({
  title: "Daftar",
  description: "Buat akun EduHub untuk menyimpan petualangan dan hasil latihanmu",
  noIndex: true,
});

export default function RegisterPage() {
  return <RegisterForm googleReady={isGoogleLoginConfigured()} />;
}
