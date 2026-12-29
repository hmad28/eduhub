"use client";

import { createContext, useContext, type ReactNode } from "react";

/** "guest" sudah punya sesi coba; "none" belum masuk dan belum mulai mencoba. */
export type Viewer = "account" | "guest" | "none";

const ViewerContext = createContext<Viewer>("none");

export function ViewerProvider({ viewer, children }: { viewer: Viewer; children: ReactNode }) {
  return <ViewerContext value={viewer}>{children}</ViewerContext>;
}

export const useViewer = () => useContext(ViewerContext);
