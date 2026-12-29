import Link from "next/link";
import { notFound } from "next/navigation";
import ApprovalSearch from "@/app/admin/_components/ApprovalSearch";
import { APPROVAL_STATUSES } from "@/lib/portal/approval-status";
import { approvalCourses, APPROVAL_TABS, cleanSearch, listApprovals } from "@/lib/portal/approvals";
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
    search: cleanSearch(text(params.q)),
  };
  const [branches, courses] = await Promise.all([listBranches(), approvalCourses()]);
  // A failed search shows an error, never an empty table that looks like "no students".
  let result = null;
  try {
    result = await listApprovals({ ...filters, tab: text(params.tab), page: text(params.page) });
  } catch (error) {
    console.error("Approvals list failed:", error?.code ?? error?.message); // never the search text
  }
  const tab = result?.tab ?? (APPROVAL_TABS.includes(text(params.tab)) ? text(params.tab) : "pending");
  const searchForm = (
    <ApprovalSearch
      key={JSON.stringify([tab, filters])}
      tab={tab}
      filters={filters}
      branches={branches.map((b) => b.branch_name)}
      courses={courses}
    />
  );

  if (!result) {
    return (
      <>
        <h1 className="bp-title">Approvals</h1>
        {searchForm}
        <p className="bp-alert bp-alert-error" role="alert">
          The list could not be loaded: the database did not answer. Please try again in a moment.
        </p>
      </>
    );
  }
  const { counts, rows, total, page, pages } = result;

  // Keeps the filters in every tab and page link (no personal data: only the typed search).
  const link = (extra) => {
    const values = new URLSearchParams(Object.entries({
      tab, ...(filters.branch && { branch: filters.branch }), ...(filters.course && { course: filters.course }),
      ...(filters.kind && { kind: filters.kind }), ...(filters.search && { q: filters.search }), ...extra,
    }).map(([k, v]) => [k, String(v)]));
    return `/admin/approvals?${values}`;
  };
  const filtered = filters.branch || filters.course || filters.kind || filters.search;
  const tabLabel = APPROVAL_STATUSES[tab].label;
  // While searching, where else the search found students (e.g. under Approved instead of Pending).
  const elsewhere = APPROVAL_TABS.filter((t) => t !== tab && counts[t] > 0);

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

      {searchForm}

      {filters.search && (
        <p className="adm-result" role="status">
          <span>
            {total > 0
              ? <>{total} result{total === 1 ? "" : "s"} for ‘{filters.search}’ in {tabLabel}</>
              : <>No students found for ‘{filters.search}’ in {tabLabel}</>}
          </span>
          {elsewhere.map((t) => (
            <Link key={t} href={link({ tab: t, page: 1 })} className="adm-result-link">
              {counts[t]} found in {APPROVAL_STATUSES[t].label}
            </Link>
          ))}
        </p>
      )}

      {rows.length === 0 ? (
        <div className="bp-empty">
          {filters.search
            ? `No students found for ‘${filters.search}’ in ${tabLabel}.`
            : filtered ? "No admissions match these filters." : `No admissions are ${tabLabel.toLowerCase()}.`}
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
