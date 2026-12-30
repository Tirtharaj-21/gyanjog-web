import Link from "next/link";
import { LockKeyhole } from "lucide-react";

// back: optional { href, label } for a "‹ Back" link at the top left, above the lock icon.
export default function AuthCard({ title, intro, back, children }) {
  return (
    <main className="section bp-auth">
      <div className="wrap">
        <div className="bp-auth-card">
          {back && <Link href={back.href} className="bp-link">‹ {back.label ?? "Back"}</Link>}
          <span className="bp-auth-icon"><LockKeyhole size={24} aria-hidden="true" /></span>
          <h1>{title}</h1>
          {intro && <p className="bp-muted">{intro}</p>}
          {children}
        </div>
      </div>
    </main>
  );
}
