import { useState } from "react";
import { colors, insights } from "./tracking";

export function Summary({ jobs, preview = false }) {
  const [now] = useState(() => new Date());
  const { counts, months, upcoming, submitted, rate } = insights(jobs, now);
  const metrics = [
    ["Total applications", submitted], ["Applied", counts.Applied],
    ["Upcoming interviews", upcoming.length], ["Offers received", counts["Offer Received"]],
    ["Rejected", counts.Rejected], ["Offer rate", rate]
  ];
  const peak = Math.max(1, ...months.map(month => month.value));
  return <>
    <div className="stats-grid">
      {metrics.slice(0, preview ? 4 : 6).map(([title, value]) =>
        <div className="stat-card" key={title}>
          <span>{title}</span><h2>{value}</h2>
        </div>)}
    </div>
    {!preview && <>
      <p className="metric-note">Totals exclude saved jobs. Offer rate = offers received ÷ submitted applications.</p>
      <div className="insights">
        <section>
          <h2>Application status</h2>
          {Object.entries(counts).map(([status, count]) =>
            <div className="distribution" key={status}>
              <span>{status}</span>
              <progress className={colors[status]} aria-label={status} value={count} max={jobs.length || 1} />
              <strong>{count}</strong>
            </div>)}
        </section>
        <section>
          <h2>Applications by month</h2>
          <div className="months">{months.map(month =>
            <div key={month.key}>
              <strong>{month.value}</strong>
              <div style={{ height: 108 * month.value / peak }} />
              <span>{month.label}</span>
            </div>)}</div>
        </section>
        <section>
          <h2>Next interviews</h2>
          {!upcoming.length && <p>No upcoming interviews. Add a date to an active application to see it here.</p>}
          {upcoming.slice(0, 3).map(job => <div className="appointment" key={job._id}>
            <time>{job.interviewDate}</time><strong>{job.company}</strong><span>{job.role}</span>
          </div>)}
        </section>
      </div>
    </>}
  </>;
}
