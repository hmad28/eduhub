import { headers } from "next/headers";
import { landingChapterCount, landingSubjects } from "@/lib/landing-subjects";
import { LandingBook } from "./LandingBook";

/** Halaman depan: buku pop-up yang dibuka sambil menggulir, lalu bagian-bagian penjelasannya. */
export async function LandingPage() {
  // Tebakan awal supaya HP langsung mendapat susunan yang benar. Browser membetulkannya sendiri kalau meleset.
  const phone = /Mobi|Android/i.test((await headers()).get("user-agent") ?? "");
  return <LandingBook subjects={landingSubjects} chapterCount={landingChapterCount} startCompact={phone} />;
}
