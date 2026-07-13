import { useEffect, useState } from "react";

export default function Assignments() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", subject: "", due_date: "", priority: "medium", status: "pending", notes: "" });

  const load = () => {
    fetch("/api/assignments").then((r) => r.json()).then(setItems);
  };
  useEffect(load, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ title: "", subject: "", due_date: "", priority: "medium", status: "pending", notes: "" });
    setShowForm(false);
    load();
  };

  const cycleStatus = async (a) => {
    const order = ["pending", "in_progress", "done"];
    const next = order[(order.indexOf(a.status) + 1) % order.length];
    await fetch(`/api/assignments/${a.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...a, status: next }),
    });
    load();
  };

  const remove = async (id) => {
    await fetch(`/api/assignments/${id}`, { method: "DELETE" });
    load();
  };

  const daysUntil = (dateStr) => {
    if (!dateStr) return null;
    const diff = Math.ceil((new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">Assignments<span className="stamp">pinned to the corkboard</span></h2>
        <button className="btn btn-brass" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close" : "+ Add assignment"}
        </button>
      </div>

      {showForm && (
        <div className="paper-card" style={{ marginBottom: 20 }}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field">
                <label>Title</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Essay draft" />
              </div>
              <div className="field">
                <label>Subject</label>
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="English" />
              </div>
              <div className="field">
                <label>Due date</label>
                <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="field">
                <label>Priority</label>
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            <div className="field" style={{ marginBottom: 14 }}>
              <label>Notes</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Details, requirements..." />
            </div>
            <button className="btn btn-felt" type="submit">Pin assignment</button>
          </form>
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty-state">Corkboard is clear &mdash; add something above.</div>
      ) : (
        <div className="paper-card">
          {items.map((a) => {
            const d = daysUntil(a.due_date);
            return (
              <div className="assignment-row" key={a.id}>
                <span className={`priority-dot priority-${a.priority}`} title={a.priority} />
                <div className="assignment-body">
                  <div className={`assignment-title ${a.status === "done" ? "done" : ""}`}>{a.title}</div>
                  <div className="assignment-meta">
                    {a.subject || "General"}
                    {a.due_date && (
                      <> &middot; due {a.due_date}{d !== null && d >= 0 ? ` (${d}d left)` : d !== null ? " (overdue)" : ""}</>
                    )}
                  </div>
                </div>
                <button className={`status-badge status-${a.status}`} onClick={() => cycleStatus(a)} style={{ border: "none" }}>
                  {a.status.replace("_", " ")}
                </button>
                <button className="btn-ghost btn btn-sm" onClick={() => remove(a.id)}>Delete</button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
