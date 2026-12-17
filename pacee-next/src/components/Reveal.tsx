"use client";

import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";
import { motion } from "framer-motion";
import { PACEE_EASE } from "@/components/MotionPrimitives";

type RevealProps<T extends ElementType = "div"> = {
  children: ReactNode;
  as?: T;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

export default function Reveal<T extends ElementType = "div">({
  children,
  className = "",
  as,
  ...rest
}: RevealProps<T>) {
  const MotionTag =
    as === "article"
      ? motion.article
      : as === "section"
        ? motion.section
        : motion.div;

  return (
    <MotionTag
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.38, ease: PACEE_EASE }}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </MotionTag>
  );
}
