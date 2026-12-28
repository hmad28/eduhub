import type { ReactNode } from "react";
import Link from "next/link";
import { StateMessage } from "@/components/eduhub/ui";
import { TeacherHeader } from "@/components/eduhub/teacher/TeacherHeader";
import { StudioAppBar, StudioFrame, StudioTabs } from "@/components/eduhub/teacher/StudioBars";
import { isSuperadmin, isTeacher, requirePageUser } from "@/lib/page-user";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Studio guru"));

export default async function TeacherLayout({ children }: { children: ReactNode }) {
  const t = await getT();
  const { userId, name } = await requirePageUser();
  const [allowed, superadmin] = await Promise.all([isTeacher(userId), isSuperadmin(userId)]);
  return (
    <StudioFrame>
      <TeacherHeader name={name} />
      <StudioAppBar />
      <main className="mx-auto flex max-w-[1120px] flex-col gap-9 px-5 pb-10 pt-4 max-md:gap-6 md:px-7 md:pb-16 md:pt-8">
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
      <StudioTabs isTeacher={allowed} isSuperadmin={superadmin} />
    </StudioFrame>
  );
}
