export const colors = {
  Saved: "saved", Applied: "applied", Assessment: "assessment",
  Interview: "interview", "Offer Received": "offer", Rejected: "rejected"
};

export function normalize(job) {
  let status = job.status;
  if (status === "Interviewing") status = "Interview";
  if (status === "Offered") status = "Offer Received";
  return { ...job, status };
}

export function localDate(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function insights(jobs, now) {
  const counts = Object.fromEntries(Object.keys(colors).map(key => [key, 0]));
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    return { key: localDate(date).slice(0, 7), label: date.toLocaleString("en", { month: "short" }), value: 0 };
  });
  const today = localDate(now);
  const upcoming = [];
  for (const job of jobs) {
    counts[job.status]++;
    if (job.status === "Saved") continue;
    const month = months.find(item => item.key === job.applicationDate.slice(0, 7));
    if (month) month.value++;
    if (job.interviewDate >= today && !["Rejected", "Offer Received"].includes(job.status)) upcoming.push(job);
  }
  upcoming.sort((a, b) => a.interviewDate.localeCompare(b.interviewDate));
  const submitted = jobs.length - counts.Saved;
  return { counts, months, upcoming, submitted,
    rate: submitted ? Math.round(1000 * counts["Offer Received"] / submitted) / 10 + "%" : "—" };
}
