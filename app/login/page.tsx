import { LoginForm } from "@/components/auth/LoginForm";
import { safeInternalRedirectPath } from "@/lib/authz/errors";
import { isGoogleLoginConfigured } from "@/lib/feature-flags";
import { constructMetadata } from "@/lib/metadata";

export const metadata = constructMetadata({
  title: "Masuk",
  description: "Masuk ke EduHub untuk melanjutkan petualangan belajar dan latihan UjianKu",
  noIndex: true,
});

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const nextPath = safeInternalRedirectPath(next, "/learn");
  return <LoginForm urlError={error} nextPath={nextPath} googleReady={isGoogleLoginConfigured()} />;
}
