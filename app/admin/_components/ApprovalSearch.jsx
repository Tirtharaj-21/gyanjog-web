"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

// The approvals search and filters. Search and Filter both apply everything selected; the
// result goes into the page address (tab, q, branch, course, kind), so refresh, Back and the
// "‹ Approvals" link on a student's page keep the same list. A new search starts at page 1.
export const LIST_KEY = "gj-approvals-list";

export default function ApprovalSearch({ tab, filters, branches, courses }) {
  const router = useRouter();
  const formRef = useRef(null);
  const [text, setText] = useState(filters.search);
  const [pending, startTransition] = useTransition();
  const [clicked, setClicked] = useState("search");

  // Remember this list (with its search) for the "‹ Approvals" link on a student's page.
  useEffect(() => {
    try {
      sessionStorage.setItem(LIST_KEY, window.location.pathname + window.location.search);
    } catch {
      // Private mode without storage: the link falls back to the plain list.
    }
  });

  const go = (values) => {
    const params = new URLSearchParams({ tab });
    for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
    startTransition(() => router.push(`/admin/approvals?${params}`));
  };

  const read = () => {
    const data = new FormData(formRef.current);
    return {
      q: String(data.get("q") ?? "").replace(/\s+/g, " ").trim(),
      branch: String(data.get("branch") ?? ""),
      course: String(data.get("course") ?? ""),
      kind: String(data.get("kind") ?? ""),
    };
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const which = event.nativeEvent.submitter?.value === "filter" ? "filter" : "search";
    setClicked(which);
    go(read());
  };

  const clear = () => {
    setText("");
    setClicked("search");
    go({ ...read(), q: "" });
  };

  const active = filters.search || filters.branch || filters.course || filters.kind;

  return (
    <form ref={formRef} className="bp-search adm-search" role="search" onSubmit={onSubmit} aria-busy={pending}>
      <div className="adm-search-row">
        <label className="bp-search-field adm-search-field">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            name="q"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={100}
            placeholder="Name, phone or registration number"
            aria-label="Search admissions"
            enterKeyHint="search"
          />
          {text && (
            <button type="button" className="adm-search-clear" onClick={clear} aria-label="Clear the search" disabled={pending}>
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </label>
        <button type="submit" value="search" className="btn btn-pink adm-search-btn" disabled={pending}>
          <Search size={18} aria-hidden="true" />
          {pending && clicked === "search" ? "Searching..." : "Search"}
        </button>
      </div>

      <div className="adm-filter-row">
        <select name="branch" defaultValue={filters.branch} aria-label="Branch">
          <option value="">All branches</option>
          <option value="Head Office">Head Office</option>
          <option value="online">Online form (no branch)</option>
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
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
        <button type="submit" value="filter" className="btn btn-pink" disabled={pending}>
          {pending && clicked === "filter" ? "Searching..." : "Filter"}
        </button>
        {active && <Link href={`/admin/approvals?tab=${tab}`} className="bp-link">Clear all</Link>}
      </div>
    </form>
  );
}
