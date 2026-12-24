// app/loading.tsx
"use client";

import { useT } from "@/components/i18n/LocaleProvider";

export default function Loading() {
  const t = useT();
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-4">
          <div className="absolute inset-0 border-4 border-primary-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-primary-600 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="text-gray-600 font-medium">{t("Memuat...")}</p>
      </div>
    </div>
  );
}
