import { AdminDashboard } from "@/components/eduhub/admin/AdminDashboard";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";
import { isTeacher, requirePageUser } from "@/lib/page-user";

export const generateMetadata = pageMetadata(msg("Superadmin"));

export default async function AdminPage() {
  const { userId } = await requirePageUser();
  return <AdminDashboard isTeacher={await isTeacher(userId)} />;
}
