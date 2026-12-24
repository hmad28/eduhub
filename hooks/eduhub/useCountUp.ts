"use client";

import { useEffect, useState } from "react";
import { useReducedMotionPref } from "./useReducedMotionPref";

/** Angka naik dari nol sampai nilainya. Langsung penuh saat gerak dikurangi. */
export function useCountUp(goal: number): number {
  const reduced = useReducedMotionPref();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduced || value >= goal) return;
    const timer = setTimeout(() => setValue(value + Math.ceil(goal / 12)), value ? 75 : 900);
    return () => clearTimeout(timer);
  }, [goal, reduced, value]);
  return reduced ? goal : Math.min(goal, value);
}
