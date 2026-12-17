"use client";

import type { ReactNode } from "react";
import { MotionConfig, motion, type HTMLMotionProps } from "framer-motion";

export const PACEE_SPRING = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

export const PACEE_EASE = [0.22, 1, 0.36, 1] as const;

/** Wraps the app so OS reduced-motion preferences are automatically respected. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Subtle route-level entrance that avoids layout shift. */
export function MotionPage({
  children,
  routeKey,
}: {
  children: ReactNode;
  routeKey: string;
}) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: PACEE_EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Viewport-triggered reveal for landing & product sections. */
export function MotionSection({
  children,
  className,
  delay = 0,
  ...rest
}: HTMLMotionProps<"section"> & { delay?: number }) {
  return (
    <motion.section
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay, ease: PACEE_EASE }}
      {...rest}
    >
      {children}
    </motion.section>
  );
}

/** Tactile card surface with desktop hover lift and mobile tap feedback. */
export function MotionCard({
  children,
  className,
  delay = 0,
  ...rest
}: HTMLMotionProps<"div"> & { delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: PACEE_EASE }}
      whileHover={{ y: -3, transition: { duration: 0.18 } }}
      whileTap={{ scale: 0.985 }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
