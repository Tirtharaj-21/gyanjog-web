"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { LIST_KEY } from "@/app/admin/_components/ApprovalSearch";

const read = () => {
  try {
    const saved = sessionStorage.getItem(LIST_KEY) ?? "";
    // Only ever a link back to the approvals list.
    return saved.startsWith("/admin/approvals?") ? saved : "/admin/approvals";
  } catch {
    return "/admin/approvals";
  }
};
const subscribe = () => () => {};

// "‹ Back" on a student's page: back to the approvals list as it was (same tab, search and filters).
export default function BackToApprovals() {
  const href = useSyncExternalStore(subscribe, read, () => "/admin/approvals");
  return <Link href={href} className="bp-link">‹ Back</Link>;
}
