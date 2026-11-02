import { useEffect, type RefObject } from "react";

const MOBILE_QUERY = "(max-width: 680px)";
const AUTO_ADVANCE_MS = 15_000;
const INTERACTION_IDLE_MS = 700;

/** Adds a pauseable, mobile-only auto-advance to a horizontally scrollable landing section. */
export function useLandingAutoScroll<T extends HTMLElement>(
  rootRef: RefObject<T | null>,
  itemSelector: string,
  itemCount: number,
  resetKey?: string | number,
): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || itemCount < 2) return;

    const mobile = window.matchMedia(MOBILE_QUERY);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | null = null;
    let interacting = false;
    let sectionVisible = false;
    let ignoreScrollUntil = 0;

    const clearTimer = () => {
      if (timer === null) return;
      window.clearTimeout(timer);
      timer = null;
    };

    if (resetKey !== undefined) root.scrollTo({ left: 0, behavior: "auto" });

    const canAdvance = () =>
      mobile.matches &&
      !reducedMotion.matches &&
      !document.hidden &&
      sectionVisible &&
      !interacting &&
      root.querySelectorAll(itemSelector).length > 1;

    const schedule = (delay = AUTO_ADVANCE_MS) => {
      clearTimer();
      if (!canAdvance()) return;

      timer = window.setTimeout(() => {
        timer = null;
        advance();
      }, delay);
    };

    const advance = () => {
      if (!canAdvance()) return;

      const items = Array.from(root.querySelectorAll<HTMLElement>(itemSelector));
      if (items.length < 2) return;

      const rootBounds = root.getBoundingClientRect();
      const center = rootBounds.left + root.clientWidth / 2;
      let currentIndex = 0;
      let currentDistance = Number.POSITIVE_INFINITY;

      items.forEach((item, index) => {
        const bounds = item.getBoundingClientRect();
        const distance = Math.abs(bounds.left + bounds.width / 2 - center);
        if (distance < currentDistance) {
          currentDistance = distance;
          currentIndex = index;
        }
      });

      const next = items[(currentIndex + 1) % items.length];
      const left = root.scrollLeft + next.getBoundingClientRect().left - rootBounds.left;
      ignoreScrollUntil = performance.now() + 1200;
      root.scrollTo({ left, behavior: "smooth" });
      schedule();
    };

    const pauseForInteraction = () => {
      interacting = true;
      clearTimer();
    };

    const resumeAfterInteraction = () => {
      if (!interacting) return;
      clearTimer();
      timer = window.setTimeout(() => {
        timer = null;
        interacting = false;
        schedule();
      }, INTERACTION_IDLE_MS);
    };

    const onScroll = () => {
      if (performance.now() < ignoreScrollUntil) return;
      pauseForInteraction();
      resumeAfterInteraction();
    };

    const onVisibilityChange = () => schedule();
    const onMediaChange = () => schedule();
    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          sectionVisible = entry.isIntersecting;
          schedule();
        });

    if (!observer) sectionVisible = true;
    else observer.observe(root);

    root.addEventListener("pointerdown", pauseForInteraction, { passive: true });
    window.addEventListener("pointerup", resumeAfterInteraction, { passive: true });
    window.addEventListener("pointercancel", resumeAfterInteraction, { passive: true });
    root.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    mobile.addEventListener("change", onMediaChange);
    reducedMotion.addEventListener("change", onMediaChange);
    schedule();

    return () => {
      clearTimer();
      root.removeEventListener("pointerdown", pauseForInteraction);
      window.removeEventListener("pointerup", resumeAfterInteraction);
      window.removeEventListener("pointercancel", resumeAfterInteraction);
      root.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      mobile.removeEventListener("change", onMediaChange);
      reducedMotion.removeEventListener("change", onMediaChange);
      observer?.disconnect();
    };
  }, [itemCount, itemSelector, resetKey, rootRef]);
}
