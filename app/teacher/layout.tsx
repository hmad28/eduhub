import type { ReactNode } from "react";
import Link from "next/link";
import { Board } from "@/components/kertas/kit";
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
      <main className="mx-auto flex max-w-[1280px] flex-col gap-[26px] px-[18px] pb-10 pt-6 md:px-[50px] md:pb-20 md:pt-[34px]">
        {allowed ? (
          children
        ) : (
          <Board>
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
          </Board>
        )}
      </main>
      <StudioTabs isTeacher={allowed} isSuperadmin={superadmin} />
    </StudioFrame>
  );
}
