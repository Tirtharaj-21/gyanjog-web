import { logoutAction } from "@/app/branch-portal/auth-actions";
import DashboardNav from "@/app/branch-portal/_components/DashboardNav";
import { pendingCount } from "@/lib/portal/admissions";

// The branch portal frame (sidebar with the menu, then the page), shared by the branch portal
// pages and the Head Office pages under /admin. user: the signed-in account (already checked).
export default async function PortalShell({ user, children }) {
  // Head Office sees how many admissions wait for approval: "Approvals (5)".
  const pending = user.isAdmin ? await pendingCount() : 0;
  return (
    <main className="section bp-dashboard">
      <div className="wrap bp-shell">
        <aside className="bp-sidebar">
          <div className="bp-sidebar-head">
            <small>{user.isAdmin ? "Administrator" : "Branch"}</small>
            <strong>{user.branchName}</strong>
            {!user.isAdmin && <span>{user.code}</span>}
          </div>
          <DashboardNav logout={logoutAction} isAdmin={user.isAdmin} pending={pending} />
        </aside>
        <div className="bp-content">{children}</div>
      </div>
    </main>
  );
}
