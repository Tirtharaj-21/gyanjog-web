import { CalendarClock, ExternalLink, Radio } from "lucide-react";
import { getLiveClasses } from "@/lib/student/data";
import { requireStudent } from "@/lib/student/session";

export const metadata = { title: "Live Video | Gyanjog Student Portal" };

const when = (time) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(time);

export default async function Page() {
  const student = await requireStudent();
  const classes = await getLiveClasses(student);

  return (
    <>
      <h1 className="bp-title">Live Video</h1>
      <p className="bp-muted">Live classes for your course. Times are Indian Standard Time.</p>

      {classes.length === 0 ? (
        <p className="sp-empty">No live class is scheduled right now. Please check again later.</p>
      ) : (
        <ul className="sp-cards">
          {classes.map((item) => (
            <li key={item.id} className="sp-card">
              <div className="sp-card-head">
                <h2>{item.title}</h2>
                {item.live ? (
                  <span className="sp-badge sp-badge-live"><Radio size={14} aria-hidden="true" />Live now</span>
                ) : (
                  <span className="sp-badge">Upcoming</span>
                )}
              </div>
              <p className="sp-meta"><CalendarClock size={16} aria-hidden="true" />{when(item.start)}</p>
              <p className="bp-muted">{item.course}</p>
              {item.notes && <p>{item.notes}</p>}
              {item.link ? (
                <a href={item.link} target="_blank" rel="noreferrer" className="btn btn-pink sp-join">
                  {item.live ? "Join live class" : "Open class link"}
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              ) : (
                <p className="bp-muted">The joining link will be added before the class starts.</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
