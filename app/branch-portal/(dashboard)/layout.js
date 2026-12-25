import PortalShell from "@/app/branch-portal/_components/PortalShell";
import { requireUser } from "@/lib/portal/session";

export default async function DashboardLayout({ children }) {
  const user = await requireUser();
  return <PortalShell user={user}>{children}</PortalShell>;
}
