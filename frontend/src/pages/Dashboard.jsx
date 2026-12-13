import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Summary } from "../Summary";
import "./Dashboard.css";

const colors = { Applied: "applied", Interviewing: "interview", Offered: "offer", Rejected: "rejected" };
const statuses = Object.keys(colors).map(status => <option key={status}>{status}</option>);
const sorts = {
  "Newest first": (a, b) => b.applicationDate.localeCompare(a.applicationDate) || b.createdAt.localeCompare(a.createdAt),
  "Oldest first": (a, b) => a.applicationDate.localeCompare(b.applicationDate),
  "Company A–Z": (a, b) => a.company.localeCompare(b.company),
  "Role A–Z": (a, b) => a.role.localeCompare(b.role)
};

function JobDialog({ job, close, save, busy, error }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const [today] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });
  return <dialog ref={dialog} aria-labelledby="editor-title" onCancel={event => {
    event.preventDefault();
    if (!busy) close();
  }}>
    <form onSubmit={event => {
      event.preventDefault();
      save(Object.fromEntries(new FormData(event.currentTarget)));
    }}>
      <h2 id="editor-title">{job._id ? "Edit application" : "Add application"}</h2>
      <label>Company<input name="company" required maxLength={120} defaultValue={job.company} /></label>
      <label>Job role<input name="role" required maxLength={120} defaultValue={job.role} /></label>
      <label>Application date<input type="date" name="applicationDate" required defaultValue={job.applicationDate || today} /></label>
      <label>Status<select name="status" defaultValue={job.status || "Applied"}>{statuses}</select></label>
      <label>Location<input name="location" maxLength={120} defaultValue={job.location} placeholder="City or remote" /></label>
      <label>Salary<input name="salary" maxLength={80} defaultValue={job.salary} placeholder="Amount or range" /></label>
      <label className="wide">Notes<textarea name="notes" maxLength={3000} rows={4} defaultValue={job.notes} /></label>
      {error && <p className="wide" role="alert">{error}</p>}
      <div className="wide tools">
        <button type="button" disabled={busy} onClick={close} className="secondary-btn">Cancel</button>
        <button disabled={busy} className="primary-btn">{busy ? "Saving…" : "Save application"}</button>
      </div>
    </form>
  </dialog>;
}

export default function Dashboard({ user, signOut }) {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("Newest first");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    api("/jobs").then(result => {
      if (active) setJobs(result);
    }).catch(err => {
      if (active) {
        if (err.status === 401) signOut(null);
        else setError(err.message);
      }
    });
    return () => { active = false; };
  }, [reload, signOut]);

  async function perform(action) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      if (err.status === 401) signOut(null);
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function resetFilters() {
    setQuery("");
    setFilter("");
  }

  function save(data) {
    perform(async () => {
      const saved = editor._id
        ? await api("/jobs/" + editor._id, "PATCH", data)
        : await api("/jobs", "POST", data);
      setJobs(current => [saved, ...current.filter(job => job._id !== saved._id)]);
      setEditor(null);
      resetFilters();
    });
  }

  function remove(job) {
    if (!window.confirm("Delete " + job.role + " at " + job.company + "? This cannot be undone.")) return;
    perform(async () => {
      await api("/jobs/" + job._id, "DELETE");
      setJobs(current => current.filter(item => item._id !== job._id));
    });
  }

  const results = jobs?.filter(job => (!filter || job.status === filter) &&
    [job.company, job.role, job.location, job.notes].some(value =>
      value.toLowerCase().includes(query.trim().toLowerCase()))
  ).sort(sorts[sort]);

  return <div className="tracker">
    <nav className="navbar">
      <Link to="/" className="logo"><span className="logo-icon">✦</span>JobTrack</Link>
      <button className="secondary-btn" disabled={busy} onClick={() => perform(async () => {
        await api("/auth/logout", "POST");
        signOut(null);
      })}>Log out</button>
    </nav>
    <main>
      <div className="tools heading">
        <div><p>Welcome, {user.name}</p><h1>Applications</h1></div>
        <button className="primary-btn" disabled={!jobs || busy} onClick={() => {
          setError("");
          setEditor({});
        }}>+ Add application</button>
      </div>
      {error && !editor && <div role="alert">{error} <button className="secondary-btn" disabled={busy} onClick={() => {
        setError(""); setJobs(null); setReload(n => n + 1);
      }}>Refresh</button></div>}
      {!jobs && !error && <p role="status">Loading applications…</p>}
      {jobs && <>
        <Summary jobs={jobs} />
        <div className="tools filters">
          <input type="search" aria-label="Search applications" placeholder="Search company, role, location or notes" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All statuses</option>{statuses}
          </select>
          <select aria-label="Sort applications" value={sort} onChange={e => setSort(e.target.value)}>
            {Object.keys(sorts).map(label => <option key={label}>{label}</option>)}
          </select>
        </div>
        {!results.length && <div className="empty" role="status">
          {jobs.length ? <>No matches. <button onClick={resetFilters} className="login-btn">Clear filters</button></>
            : "Add your first application to start tracking your search."}
        </div>}
        {results.map(job => <article key={job._id}>
          <div className="details">
            <h2>{job.role}</h2>
            <p>{[job.company, job.location, job.salary].filter(Boolean).join(" · ")}</p>
            <small>Applied {job.applicationDate}</small>
            {job.notes && <details><summary>Notes</summary><p>{job.notes}</p></details>}
          </div>
          <span className={"status " + colors[job.status]}>{job.status}</span>
          <div className="tools">
            <button className="secondary-btn" disabled={busy} onClick={() => { setError(""); setEditor(job); }}>Edit</button>
            <button className="login-btn danger" disabled={busy} onClick={() => remove(job)}>Delete</button>
          </div>
        </article>)}
      </>}
      {editor && <JobDialog job={editor} busy={busy} error={error} save={save}
        close={() => { setEditor(null); setError(""); }} />}
    </main>
  </div>;
}
