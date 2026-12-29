import Image from "next/image";
import { Building2, Hash, Mail, MapPin, Phone } from "lucide-react";
import { requireUser } from "@/lib/portal/session";

export const metadata = { title: "Branch Profile | Gyanjog Branch Portal" };

const initials = (name) =>
  String(name || "G").split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

// Photos are files in /public (e.g. /branches/bagnan.webp); anything else is not shown.
const isLocalImage = (src) => typeof src === "string" && /^\/[\w\-/.]+\.(webp|jpe?g|png)$/i.test(src);

export default async function Page() {
  const user = await requireUser();
  return (
    <>
      <h1 className="bp-title">Branch Profile</h1>
      <article className="bp-idcard" aria-label="Branch ID card">
        <header className="bp-idcard-top">
          <Image src="/assets/logo.webp" alt="" width={52} height={52} />
          <div>
            <strong>Gyanjog Institute of Psychology and Spiritual Development</strong>
            <span>Authorised Branch Identity Card</span>
          </div>
        </header>

        <div className="bp-idcard-body">
          <div className="bp-idcard-photo">
            {isLocalImage(user.photo) ? (
              <Image src={user.photo} alt={`${user.owner || "Branch head"}, branch head`} width={240} height={300} sizes="180px" />
            ) : (
              <span aria-hidden="true">{initials(user.owner || user.branchName)}</span>
            )}
          </div>

          <div className="bp-idcard-info">
            {/* Missing details are left out rather than shown as "Not recorded". */}
            {user.owner && (
              <>
                <small>Branch Head</small>
                <h2>{user.owner}</h2>
              </>
            )}
            <p className="bp-idcard-branch"><Building2 size={17} aria-hidden="true" />{user.branchName}</p>

            <div className="bp-idcard-code">
              <Hash size={18} aria-hidden="true" />
              <div>
                <small>Branch Code</small>
                <strong>{user.isAdmin ? "Head Office" : user.code}</strong>
              </div>
            </div>

            <dl>
              {user.address && (
                <div>
                  <dt><MapPin size={16} aria-hidden="true" />Address</dt>
                  <dd>{user.address}</dd>
                </div>
              )}
              {user.phone && (
                <div>
                  <dt><Phone size={16} aria-hidden="true" />Phone</dt>
                  <dd>{user.phone}</dd>
                </div>
              )}
              {user.email && (
                <div>
                  <dt><Mail size={16} aria-hidden="true" />Email ID</dt>
                  <dd>{user.email}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </article>
      <p className="bp-muted bp-note">To correct these details, contact Head Office.</p>
    </>
  );
}
