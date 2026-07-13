import { useEffect, useState } from "react";

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", subject: "", pinned: 0 });

  const load = () => {
    fetch("/api/notes").then((r) => r.json()).then(setNotes);
  };
  useEffect(load, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ title: "", content: "", subject: "", pinned: 0 });
    setShowForm(false);
    load();
  };

  const togglePin = async (n) => {
    await fetch(`/api/notes/${n.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...n, pinned: n.pinned ? 0 : 1 }),
    });
    load();
  };

  const remove = async (id) => {
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">Notes<span className="stamp">index cards &amp; sticky notes</span></h2>
        <button className="btn btn-brass" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close" : "+ New note"}
        </button>
      </div>

      {showForm && (
        <div className="paper-card" style={{ marginBottom: 20 }}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field">
                <label>Title</label>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Cell biology, ch. 4" />
              </div>
              <div className="field">
                <label>Subject</label>
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Biology" />
              </div>
            </div>
            <div className="field" style={{ marginBottom: 14 }}>
              <label>Content</label>
              <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write your note..." />
            </div>
            <button className="btn btn-felt" type="submit">Pin to board</button>
          </form>
        </div>
      )}

      {notes.length === 0 ? (
        <div className="empty-state">No notes yet &mdash; jot one down above.</div>
      ) : (
        <div className="notes-grid">
          {notes.map((n) => (
            <div className="sticky" key={n.id}>
              <h3>{n.title}</h3>
              <p>{n.content}</p>
              <div className="sticky-meta">
                <span>{n.subject || "General"}</span>
                <span style={{ display: "flex", gap: 8 }}>
                  <button className="btn-ghost btn btn-sm" onClick={() => togglePin(n)}>
                    {n.pinned ? "Unpin" : "Pin"}
                  </button>
                  <button className="btn-ghost btn btn-sm" onClick={() => remove(n.id)}>Delete</button>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
