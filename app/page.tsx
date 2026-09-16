import { redirect } from "next/navigation";

/** Thin entry — auth owner may replace this later. */
export default function HomePage() {
  redirect("/operate");
}
