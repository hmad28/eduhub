// components/ErrorBoundary.tsx
"use client";

import { Component, ReactNode } from "react";
import Link from "next/link";
import { FullScreen } from "@/components/eduhub/FullScreen";
import { useT } from "@/components/i18n/LocaleProvider";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

function CrashScreen() {
  const t = useT();
  return (
    <FullScreen
      role="alert"
      mood="encourage"
      title={t("Ada yang macet")}
      action={
        <>
          <button type="button" onClick={() => window.location.reload()} className="eh-btn eh-btn-primary">
            {t("Muat ulang")}
          </button>
          <Link href="/" className="eh-btn eh-btn-white">
            {t("Ke beranda")}
          </Link>
        </>
      }
    >
      {t("Halaman ini gagal dibuka. Coba lagi, ya.")}
    </FullScreen>
  );
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught by boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return <CrashScreen />;
    }

    return this.props.children;
  }
}
