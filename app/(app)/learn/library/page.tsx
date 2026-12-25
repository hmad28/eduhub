import { LibraryClient } from "@/components/eduhub/LibraryClient";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Pustaka"));

export default function LibraryPage() {
  return <LibraryClient />;
}
