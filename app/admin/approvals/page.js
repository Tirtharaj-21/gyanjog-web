import Link from "next/link";
import { Search } from "lucide-react";
import { notFound } from "next/navigation";
import { APPROVAL_STATUSES } from "@/lib/portal/approval-status";
import { approvalCourses, APPROVAL_TABS, listApprovals } from "@/lib/portal/approvals";
import { inr } from "@/lib/portal/format";
import { requireUser } from "@/lib/portal/session";
import { listBranches } from "@/lib/portal/students";

export const metadata = { title: "Approvals | Gyanjog Head Office" };

const text = (value) => (typeof value === "string" ? value : "");

export default async function Page({ searchParams }) {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const params = await searchParams;
  const filters = {
    branch: text(params.branch),
    course: text(params.course),
    kind: ["nsdc", "online"].includes(text(params.kind)) ? text(params.kind) : "",
    search: text(params.q).trim(),
  };
  const { counts, rows, total, page, pages, tab } = await listApprovals({ ...filters, tab: text(params.tab), page: text(params.page) });
  const [branches, courses] = await Promise.all([listBranches(), approvalCourses()]);

  // Keeps the filters in every tab and page link (no personal data: only the typed search).
  const link = (extra) => {
    const values = new URLSearchParams(Object.entries({
      tab, ...(filters.branch && { branch: filters.branch }), ...(filters.course && { course: filters.course }),
      ...(filters.kind && { kind: filters.kind }), ...(filters.search && { q: filters.search }), ...extra,
    }).map(([k, v]) => [k, String(v)]));
    return `/admin/approvals?${values}`;
  };
  const filtered = filters.branch || filters.course || filters.kind || filters.search;

  return (
    <>
      <h1 className="bp-title">Approvals</h1>
      <nav className="adm-tabs" aria-label="Admission status">
        {APPROVAL_TABS.map((t) => (
          <Link key={t} href={link({ tab: t, page: 1 })} aria-current={t === tab ? "page" : undefined}>
            {APPROVAL_STATUSES[t].label} <span className={`bp-pill ${APPROVAL_STATUSES[t].pill}`}>{counts[t]}</span>
          </Link>
        ))}
      </nav>

      <form className="bp-search" role="search">
        <input type="hidden" name="tab" value={tab} />
        <label className="bp-search-field">
          <Search size={18} aria-hidden="true" />
          <input type="search" name="q" defaultValue={filters.search} maxLength={100}
            placeholder="Name, phone or registration number" aria-label="Search admissions" />
        </label>
        <select name="branch" defaultValue={filters.branch} aria-label="Branch">
          <option value="">All branches</option>
          <option value="Head Office">Head Office</option>
          <option value="online">Online form (no branch)</option>
          {branches.map((b) => <option key={b.id} value={b.branch_name}>{b.branch_name}</option>)}
        </select>
        <select name="course" defaultValue={filters.course} aria-label="Course">
          <option value="">All courses</option>
          {courses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select name="kind" defaultValue={filters.kind} aria-label="Online or NSDC">
          <option value="">Online and NSDC</option>
          <option value="nsdc">NSDC</option>
          <option value="online">Online</option>
        </select>
        <button className="btn btn-pink">Filter</button>
        {filtered && <Link href={`/admin/approvals?tab=${tab}`} className="bp-link">Clear</Link>}
      </form>

      {rows.length === 0 ? (
        <div className="bp-empty">
          {filtered ? "No admissions match these filters." : `No admissions are ${APPROVAL_STATUSES[tab].label.toLowerCase()}.`}
        </div>
      ) : (
        <div className="bp-table-wrap">
          <table className="bp-table">
            <thead>
              <tr>
                <th><span className="bp-sr">Photo</span></th>
                <th>Registration No.</th>
                <th className="bp-sticky">Name</th>
                <th>Branch</th>
                <th>Course</th>
                <th className="bp-num">Course Fees</th>
                <th className="bp-num">Paid</th>
                <th>Submitted</th>
                <th><span className="bp-sr">Review</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    {row.hasPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element -- private file, served after the same access check
                      <img className="adm-thumb" src={`/branch-portal/files?student=${row.id}&doc=photo`} alt="" loading="lazy" width={40} height={50} />
                    ) : <span className="adm-thumb adm-thumb-empty" aria-hidden="true" />}
                  </td>
                  <td className="bp-nowrap">{row.member_id || "—"}</td>
                  <th scope="row" className="bp-sticky">{row.name}</th>
                  <td>{row.branch || "Online form"}</td>
                  <td className="bp-course">
                    {row.course}
                    <small className="bp-muted">{row.student_type === "NSDC" ? "NSDC" : "Online"}</small>
                  </td>
                  <td className="bp-num">{row.courseFee > 0 ? inr(row.courseFee) : "—"}</td>
                  <td className="bp-num">{inr(row.paid)}</td>
                  <td className="bp-nowrap">{row.submitted_on || row.doa_text || "—"}</td>
                  <td><Link href={`/admin/approvals/${row.id}`} className="btn btn-pink adm-review-btn">Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="bp-muted bp-count">{total} admission{total === 1 ? "" : "s"}</p>
      {pages > 1 && (
        <nav className="bp-pages" aria-label="Pages">
          {page > 1 ? <Link href={link({ page: page - 1 })}>‹ Previous</Link> : <span />}
          <span>Page {page} of {pages}</span>
          {page < pages ? <Link href={link({ page: page + 1 })}>Next ›</Link> : <span />}
        </nav>
      )}
    </>
  );
}
