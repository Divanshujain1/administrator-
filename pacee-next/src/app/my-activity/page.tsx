import { redirect } from "next/navigation";

/** Legacy route — activity lives on Profile now. */
export default function MyActivityRedirect() {
  redirect("/profile");
}
