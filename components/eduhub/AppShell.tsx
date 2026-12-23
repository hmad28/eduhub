"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  Compass,
  FileCheck2,
  Home,
  LogOut,
  UserCircle2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  applyReducedMotionToDocument,
  readLocalPreferences,
} from "@/components/eduhub/client-api";

export interface AppShellProps {
  children: ReactNode;
}

interface NavItem {
  id: "adventures" | "library" | "classes" | "profile";
  label: string;
  href: string;
  matchPath: string;
  isPrimaryRoute: boolean;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "adventures",
    label: "Petualangan",
    href: "/learn",
    matchPath: "/learn",
    isPrimaryRoute: true,
    icon: Compass,
  },
  {
    id: "library",
    label: "Pustaka",
    href: "/settings#pustaka-materi",
    matchPath: "/settings",
    isPrimaryRoute: false,
    icon: BookOpen,
  },
  {
    id: "classes",
    label: "Kelas",
    href: "/learn#ruang-kelas",
    matchPath: "/learn",
    isPrimaryRoute: false,
    icon: Users,
  },
  {
    id: "profile",
    label: "Profil",
    href: "/settings",
    matchPath: "/settings",
    isPrimaryRoute: true,
    icon: UserCircle2,
  },
];

function isItemActive(pathname: string, item: NavItem): boolean {
  if (!item.isPrimaryRoute) return false;
  return pathname === item.matchPath || pathname.startsWith(`${item.matchPath}/`);
}

/**
 * Responsive learning shell: compact desktop sidebar and 4-item mobile bottom navigation.
 * Only one navigation landmark is visible (and in keyboard Tab order) at any breakpoint.
 */
export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname() ?? "";

  useEffect(() => {
    const localPrefs = readLocalPreferences();
    applyReducedMotionToDocument(localPrefs.reducedMotion);
  }, []);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[var(--eduhub-bg)] text-[var(--eduhub-text)]">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop Sidebar — hidden below md so it is removed from Tab order on mobile */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] px-4 py-6 md:flex">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[14px] px-2 text-lg font-extrabold text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
          >
            <Image
              src="/eduhub/icon-compass.svg"
              alt=""
              width={32}
              height={32}
              unoptimized
              aria-hidden="true"
              className="h-8 w-8 shrink-0"
            />
            <span className="font-display">EduHub</span>
          </Link>

          <nav aria-label="Navigasi belajar" className="mt-6 flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(pathname, item);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-[44px] items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2",
                    active
                      ? "bg-[var(--eduhub-primary-soft)] text-[var(--eduhub-primary-pressed)]"
                      : "text-[var(--eduhub-muted)] hover:bg-[var(--eduhub-bg)] hover:text-[var(--eduhub-text)]",
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-8 border-t border-[var(--eduhub-border)] pt-4">
            <p className="px-3.5 pb-2 text-xs font-semibold uppercase tracking-wide text-[var(--eduhub-muted)]">
              Akses Lain
            </p>
            <div className="flex flex-col gap-1">
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center gap-3 rounded-[14px] px-3.5 py-2 text-sm font-medium text-[var(--eduhub-muted)] transition-colors duration-150 hover:bg-[var(--eduhub-bg)] hover:text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
              >
                <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>UjianKu Klasik</span>
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-3 rounded-[14px] px-3.5 py-2 text-sm font-medium text-[var(--eduhub-muted)] transition-colors duration-150 hover:bg-[var(--eduhub-bg)] hover:text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Beranda</span>
              </Link>
            </div>
          </div>

          <div className="mt-auto pt-4">
            <button
              type="button"
              onClick={() => {
                void signOut({ callbackUrl: "/" });
              }}
              className="inline-flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-[14px] border border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--eduhub-text)] transition-colors duration-150 hover:bg-[var(--eduhub-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Compact Top Header */}
          <header className="flex h-16 items-center justify-between gap-2 border-b border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] px-4 md:hidden">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[14px] pr-2 text-base font-extrabold text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
            >
              <Image
                src="/eduhub/icon-compass.svg"
                alt=""
                width={28}
                height={28}
                unoptimized
                aria-hidden="true"
                className="h-7 w-7 shrink-0"
              />
              <span className="font-display">EduHub</span>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-[14px] border border-[var(--eduhub-border-strong)] px-3 text-xs font-semibold text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
              >
                UjianKu
              </Link>
              <button
                type="button"
                onClick={() => {
                  void signOut({ callbackUrl: "/" });
                }}
                aria-label="Keluar dari akun"
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-[14px] border border-[var(--eduhub-border-strong)] text-[var(--eduhub-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <main className="w-full min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 md:px-8 md:pb-10 md:pt-8">
            <div className="mx-auto w-full max-w-[1040px] min-w-0">
              {children}
            </div>
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation — hidden on md+ so it is removed from Tab order on desktop */}
      <nav
        aria-label="Navigasi bawah belajar"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] px-1 pb-[env(safe-area-inset-bottom)] pt-1 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(pathname, item);
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-[48px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 py-1.5 text-xs font-semibold transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-inset",
                active
                  ? "bg-[var(--eduhub-primary-soft)] text-[var(--eduhub-primary-pressed)]"
                  : "text-[var(--eduhub-muted)] hover:text-[var(--eduhub-text)]",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
