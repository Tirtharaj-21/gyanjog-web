import { notFound } from "next/navigation";
import PortalShell from "@/app/branch-portal/_components/PortalShell";
import { requireUser } from "@/lib/portal/session";
import "@/styles/branch-portal.css";

export const metadata = {
  title: "Head Office | Gyanjog Group",
  robots: { index: false, follow: false },
};

// Head Office pages (approvals, lesson access). Signed out: the branch portal login. Signed in as a
// branch: "not found". Every page and action below checks this again on the server.
export default async function AdminLayout({ children }) {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return <PortalShell user={user}>{children}</PortalShell>;
}
