import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/eduhub/Logo";
import { Art, Cloud, Fox } from "@/components/eduhub/ui";

export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="eh flex min-h-dvh bg-white">
      <div aria-hidden="true" className="relative hidden flex-[1.2] flex-col justify-center overflow-clip bg-[#C4E7FF] p-8 lg:flex">
        <Cloud className="left-[6%] top-16 w-36" />
        <Cloud className="right-[6%] top-32 w-40" delay={6} />
        <Cloud className="bottom-16 left-[10%] w-44" delay={9} />
        <div className="eh-float relative mx-auto w-full max-w-[560px]">
          <Art src="landing/hero" priority />
          <div className="absolute left-[12.5%] top-[43%] w-[17.5%]">
            <Fox />
          </div>
        </div>
      </div>
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center px-6 py-8">
        <div className="flex w-full max-w-[420px] flex-col gap-5">
          <Link href="/" aria-label="EduHub, beranda" className="flex min-h-11 items-center self-start rounded-xl">
            <Logo size={40} />
          </Link>
          <h1 className="eh-title text-[40px]">{title}</h1>
          {children}
          <p className="text-center">{footer}</p>
        </div>
      </main>
    </div>
  );
}
