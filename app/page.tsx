import { redirect } from "next/navigation";

/** Entry point — redirects to login. */
export default function HomePage() {
  redirect("/login");
}
