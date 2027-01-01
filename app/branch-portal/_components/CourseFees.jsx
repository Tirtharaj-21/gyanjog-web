"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import CourseFeeForm from "@/app/branch-portal/_components/CourseFeeForm";

const FILTERS = [
  ["all", "All"],
  ["active", "Active"],
  ["inactive", "Inactive"],
];

// Courses & Fees list: search, All / Active / Inactive filter and one collapsible card per course.
// Cards that are filtered out stay mounted (only hidden), so typed values are never lost.
export default function CourseFees({ courses }) {
  const [search, setSearch] = useState("");
  // Hidden (inactive) courses are listed only under "Inactive" or "All", where Head Office can
  // show one again.
  const [filter, setFilter] = useState("active");
  // Each card reports its saved "active" value, so the filter follows a save without a reload.
  const [active, setActive] = useState(() => Object.fromEntries(courses.map((c) => [c.id, c.active])));

  const needle = search.trim().toLowerCase();
  const visible = (course) =>
    (!needle || course.name.toLowerCase().includes(needle)) &&
    (filter === "all" || (filter === "active") === active[course.id]);
  const shown = courses.filter(visible).length;

  return (
    <div className="cm">
      <div className="bp-search cm-toolbar" role="search">
        <label className="bp-search-field">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            maxLength={100}
            placeholder="Find a course by name"
            aria-label="Find a course by name"
          />
        </label>
        <div className="cm-filter" role="group" aria-label="Show courses">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="cm-filter-btn"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="cm-count bp-muted" aria-live="polite">
          {shown === courses.length ? `${courses.length} courses` : `${shown} of ${courses.length} courses`}
        </p>
      </div>

      {shown === 0 && <p className="cm-card cm-empty">No course matches this search.</p>}

      {courses.map((course, index) => (
        <CourseFeeForm
          key={course.id}
          course={course}
          defaultOpen={index === 0}
          hidden={!visible(course)}
          onSaved={(saved) => setActive((a) => ({ ...a, [saved.id]: saved.active }))}
        />
      ))}
    </div>
  );
}
