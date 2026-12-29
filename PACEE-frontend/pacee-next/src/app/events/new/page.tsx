import type { Metadata } from "next";
import CreateEventClient from "./CreateEventClient";

export const metadata: Metadata = {
  title: "Host an event — PACEE",
  description: "Create a PACEE organised event, tournament, or coaching session.",
};

export default function CreateEventPage() {
  return <CreateEventClient />;
}
