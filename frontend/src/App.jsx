import { useState } from "react";
import Timetable from "./components/Timetable.jsx";
import Notes from "./components/Notes.jsx";
import Assignments from "./components/Assignments.jsx";
import Attendance from "./components/Attendance.jsx";
import AIAssistant from "./components/AIAssistant.jsx";

const TABS = [
  { key: "timetable", label: "Timetable", icon: "\u{1F4C5}" },
  { key: "notes", label: "Notes", icon: "\u{1F4D3}" },
  { key: "assignments", label: "Assignments", icon: "\u{1F4CC}" },
  { key: "attendance", label: "Attendance", icon: "\u{2705}" },
  { key: "ai", label: "Study Assistant", icon: "\u{1F393}" },
];

export default function App() {
  const [active, setActive] = useState("timetable");

  return (
    <div className="app-shell">
      <aside className="binder">
        <div className="binder-rings">
          {Array.from({ length: 6 }).map((_, i) => (
            <div className="ring" key={i} />
          ))}
        </div>
        <div className="brand">
          <h1 className="brand-title">StudentOS</h1>
          <p className="brand-sub">your desk, digitized</p>
        </div>
        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`tab ${active === t.key ? "active" : ""}`}
              onClick={() => setActive(t.key)}
            >
              <span className="tab-icon">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
        <div className="binder-footer">Semester binder &mdash; keep it tidy!</div>
      </aside>

      <main className="desk">
        <div className="page">
          {active === "timetable" && <Timetable />}
          {active === "notes" && <Notes />}
          {active === "assignments" && <Assignments />}
          {active === "attendance" && <Attendance />}
          {active === "ai" && <AIAssistant />}
        </div>
      </main>
    </div>
  );
}
