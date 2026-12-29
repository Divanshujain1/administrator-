"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PACEE_EASE, PACEE_SPRING } from "@/components/MotionPrimitives";

const SPLASH_KEY = "pacee_splash_seen_v1";

export default function SplashScreen() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SPLASH_KEY)) return;
      window.sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      return;
    }

    const startTimer = window.setTimeout(() => setShow(true), 0);
    const hideTimer = window.setTimeout(() => setShow(false), 850);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          className="pacee-splash"
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.36, ease: PACEE_EASE }}
        >
          <img
            src="/assets/sports/padel.jpg"
            alt=""
            className="pacee-splash-bg"
          />
          <div className="pacee-splash-scrim" />
          <motion.div
            className="pacee-splash-content"
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={PACEE_SPRING}
          >
            <img
              src="/assets/pacee-mark.png"
              alt="PACEE"
              className="pacee-splash-mark"
            />
            <span className="pacee-splash-word">PACEE</span>
            <span className="pacee-splash-tag">Never play alone again</span>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
