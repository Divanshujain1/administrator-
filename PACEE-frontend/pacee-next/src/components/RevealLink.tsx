"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

type RevealLinkProps = ComponentProps<typeof Link> & {
  className?: string;
};

export default function RevealLink({ children, className = "", ...rest }: RevealLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setVisible(true)),
      { threshold: 0.08 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Link ref={ref} className={`reveal ${visible ? "visible" : ""} ${className}`.trim()} {...rest}>
      {children}
    </Link>
  );
}
