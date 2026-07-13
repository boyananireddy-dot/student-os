import { useEffect, useState } from "react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const COLORS = ["#6B4226", "#3A5A40", "#A6412F", "#4a6fa5", "#8a6b3d", "#7c4a8f"];

export default function Timetable() {
  const [items, setItems] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    day: "Monday",
    start_time: "09:00",
    end_time: "10:00",
    subject: "",
    room: "",
    instructor: "",
    color: COLORS[0],
  });

  const load = () => {
    fetch("/api/timetable")
      .then((r) => r.json())
      .then(setItems)
      .catch(() => setError("Could not load timetable."));
  };

  useEffect(load, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    try {
      await fetch("/api/timetable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setForm({ ...form, subject: "", room: "", instructor: "" });
      setShowForm(false);
      load();
    } catch {
      setError("Could not save the class.");
    }
  };

  const remove = async (id) => {
    await fetch(`/api/timetable/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <>
      <div className="page-header">
        <h2 className="page-title">Timetable<span className="stamp">this week's schedule</span></h2>
        <button className="btn btn-brass" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close" : "+ Add class"}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {showForm && (
        <div className="paper-card" style={{ marginBottom: 20 }}>
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="field">
                <label>Day</label>
                <select value={form.day} onChange={(e) => setForm({ ...form, day: e.target.value })}>
                  {DAYS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Start time</label>
                <input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} />
              </div>
              <div className="field">
                <label>End time</label>
                <input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} />
              </div>
              <div className="field">
                <label>Subject</label>
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Organic Chemistry" />
              </div>
              <div className="field">
                <label>Room</label>
                <input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="Hall B-12" />
              </div>
              <div className="field">
                <label>Instructor</label>
                <input value={form.instructor} onChange={(e) => setForm({ ...form, instructor: e.target.value })} placeholder="Dr. Iyer" />
              </div>
              <div className="field">
                <label>Color tag</label>
                <div style={{ display: "flex", gap: 6, paddingTop: 6 }}>
                  {COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setForm({ ...form, color: c })}
                      style={{
                        width: 24, height: 24, borderRadius: "50%", background: c, border: form.color === c ? "3px solid #2E1D12" : "none", cursor: "pointer",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <button className="btn btn-felt" type="submit">Save class</button>
          </form>
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty-state">Your binder page is blank &mdash; add your first class above.</div>
      ) : (
        <div className="timetable-grid">
          {DAYS.filter((d) => items.some((i) => i.day === d)).map((day) => (
            <div className="day-column" key={day}>
              <h3 className="day-heading">{day}</h3>
              {items.filter((i) => i.day === day).map((i) => (
                <div className="class-chip" key={i.id} style={{ background: i.color }}>
                  <button className="del" onClick={() => remove(i.id)} title="Remove">&times;</button>
                  <span className="subj">{i.subject}</span>
                  <span className="meta">{i.start_time}&ndash;{i.end_time}{i.room ? ` \u00b7 ${i.room}` : ""}</span>
                  {i.instructor && <span className="meta">{i.instructor}</span>}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
