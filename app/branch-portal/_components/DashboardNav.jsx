"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ClipboardCheck, ClipboardPlus, IdCard, IndianRupee, LogOut, PlayCircle, Users } from "lucide-react";

const LINKS = [
  { href: "/branch-portal/profile", label: "Branch Profile", Icon: IdCard },
  { href: "/branch-portal/admission", label: "Admission Form", Icon: ClipboardPlus },
  { href: "/branch-portal/students", label: "Student List", Icon: Users },
  { href: "/branch-portal/payments", label: "Payment Update", Icon: IndianRupee },
  { href: "/admin/approvals", label: "Approvals", Icon: ClipboardCheck, adminOnly: true, count: true },
  { href: "/branch-portal/courses", label: "Courses & Fees", Icon: BookOpen, adminOnly: true },
  { href: "/admin/lessons", label: "Lesson Access", Icon: PlayCircle, adminOnly: true },
];

// pending: admissions waiting for Head Office (shown as "Approvals (5)").
export default function DashboardNav({ logout, isAdmin = false, pending = 0 }) {
  const pathname = usePathname();
  return (
    <nav className="bp-nav" aria-label="Dashboard">
      {LINKS.filter((link) => isAdmin || !link.adminOnly).map(({ href, label, Icon, count }) => (
        <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>
          <Icon size={18} aria-hidden="true" />
          {count ? `${label} (${pending})` : label}
        </Link>
      ))}
      <form action={logout}>
        <button type="submit">
          <LogOut size={18} aria-hidden="true" />
          Logout
        </button>
      </form>
    </nav>
  );
}
