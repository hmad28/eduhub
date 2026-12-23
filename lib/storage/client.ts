"use client";
// lib/storage/client.ts
// Helper React UploadThing bertipe untuk komponen frontend (Dzaki D2–D5).
import { generateReactHelpers } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";

export const { useUploadThing, uploadFiles } =
  generateReactHelpers<OurFileRouter>();
