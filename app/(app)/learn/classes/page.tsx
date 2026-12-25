import { ClassesClient } from "@/components/eduhub/ClassesClient";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Kelas"));

export default function ClassesPage() {
  return <ClassesClient />;
}
