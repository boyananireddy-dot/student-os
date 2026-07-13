import { useEffect, useState } from "react";

export default function Attendance() {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ subject: "", date: new Date().toISOString().slice(0, 10), status: "present", note: "" });

  const load = () => {
    fetch("/api/attendance").then((r) => r.json()).then(setRecords);
    fetch("/api/attendance/summary").then((r) => r.json()).then(setSummary);
  };
  useEffect(load, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ ...form, subject: "", note: "" });
    setShowForm(false);
    load();
  };

  const remove = async (id) => {
    await fetch(`/api/attendance/${id}`, { method: "DELETE" });
    load();
  };

  const gaugeClass = (pct) => (pct >= 85 ? "good" : pct >= 70 ? "warn" : "bad");
  const gaugeColor = (pct) => (pct >= 85 ? "var(--felt)" : pct >= 70 ? "var(--brass)" : "var(--pushpin)");

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">Attendance<span className="stamp">roll call log</span></h2>
        <button className="btn btn-brass" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close" : "+ Log attendance"}
        </button>
      </div>

      {showForm && (
        <div className="paper-card" style={{ marginBottom: 20 }}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field">
                <label>Subject</label>
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Physics" />
              </div>
              <div className="field">
                <label>Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className="field">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                </select>
              </div>
            </div>
            <button className="btn btn-felt" type="submit">Save entry</button>
          </form>
        </div>
      )}

      {summary.length > 0 && (
        <div className="attendance-summary">
          {summary.map((s) => (
            <div className="gauge-card" key={s.subject}>
              <div className={`gauge-value ${gaugeClass(s.percentage)}`}>{s.percentage}%</div>
              <div className="gauge-bar-track">
                <div className="gauge-bar-fill" style={{ width: `${s.percentage}%`, background: gaugeColor(s.percentage) }} />
              </div>
              <div style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>{s.subject} &middot; {s.present}/{s.total}</div>
            </div>
          ))}
        </div>
      )}

      {records.length === 0 ? (
        <div className="empty-state">No attendance logged yet.</div>
      ) : (
        <div className="paper-card">
          {records.map((r) => (
            <div className="attendance-row" key={r.id}>
              <span className={`attendance-status ${r.status}`}>{r.status}</span>
              <span style={{ flex: 1 }}>{r.subject}</span>
              <span style={{ color: "var(--ink-soft)" }}>{r.date}</span>
              <button className="btn-ghost btn btn-sm" onClick={() => remove(r.id)}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
