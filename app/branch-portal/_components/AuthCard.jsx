import { LockKeyhole } from "lucide-react";

export default function AuthCard({ title, intro, children }) {
  return (
    <main className="section bp-auth">
      <div className="wrap">
        <div className="bp-auth-card">
          <span className="bp-auth-icon"><LockKeyhole size={24} aria-hidden="true" /></span>
          <h1>{title}</h1>
          {intro && <p className="bp-muted">{intro}</p>}
          {children}
        </div>
      </div>
    </main>
  );
}
