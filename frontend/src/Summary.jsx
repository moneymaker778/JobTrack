const metrics = [
  ["Total applications", null],
  ["Interviews", "Interviewing"],
  ["Offers", "Offered"],
  ["Rejections", "Rejected"]
];

export function Summary({ jobs }) {
  return <div className="stats-grid">
    {metrics.map(([title, status]) => (
      <div className="stat-card" key={title}>
        <span>{title}</span>
        <h2>{status ? jobs.filter(job => job.status === status).length : jobs.length}</h2>
      </div>
    ))}
  </div>;
}
