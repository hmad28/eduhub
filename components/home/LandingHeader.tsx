"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/eduhub/Logo";
import { chooseLanguage } from "@/components/i18n/LanguageSwitch";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";

const LINKS = [
  { href: "#pelajaran", label: msg("Semua mapel") },
  { href: "#siapa", label: msg("Untuk siapa") },
  { href: "#sumber", label: msg("Sumber materi") },
  { href: "#guru", label: msg("Untuk guru") },
];
const MORE = [
  { href: "#cara", label: msg("Cara kerja") },
  { href: "#ujian", label: msg("Latihan ujian") },
];

export function LandingHeader({ compact, solid, dark }: { compact: boolean; /** Diberi latar setelah melewati cerita. */ solid: boolean; dark: boolean }) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const other = locale === "id" ? ({ code: "en", name: "English" } as const) : ({ code: "id", name: "Indonesia" } as const);
  const ink = dark ? "#2A1A4A" : "#FFFFFF";
  return (
    <header
      className="k-top"
      data-solid={solid ? "1" : "0"}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <div className="k-top-bar">
        <a className="k-logo" href="#atas" aria-label={t("EduHub, ke awal")} style={{ textDecoration: "none", marginLeft: -12 }}>
          <span style={{ display: "inline-flex", padding: "8px 16px 8px 12px", borderRadius: 999, background: "#FFFFFF" }}>
            <Logo size={28} />
          </span>
        </a>
        <nav aria-label={t("Utama")} style={{ display: "flex", alignItems: "center", gap: 2 }}>
          {compact
            ? null
            : LINKS.map((item) => (
                <a key={item.href} className="k-navlink" href={item.href} style={{ color: ink }}>
                  {t(item.label)}
                </a>
              ))}
          {compact ? null : (
            <button type="button" className="k-navlink" lang={other.code} onClick={() => void chooseLanguage(other.code)} style={{ color: ink, cursor: "pointer" }}>
              {other.name}
            </button>
          )}
          <Link className="k-btn" href="/login" style={{ display: "inline-flex", alignItems: "center", minHeight: 48, padding: "0 22px", borderRadius: 999, background: "#24143F", color: "#FFFFFF", fontWeight: 900, fontSize: 17, textDecoration: "none" }}>
            {t("Masuk")}
          </Link>
          {compact ? (
            <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("Menu")} style={{ width: 48, height: 48, marginLeft: 6, borderRadius: "50%", background: "#FFFFFF", color: "#24143F", cursor: "pointer", display: "grid", placeItems: "center" }}>
              {open ? <X aria-hidden="true" size={24} strokeWidth={3} /> : <Menu aria-hidden="true" size={24} strokeWidth={3} />}
            </button>
          ) : null}
        </nav>
      </div>
      {compact && open ? (
        <nav className="k-top-menu" aria-label={t("Menu")} style={{ display: "flex" }}>
          {[...LINKS, ...MORE].map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {t(item.label)}
            </a>
          ))}
          <button type="button" lang={other.code} onClick={() => void chooseLanguage(other.code)} style={{ display: "flex", alignItems: "center", minHeight: 50, padding: "0 14px", color: "#24143F", fontWeight: 900, fontSize: 18, cursor: "pointer" }}>
            {other.name}
          </button>
        </nav>
      ) : null}
    </header>
  );
}
