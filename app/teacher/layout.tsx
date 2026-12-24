import type { ReactNode } from "react";
import Link from "next/link";
import { StateMessage } from "@/components/eduhub/ui";
import { TeacherHeader } from "@/components/eduhub/teacher/TeacherHeader";
import { isTeacher, requirePageUser } from "@/lib/page-user";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Studio guru"));

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const t = await getT();
  const { userId, name } = await requirePageUser();
  const allowed = await isTeacher(userId);
  return (
    <div className="eh min-h-dvh bg-white">
      <TeacherHeader name={name} />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-9 px-5 pb-16 pt-8 md:px-7">
        {allowed ? (
          children
        ) : (
          <StateMessage
            title={t("Studio ini khusus guru")}
            action={
              <Link href="/learn" className="eh-btn eh-btn-primary">
                {t("Ke halaman belajar")}
              </Link>
            }
          >
            {t("Akunmu belum punya akses guru. Kalau kamu memang mengajar, minta pengelola EduHub di sekolahmu untuk mengaktifkannya.")}
          </StateMessage>
        )}
      </main>
    </div>
  );
}
