"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award, BookOpen, ClipboardCheck, FileText, IdCard, IndianRupee, KeyRound, LogOut, PlayCircle, Radio,
} from "lucide-react";

// Only features that work are listed (no online exam yet). live: show Live Classes only while
// Head Office has a live class planned for the student's course.
const LINKS = [
  { href: "/student-portal/profile", label: "My Profile", Icon: IdCard },
  { href: "/student-portal/courses", label: "My Courses", Icon: BookOpen },
  { href: "/student-portal/videos", label: "Recorded Classes", Icon: PlayCircle },
  { href: "/student-portal/live", label: "Live Classes", Icon: Radio, liveOnly: true },
  { href: "/student-portal/fees", label: "Fees & Payments", Icon: IndianRupee },
  { href: "/student-portal/admission", label: "Admission Form", Icon: FileText },
  { href: "/student-portal/result", label: "Result", Icon: ClipboardCheck },
  { href: "/student-portal/certificate", label: "Certificate", Icon: Award },
  { href: "/student-portal/set-password", label: "Change Password", Icon: KeyRound },
];

export default function StudentNav({ logout, live = false }) {
  const pathname = usePathname();
  return (
    <nav className="bp-nav" aria-label="Student dashboard">
      {LINKS.filter((link) => live || !link.liveOnly).map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={pathname.startsWith(href) ? "page" : undefined}>
          <Icon size={18} aria-hidden="true" />
          {label}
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
