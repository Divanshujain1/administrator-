
import type { Metadata } from "next";
import GroupClient from "./GroupClient";

export const metadata: Metadata = {
  title: "Groups | PACEE",
  description:
    "Create sports groups and manage group merge requests on PACEE.",
};

export default function GroupsPage() {
  return <GroupClient />;
}
