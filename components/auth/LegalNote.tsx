import Link from "next/link";
import { useT } from "@/components/i18n/LocaleProvider";

const LINK = "eh-link inline-block py-2.5";

/** Persetujuan yang tampil sebelum orang masuk atau mendaftar. */
export function LegalNote() {
  const t = useT();
  return (
    <p className="text-center text-base text-[#4A4C66]">
      {t("Dengan lanjut, kamu setuju dengan")}{" "}
      <Link href="/terms" className={LINK}>
        {t("Syarat pakai")}
      </Link>{" "}
      {t("dan")}{" "}
      <Link href="/privacy" className={LINK}>
        {t("Kebijakan privasi")}
      </Link>
    </p>
  );
}
