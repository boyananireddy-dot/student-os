# StudentOS

A skeuomorphic productivity app for college students — timetable, notes, assignments,
attendance, and an AI study assistant (powered by Groq). Leather-binder / desk aesthetic
throughout: brass rings, tab dividers, sticky notes, and a corkboard for assignments.

**Stack:** React (Vite) frontend · Flask backend · SQLite3 · Groq API for the AI assistant.
Ships as a single Render web service (Flask serves the built React app).

## Project structure

```
studentos/
  backend/
    app.py              Flask API + SQLite3 + Groq integration + serves built frontend
    requirements.txt
    .env.example
  frontend/
    src/
      App.jsx
      index.css          skeuomorphic design system
      components/        Timetable, Notes, Assignments, Attendance, AIAssistant
  render.yaml            Render deploy blueprint
```

## Run locally

**1. Backend**
```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # then paste your real Groq key into .env
export $(cat .env | xargs)  # or use python-dotenv / your shell's env loader
python app.py                # runs on http://localhost:5000
```

**2. Frontend** (separate terminal)
```bash
cd frontend
npm install
npm run dev                  # runs on http://localhost:5173, proxies /api to :5000
```

Open http://localhost:5173. The Vite dev server proxies API calls to Flask automatically.

## Groq API key

Get a key at https://console.groq.com (starts with `gsk_`). **Never commit it or paste it
into client-side code** — it's used only from the Flask backend via the `GROQ_API_KEY`
environment variable, so it's never exposed to the browser. Set it:
- Locally: in `backend/.env`
- On Render: as an environment variable in the service's dashboard (the blueprint marks it
  `sync: false` so you enter it manually after the first deploy)

Default model is `llama-3.3-70b-versatile`; override with the `GROQ_MODEL` env var if you'd
rather use another Groq-hosted model.

## Deploy to Render

1. Push this repo to GitHub.
2. In Render: **New > Blueprint**, point it at the repo — it will read `render.yaml` and
   create one web service (`studentos`) that builds the frontend, installs backend deps,
   and starts Flask with gunicorn.
3. After the first deploy, open the service's **Environment** tab and set `GROQ_API_KEY`.
4. Redeploy. Your app is live at the Render URL, API and frontend on the same origin.

**Note on the database:** Render's free plan has no persistent disk, so `studentos.db`
resets on every deploy/restart. For data that survives restarts, upgrade to a paid plan and
mount a persistent disk at `backend/`, or swap SQLite for a managed Postgres instance later.

## API overview

| Endpoint | Methods |
|---|---|
| `/api/timetable` | GET, POST; `/api/timetable/<id>` DELETE |
| `/api/notes` | GET, POST; `/api/notes/<id>` PUT, DELETE |
| `/api/assignments` | GET, POST; `/api/assignments/<id>` PUT, DELETE |
| `/api/attendance` | GET, POST; `/api/attendance/<id>` DELETE; `/api/attendance/summary` GET |
| `/api/ai/chat` | POST `{ message, history }` → `{ reply }` |
| `/api/ai/history` | GET last 100 chat messages |
| `/api/health` | GET service + Groq config status |
