"use client";

import Link from "next/link";
import { useAuthOptional } from "@/components/AuthProvider";

const SIGNIN_HREF =
  "/signin?tab=signin&next=/play&message=" +
  encodeURIComponent("Log in to find games or create one.");

type FindGameLinkProps = {
  className?: string;
  children: React.ReactNode;
};

/**
 * Hero / CTA link to Play. Guests are sent to sign-in with a clear prompt.
 */
export default function FindGameLink({ className, children }: FindGameLinkProps) {
  const auth = useAuthOptional();
  const href = auth?.ready && auth.user ? "/play" : SIGNIN_HREF;

  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}
