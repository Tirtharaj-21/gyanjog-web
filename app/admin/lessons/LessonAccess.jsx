"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { saveCourseLessons, setEveryCourse } from "@/app/admin/lessons/actions";

// Head Office › Lesson Access. The page keeps two copies of every course's ticks: what is saved
// in the database and what is on screen. A course can be saved only when the two differ, and
// unsaved ticks survive collapsing the course or searching.

const NETWORK_ERROR = "Not saved: the server could not be reached. Check the connection and try again.";

export default function LessonAccess({ every: initialEvery, categories, courses }) {
  const slugs = categories.map((c) => c.slug);
  const total = slugs.length;
  const inOrder = (list) => slugs.filter((slug) => list.includes(slug));

  const [saved, setSaved] = useState(() =>
    Object.fromEntries(courses.map((c) => [c.name, c.all ? slugs : inOrder(c.chosen)])),
  );
  const [draft, setDraft] = useState(saved);
  const [status, setStatus] = useState({}); // course -> { state: "saving" | "saved" | "error", message }
  const [open, setOpen] = useState(() => new Set(courses.slice(0, 1).map((c) => c.name)));
  const [search, setSearch] = useState("");

  const [everySaved, setEverySaved] = useState(initialEvery);
  const [everyDraft, setEveryDraft] = useState(initialEvery);
  const [everyStatus, setEveryStatus] = useState(null);

  const [confirm, setConfirm] = useState(null); // { kind: "every", courses } | { kind: "course", name }

  const isDirty = (name) => !sameList(saved[name], draft[name]);
  const anyDirty = courses.some((c) => isDirty(c.name));

  // ---- the "every course" rule ----
  async function saveEvery(confirmed = false) {
    if (!everyDraft && everySaved && !confirmed) {
      const without = courses.filter((c) => saved[c.name].length === 0).map((c) => c.name);
      if (without.length) {
        setConfirm({ kind: "every", courses: without });
        return;
      }
    }
    const value = everyDraft;
    setEveryStatus({ state: "saving" });
    try {
      const result = await setEveryCourse({ every: value });
      if (!result?.ok) throw new SaveError(result?.error);
      setEverySaved(value);
      setEveryStatus({ state: "saved" });
    } catch (error) {
      setEveryStatus({ state: "error", message: error instanceof SaveError ? error.message : NETWORK_ERROR });
    }
  }

  // ---- one course ----
  function setTicks(name, list) {
    setDraft((d) => ({ ...d, [name]: inOrder(list) }));
    setStatus((s) => (s[name]?.state === "saving" ? s : { ...s, [name]: undefined }));
  }

  async function saveCourse(name, confirmed = false) {
    const picked = draft[name];
    if (picked.length === 0 && !everySaved && !confirmed) {
      setConfirm({ kind: "course", name });
      return;
    }
    setStatus((s) => ({ ...s, [name]: { state: "saving" } }));
    try {
      // Every series ticked is saved as "All series" ("*"), exactly as the old form did.
      const result = await saveCourseLessons({ course: name, all: picked.length === total, categories: picked });
      if (!result?.ok) throw new SaveError(result?.error);
      setSaved((s) => ({ ...s, [name]: picked }));
      setStatus((s) => ({ ...s, [name]: { state: "saved" } }));
    } catch (error) {
      setStatus((s) => ({ ...s, [name]: { state: "error", message: error instanceof SaveError ? error.message : NETWORK_ERROR } }));
    }
  }

  function toggleOpen(name) {
    setOpen((o) => {
      const next = new Set(o);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  const needle = search.trim().toLowerCase();
  const shown = needle ? courses.filter((c) => c.name.toLowerCase().includes(needle)) : courses;
  const everyDirty = everyDraft !== everySaved;
  const everySaving = everyStatus?.state === "saving";

  return (
    <div className="la">
      {/* ---------- Every course ---------- */}
      <section className="la-card la-every" aria-labelledby="la-every-label">
        <div className="la-every-text">
          <label id="la-every-label" htmlFor="la-every">All students can watch every series</label>
          <p className="bp-muted" id="la-every-help">
            When this is on, every approved student can watch all video series, whatever their course.
          </p>
        </div>
        <div className="la-every-controls">
          <input
            id="la-every"
            type="checkbox"
            role="switch"
            className="la-switch"
            checked={everyDraft}
            onChange={(e) => {
              setEveryDraft(e.target.checked);
              setEveryStatus(null);
            }}
            disabled={everySaving}
            aria-describedby="la-every-help"
          />
          <span className="la-switch-state" aria-hidden="true">{everyDraft ? "On" : "Off"}</span>
          <button
            type="button"
            className="btn btn-pink la-btn"
            onClick={() => saveEvery()}
            disabled={!everyDirty || everySaving}
            aria-busy={everySaving}
          >
            {everySaving ? "Saving..." : "Save"}
          </button>
        </div>
        <SaveStatus status={everyStatus} dirty={everyDirty} />
        {everyDraft && (
          <p className="la-note">Course settings below are saved but not used while this is on.</p>
        )}
      </section>

      {/* ---------- Search ---------- */}
      <div className="bp-search la-search" role="search">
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
        <p className="la-search-count bp-muted" aria-live="polite">
          {needle ? `${shown.length} of ${courses.length} courses` : `${courses.length} courses`}
        </p>
      </div>

      {shown.length === 0 && <p className="la-card la-empty">No course matches “{search.trim()}”.</p>}

      {/* ---------- Courses ---------- */}
      {shown.map((course) => (
        <CourseCard
          key={course.name}
          course={course}
          categories={categories}
          ticks={draft[course.name]}
          total={total}
          open={open.has(course.name)}
          onToggleOpen={() => toggleOpen(course.name)}
          onChange={(list) => setTicks(course.name, list)}
          onSave={() => saveCourse(course.name)}
          dirty={isDirty(course.name)}
          status={status[course.name]}
          muted={everyDraft}
        />
      ))}

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === "every" ? "Turn off access to every series?" : "Save with no series?"}
        confirmLabel={confirm?.kind === "every" ? "Turn off anyway" : "Save with no series"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const c = confirm;
          setConfirm(null);
          if (c?.kind === "every") saveEvery(true);
          else if (c?.kind === "course") saveCourse(c.name, true);
        }}
      >
        {confirm?.kind === "every" && (
          <>
            <p>
              These courses have no series selected. Their students will lose access to all videos as soon as
              this is saved:
            </p>
            <ul>
              {confirm.courses.map((name) => <li key={name}>{name}</li>)}
            </ul>
            {anyDirty && <p className="bp-muted">This list uses the saved settings. Unsaved course changes are not counted.</p>}
          </>
        )}
        {confirm?.kind === "course" && (
          <p>
            No series is selected for <strong>{confirm.name}</strong>. Its students will lose access to all videos
            as soon as this is saved.
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}

function CourseCard({ course, categories, ticks, total, open, onToggleOpen, onChange, onSave, dirty, status, muted }) {
  const id = useId();
  const count = ticks.length;
  const saving = status?.state === "saving";
  const summary = count === total ? `All ${total} series selected` : count === 0 ? "No series selected" : `${count} of ${total} series selected`;

  return (
    <section className={`la-card la-course${muted ? " is-muted" : ""}`} aria-labelledby={`${id}-name`}>
      <h2 className="la-course-title">
        <button
          type="button"
          className="la-course-head"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={onToggleOpen}
        >
          <span className="la-course-name" id={`${id}-name`}>{course.name}</span>
          <span className="la-course-meta">
            <span className={`la-badge${course.mode === "Offline" ? " la-badge-offline" : ""}`}>{course.mode}</span>
            {!course.active && <span className="la-badge la-badge-muted">Inactive</span>}
            <span className="la-count">{summary}</span>
            {dirty && <span className="la-dirty-tag">Unsaved</span>}
          </span>
          <ChevronDown className="la-chevron" size={20} aria-hidden="true" />
        </button>
      </h2>

      <div className="la-course-body" id={`${id}-body`} hidden={!open}>
        <fieldset className="la-fieldset" disabled={muted || saving}>
          <legend className="bp-sr">Video series for {course.name}</legend>
          <div className="la-all-row">
            <label className="la-all">
              <TriStateCheckbox
                checked={count === total}
                indeterminate={count > 0 && count < total}
                onChange={(e) => onChange(e.target.checked ? categories.map((c) => c.slug) : [])}
              />
              <span className="la-choice-name">All series</span>
            </label>
          </div>
          <div className="la-grid-wrap">
            <div className="la-grid">
              {categories.map((category) => (
                <label key={category.slug} className="la-choice">
                  <input
                    type="checkbox"
                    className="la-check"
                    checked={ticks.includes(category.slug)}
                    onChange={(e) =>
                      onChange(e.target.checked ? [...ticks, category.slug] : ticks.filter((s) => s !== category.slug))
                    }
                  />
                  <span className="la-choice-text">
                    <span className="la-choice-name">{category.title}</span>
                    <span className="la-choice-meta">{category.lessonCount} lessons</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </fieldset>

        <div className="la-course-foot">
          <SaveStatus status={status} dirty={dirty} />
          <button
            type="button"
            className="btn btn-pink la-btn"
            onClick={onSave}
            disabled={!dirty || saving || muted}
            aria-busy={saving}
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </div>
    </section>
  );
}

// "Saving..." / "Saved" / the error / "Unsaved changes", read out by screen readers.
function SaveStatus({ status, dirty }) {
  let content = null;
  if (status?.state === "error") {
    content = <span className="la-status la-status-error" role="alert">{status.message}</span>;
  } else if (status?.state === "saving") {
    content = <span className="la-status">Saving...</span>;
  } else if (dirty) {
    content = <span className="la-status la-status-dirty">Unsaved changes</span>;
  } else if (status?.state === "saved") {
    content = <span className="la-status la-status-ok"><Check size={16} aria-hidden="true" /> Saved</span>;
  }
  return <span className="la-status-slot" aria-live="polite">{content}</span>;
}

// A real checkbox that can also show the "partly selected" state (announced as "mixed").
function TriStateCheckbox({ indeterminate, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return <input ref={ref} type="checkbox" className="la-check" {...props} />;
}

// Native modal dialog: traps focus, closes on Escape, and returns focus to the button that opened it.
function ConfirmDialog({ open, title, confirmLabel, onConfirm, onCancel, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="la-dialog"
      aria-labelledby="la-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <h2 id="la-dialog-title">{title}</h2>
      <div className="la-dialog-body">{children}</div>
      <div className="la-dialog-actions">
        <button type="button" className="btn btn-line la-btn" onClick={onCancel} autoFocus>Cancel</button>
        <button type="button" className="btn btn-pink la-btn" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </dialog>
  );
}

class SaveError extends Error {
  constructor(message) {
    super(message || "Not saved. Please try again.");
  }
}

function sameList(a, b) {
  return a.length === b.length && a.every((x) => b.includes(x));
}
