import { RegisterForm } from "@/components/auth/RegisterForm";
import { safeInternalRedirectPath } from "@/lib/authz/errors";
import { isGoogleLoginConfigured } from "@/lib/feature-flags";
import { constructMetadata } from "@/lib/metadata";
import { getT } from "@/lib/i18n/server";

// Ketersediaan Google dibaca saat halaman dibuka, bukan saat build.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({
    title: t("Daftar"),
    description: t("Buat akun EduHub untuk menyimpan petualangan dan hasil latihanmu"),
    noIndex: true,
  });
}

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <RegisterForm googleReady={isGoogleLoginConfigured()} nextPath={safeInternalRedirectPath(next, "/learn")} />;
}
