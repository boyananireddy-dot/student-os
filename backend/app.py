import os
import sqlite3
import json
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory, g
from flask_cors import CORS
import urllib.request
import urllib.error

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "studentos.db")
FRONTEND_DIST = os.path.join(BASE_DIR, "..", "frontend", "dist")

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

app = Flask(__name__, static_folder=FRONTEND_DIST, static_url_path="")
CORS(app)


# ---------------------------------------------------------------------------
# Database helpers
# ---------------------------------------------------------------------------
def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


@app.teardown_appcontext
def close_db(exception=None):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.executescript(
        """
        CREATE TABLE IF NOT EXISTS timetable (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day TEXT NOT NULL,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            subject TEXT NOT NULL,
            room TEXT,
            instructor TEXT,
            color TEXT DEFAULT '#6B4226'
        );

        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT,
            subject TEXT,
            pinned INTEGER DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT,
            due_date TEXT,
            priority TEXT DEFAULT 'medium',
            status TEXT DEFAULT 'pending',
            notes TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL,
            date TEXT NOT NULL,
            status TEXT NOT NULL,
            note TEXT
        );

        CREATE TABLE IF NOT EXISTS chat_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            role TEXT NOT NULL,
            content TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        """
    )
    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# Timetable
# ---------------------------------------------------------------------------
@app.route("/api/timetable", methods=["GET"])
def get_timetable():
    db = get_db()
    rows = db.execute(
        "SELECT * FROM timetable ORDER BY CASE day "
        "WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3 "
        "WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 "
        "WHEN 'Sunday' THEN 7 END, start_time"
    ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/timetable", methods=["POST"])
def add_timetable():
    data = request.get_json(force=True)
    db = get_db()
    cur = db.execute(
        "INSERT INTO timetable (day, start_time, end_time, subject, room, instructor, color) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (
            data.get("day"), data.get("start_time"), data.get("end_time"),
            data.get("subject"), data.get("room", ""), data.get("instructor", ""),
            data.get("color", "#6B4226"),
        ),
    )
    db.commit()
    return jsonify({"id": cur.lastrowid}), 201


@app.route("/api/timetable/<int:item_id>", methods=["DELETE"])
def delete_timetable(item_id):
    db = get_db()
    db.execute("DELETE FROM timetable WHERE id = ?", (item_id,))
    db.commit()
    return "", 204


# ---------------------------------------------------------------------------
# Notes
# ---------------------------------------------------------------------------
@app.route("/api/notes", methods=["GET"])
def get_notes():
    db = get_db()
    rows = db.execute("SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/notes", methods=["POST"])
def add_note():
    data = request.get_json(force=True)
    now = datetime.utcnow().isoformat()
    db = get_db()
    cur = db.execute(
        "INSERT INTO notes (title, content, subject, pinned, created_at, updated_at) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        (data.get("title", "Untitled"), data.get("content", ""), data.get("subject", ""),
         int(data.get("pinned", 0)), now, now),
    )
    db.commit()
    return jsonify({"id": cur.lastrowid}), 201


@app.route("/api/notes/<int:note_id>", methods=["PUT"])
def update_note(note_id):
    data = request.get_json(force=True)
    now = datetime.utcnow().isoformat()
    db = get_db()
    db.execute(
        "UPDATE notes SET title=?, content=?, subject=?, pinned=?, updated_at=? WHERE id=?",
        (data.get("title"), data.get("content"), data.get("subject"),
         int(data.get("pinned", 0)), now, note_id),
    )
    db.commit()
    return "", 204


@app.route("/api/notes/<int:note_id>", methods=["DELETE"])
def delete_note(note_id):
    db = get_db()
    db.execute("DELETE FROM notes WHERE id = ?", (note_id,))
    db.commit()
    return "", 204


# ---------------------------------------------------------------------------
# Assignments
# ---------------------------------------------------------------------------
@app.route("/api/assignments", methods=["GET"])
def get_assignments():
    db = get_db()
    rows = db.execute("SELECT * FROM assignments ORDER BY due_date ASC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/assignments", methods=["POST"])
def add_assignment():
    data = request.get_json(force=True)
    now = datetime.utcnow().isoformat()
    db = get_db()
    cur = db.execute(
        "INSERT INTO assignments (title, subject, due_date, priority, status, notes, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?)",
        (data.get("title"), data.get("subject", ""), data.get("due_date", ""),
         data.get("priority", "medium"), data.get("status", "pending"),
         data.get("notes", ""), now),
    )
    db.commit()
    return jsonify({"id": cur.lastrowid}), 201


@app.route("/api/assignments/<int:item_id>", methods=["PUT"])
def update_assignment(item_id):
    data = request.get_json(force=True)
    db = get_db()
    db.execute(
        "UPDATE assignments SET title=?, subject=?, due_date=?, priority=?, status=?, notes=? WHERE id=?",
        (data.get("title"), data.get("subject"), data.get("due_date"),
         data.get("priority"), data.get("status"), data.get("notes"), item_id),
    )
    db.commit()
    return "", 204


@app.route("/api/assignments/<int:item_id>", methods=["DELETE"])
def delete_assignment(item_id):
    db = get_db()
    db.execute("DELETE FROM assignments WHERE id = ?", (item_id,))
    db.commit()
    return "", 204


# ---------------------------------------------------------------------------
# Attendance
# ---------------------------------------------------------------------------
@app.route("/api/attendance", methods=["GET"])
def get_attendance():
    db = get_db()
    rows = db.execute("SELECT * FROM attendance ORDER BY date DESC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/attendance", methods=["POST"])
def add_attendance():
    data = request.get_json(force=True)
    db = get_db()
    cur = db.execute(
        "INSERT INTO attendance (subject, date, status, note) VALUES (?, ?, ?, ?)",
        (data.get("subject"), data.get("date"), data.get("status", "present"), data.get("note", "")),
    )
    db.commit()
    return jsonify({"id": cur.lastrowid}), 201


@app.route("/api/attendance/<int:item_id>", methods=["DELETE"])
def delete_attendance(item_id):
    db = get_db()
    db.execute("DELETE FROM attendance WHERE id = ?", (item_id,))
    db.commit()
    return "", 204


@app.route("/api/attendance/summary", methods=["GET"])
def attendance_summary():
    db = get_db()
    rows = db.execute(
        "SELECT subject, "
        "SUM(CASE WHEN status='present' THEN 1 ELSE 0 END) as present, "
        "COUNT(*) as total "
        "FROM attendance GROUP BY subject"
    ).fetchall()
    result = []
    for r in rows:
        pct = round((r["present"] / r["total"]) * 100, 1) if r["total"] else 0
        result.append({"subject": r["subject"], "present": r["present"], "total": r["total"], "percentage": pct})
    return jsonify(result)


# ---------------------------------------------------------------------------
# AI Study Assistant (Groq)
# ---------------------------------------------------------------------------
@app.route("/api/ai/chat", methods=["POST"])
def ai_chat():
    if not GROQ_API_KEY:
        return jsonify({"error": "GROQ_API_KEY is not configured on the server."}), 500

    data = request.get_json(force=True)
    user_message = data.get("message", "").strip()
    history = data.get("history", [])  # list of {role, content}

    if not user_message:
        return jsonify({"error": "Message is required."}), 400

    system_prompt = (
        "You are the AI Study Assistant inside StudentOS, a college productivity app. "
        "Help the student study effectively: explain concepts clearly, create summaries, "
        "generate practice questions, help plan study schedules around their assignments, "
        "and give concise, encouraging, practical answers. Use markdown formatting (headings, "
        "bullet points, bold) where it aids clarity. Keep answers focused, not overlong."
    )

    messages = [{"role": "system", "content": system_prompt}]
    for h in history[-10:]:
        if h.get("role") in ("user", "assistant") and h.get("content"):
            messages.append({"role": h["role"], "content": h["content"]})
    messages.append({"role": "user", "content": user_message})

    payload = json.dumps({
        "model": GROQ_MODEL,
        "messages": messages,
        "temperature": 0.6,
        "max_tokens": 1024,
    }).encode("utf-8")

    req = urllib.request.Request(
        GROQ_URL,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {GROQ_API_KEY}",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            resp_data = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")
        return jsonify({"error": f"Groq API error ({e.code}): {err_body}"}), 502
    except urllib.error.URLError as e:
        return jsonify({"error": f"Could not reach Groq API: {e.reason}"}), 502

    try:
        reply = resp_data["choices"][0]["message"]["content"]
    except (KeyError, IndexError):
        return jsonify({"error": "Unexpected response from Groq API.", "raw": resp_data}), 502

    now = datetime.utcnow().isoformat()
    db = get_db()
    db.execute("INSERT INTO chat_history (role, content, created_at) VALUES (?, ?, ?)", ("user", user_message, now))
    db.execute("INSERT INTO chat_history (role, content, created_at) VALUES (?, ?, ?)", ("assistant", reply, now))
    db.commit()

    return jsonify({"reply": reply})


@app.route("/api/ai/history", methods=["GET"])
def ai_history():
    db = get_db()
    rows = db.execute("SELECT role, content, created_at FROM chat_history ORDER BY id ASC LIMIT 100").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "groq_configured": bool(GROQ_API_KEY)})


# ---------------------------------------------------------------------------
# Serve React frontend (built dist)
# ---------------------------------------------------------------------------
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, "index.html")


init_db()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
