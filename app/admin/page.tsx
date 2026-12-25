import { AdminDashboard } from "@/components/eduhub/admin/AdminDashboard";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Superadmin"));

export default function AdminPage() {
  return <AdminDashboard />;
}
