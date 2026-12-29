import { ClassesClient } from "@/components/eduhub/ClassesClient";
import { GuestGate } from "@/components/eduhub/guest";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";
import { requirePageLearner } from "@/lib/page-user";

export const generateMetadata = pageMetadata(msg("Kelas"));

export default async function ClassesPage() {
  const { isGuest } = await requirePageLearner();
  if (!isGuest) return <ClassesClient />;
  const t = await getT();
  return (
    <GuestGate mood="teach" title={t("Gabung kelas butuh akun")} next="/learn/classes">
      {t("Supaya gurumu tahu siapa yang mengerjakan tugasnya. Siapkan kode kelasnya, lalu masuk.")}
    </GuestGate>
  );
}
