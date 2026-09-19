"use client";

import { useEffect } from "react";

let lockCount = 0;

/**
 * Locks document body scroll while `locked` is true.
 * Supports nested overlays via a shared counter.
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;

    lockCount += 1;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        document.body.style.overflow = previous;
      }
    };
  }, [locked]);
}
