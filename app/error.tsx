// app/error.tsx
"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Link from "next/link";
import { useT } from "@/components/i18n/LocaleProvider";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT();
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="card p-8 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-danger-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle className="w-8 h-8 text-danger-600" />
        </div>

        <h2 className="text-display text-2xl text-gray-900 mb-2">
          {t("Terjadi Kesalahan")}
        </h2>
        <p className="text-gray-600 mb-6">
          {t("Maaf, terjadi kesalahan yang tidak terduga. Silakan coba lagi.")}
        </p>

        {error.digest && (
          <p className="text-xs text-gray-400 mb-6 font-mono">
            Error ID: {error.digest}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={reset} className="btn-primary">
            <RefreshCw className="w-4 h-4" />
            {t("Coba lagi")}
          </button>
          <Link href="/" className="btn-secondary">
            <Home className="w-4 h-4" />
            {t("Ke Beranda")}
          </Link>
        </div>
      </div>
    </div>
  );
}
