import hashlib
import json
import os
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")
DB_PATH = os.path.join(BASE_DIR, "smart_hiring.db")

DEFAULT_JOBS = [
    ("job-1", "Full Stack Web Developer", "Engineering", 1, "B.Tech / BCA / MCA",
     ["HTML", "CSS", "JavaScript", "Bootstrap", "Node.js", "SQL"], "Dehradun / Hybrid"),
    ("job-2", "UI/UX & Frontend Engineer", "Design", 1, "B.Tech / B.Des",
     ["HTML", "CSS", "JavaScript", "React", "Figma", "Tailwind"], "Haldwani / Remote"),
    ("job-3", "Backend & Database Architect", "Data & AI", 2, "B.Tech CSE / MCA",
     ["Python", "SQL", "REST API", "Database Design", "Node.js"], "Bhimtal / On-site"),
    ("job-4", "Associate Product Analyst", "Product", 0, "B.Tech / BBA / MBA",
     ["SQL", "Requirement Analysis", "Python", "Data Visualization"], "Remote"),
]

DEFAULT_CANDIDATES = [
    ("cand-1", "Jahnvi Agarwal", "Backend & System Architect", 2, "B.Tech CSE",
     ["Python", "SQL", "Database Design", "REST API", "Requirement Analysis", "JavaScript"],
     "jahnviagarwal2110@gmail.com", "Shortlisted", 92),
    ("cand-2", "Vivek Singh Mehra", "UI/UX & Frontend Engineer", 2, "B.Tech CSE",
     ["HTML", "CSS", "JavaScript", "Bootstrap", "Tailwind", "Figma", "React"],
     "vivekmehra46@gmail.com", "Shortlisted", 90),
    ("cand-3", "Riya Rawat", "Full Stack Developer", 3, "MCA",
     ["JavaScript", "React", "Node.js", "SQL", "HTML", "CSS"],
     "riya.rawat@example.com", "Interview", 88),
    ("cand-4", "Karan Bisht", "Data & Product Analyst", 1, "B.Tech IT",
     ["Python", "SQL", "Data Visualization", "Requirement Analysis"],
     "karan.bisht@example.com", "Screening", 0),
    ("cand-5", "Ananya Pant", "Frontend Developer", 0, "BCA",
     ["HTML", "CSS", "JavaScript", "Bootstrap"],
     "ananya.pant@example.com", "Applied", 0),
]


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(force_reset=False):
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS jobs (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                department TEXT NOT NULL,
                min_exp INTEGER NOT NULL,
                qualification TEXT NOT NULL,
                skills TEXT NOT NULL,
                location TEXT NOT NULL,
                created_at REAL NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS candidates (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                exp INTEGER NOT NULL,
                qualification TEXT NOT NULL,
                skills TEXT NOT NULL,
                email TEXT NOT NULL,
                stage TEXT NOT NULL DEFAULT 'Applied',
                interview_score INTEGER NOT NULL DEFAULT 0,
                created_at REAL NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                role TEXT NOT NULL,
                password_hash TEXT NOT NULL
            )
        """)

        if force_reset:
            conn.execute("DELETE FROM jobs")
            conn.execute("DELETE FROM candidates")

        if conn.execute("SELECT COUNT(*) FROM jobs").fetchone()[0] == 0:
            now = time.time()
            for j in DEFAULT_JOBS:
                conn.execute(
                    "INSERT INTO jobs (id, title, department, min_exp, qualification, skills, location, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (j[0], j[1], j[2], j[3], j[4], json.dumps(j[5]), j[6], now),
                )

        if conn.execute("SELECT COUNT(*) FROM candidates").fetchone()[0] == 0:
            now = time.time()
            for c in DEFAULT_CANDIDATES:
                conn.execute(
                    "INSERT INTO candidates (id, name, role, exp, qualification, skills, email, stage, interview_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (c[0], c[1], c[2], c[3], c[4], json.dumps(c[5]), c[6], c[7], c[8], now),
                )
        conn.commit()


def row_to_job(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "department": row["department"],
        "minExp": row["min_exp"],
        "qualification": row["qualification"],
        "skills": json.loads(row["skills"]),
        "location": row["location"],
    }


def row_to_cand(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "role": row["role"],
        "exp": row["exp"],
        "qualification": row["qualification"],
        "skills": json.loads(row["skills"]),
        "email": row["email"],
        "stage": row["stage"],
        "interviewScore": row["interview_score"],
    }


def compute_match(cand, job, weights):
    job_skills = [s.lower().strip() for s in job["skills"]]
    cand_skills = [s.lower().strip() for s in cand["skills"]]
    matched = [s for s in job["skills"] if s.lower().strip() in cand_skills]
    missing = [s for s in job["skills"] if s.lower().strip() not in cand_skills]

    total_w = (weights.get("skill", 60) + weights.get("exp", 25) + weights.get("qual", 15)) or 1
    w_skill = weights.get("skill", 60) / total_w
    w_exp = weights.get("exp", 25) / total_w
    w_qual = weights.get("qual", 15) / total_w

    skill_ratio = (len(matched) / len(job_skills)) if job_skills else 1.0
    exp_ratio = min(1.0, cand["exp"] / job["minExp"]) if job["minExp"] > 0 else 1.0
    q_low = cand["qualification"].lower()
    qual_match = 1.0 if any(k in q_low for k in ("b.tech", "mca", "bca")) else 0.7

    score = round((skill_ratio * w_skill + exp_ratio * w_exp + qual_match * w_qual) * 100)
    return {"score": score, "matched": matched, "missing": missing}


class SmartHiringHandler(BaseHTTPRequestHandler):
    def _send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return {}
        raw = self.rfile.read(length).decode("utf-8")
        return json.loads(raw)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            return self._send_json(200, {"status": "ok", "database": "sqlite3", "dbFile": "smart_hiring.db"})

        if path == "/api/jobs":
            with get_conn() as conn:
                rows = conn.execute("SELECT * FROM jobs ORDER BY created_at DESC").fetchall()
            return self._send_json(200, {"jobs": [row_to_job(r) for r in rows]})

        if path == "/api/candidates":
            with get_conn() as conn:
                rows = conn.execute("SELECT * FROM candidates ORDER BY created_at DESC").fetchall()
            return self._send_json(200, {"candidates": [row_to_cand(r) for r in rows]})

        rel = "index.html" if path == "/" else path.lstrip("/")
        target = os.path.normpath(os.path.join(PUBLIC_DIR, rel))
        if not target.startswith(PUBLIC_DIR) or not os.path.isfile(target):
            return self._send_json(404, {"error": "Not found"})

        ext = os.path.splitext(target)[1].lower()
        mime = {
            ".html": "text/html; charset=utf-8",
            ".css": "text/css; charset=utf-8",
            ".js": "application/javascript; charset=utf-8",
            ".json": "application/json; charset=utf-8",
        }.get(ext, "application/octet-stream")

        with open(target, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        try:
            body = self._read_json()
        except Exception:
            return self._send_json(400, {"error": "Invalid JSON body"})

        if path == "/api/jobs":
            job_id = "job-" + str(int(time.time() * 1000))
            skills = body.get("skills", [])
            with get_conn() as conn:
                conn.execute(
                    "INSERT INTO jobs (id, title, department, min_exp, qualification, skills, location, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        job_id,
                        body.get("title", "Untitled Role"),
                        body.get("department", "Engineering"),
                        int(body.get("minExp", 0)),
                        body.get("qualification", "B.Tech"),
                        json.dumps(skills),
                        body.get("location", "Remote"),
                        time.time(),
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
            return self._send_json(201, {"job": row_to_job(row)})

        if path == "/api/candidates":
            cand_id = "cand-" + str(int(time.time() * 1000))
            skills = body.get("skills", [])
            with get_conn() as conn:
                conn.execute(
                    "INSERT INTO candidates (id, name, role, exp, qualification, skills, email, stage, interview_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        cand_id,
                        body.get("name", "Candidate"),
                        body.get("role", "Developer"),
                        int(body.get("exp", 0)),
                        body.get("qualification", "B.Tech"),
                        json.dumps(skills),
                        body.get("email", "candidate@example.com"),
                        body.get("stage", "Applied"),
                        0,
                        time.time(),
                    ),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM candidates WHERE id = ?", (cand_id,)).fetchone()
            return self._send_json(201, {"candidate": row_to_cand(row)})

        if path == "/api/match":
            job_id = body.get("jobId")
            weights = body.get("weights", {"skill": 60, "exp": 25, "qual": 15})
            with get_conn() as conn:
                j_row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
                if not j_row:
                    j_row = conn.execute("SELECT * FROM jobs LIMIT 1").fetchone()
                c_rows = conn.execute("SELECT * FROM candidates").fetchall()
            if not j_row:
                return self._send_json(200, {"matches": []})
            job = row_to_job(j_row)
            ranked = []
            for cr in c_rows:
                cand = row_to_cand(cr)
                ranked.append({"cand": cand, "match": compute_match(cand, job, weights)})
            ranked.sort(key=lambda x: x["match"]["score"], reverse=True)
            return self._send_json(200, {"job": job, "matches": ranked})

        if path == "/api/sql":
            query = (body.get("query") or "").strip()
            if not query.lower().startswith("select"):
                return self._send_json(400, {"error": "Only read-only SELECT queries are permitted."})
            t0 = time.time()
            try:
                with get_conn() as conn:
                    cur = conn.execute(query)
                    cols = [d[0] for d in cur.description] if cur.description else []
                    rows = [list(r) for r in cur.fetchall()]
                ms = round((time.time() - t0) * 1000, 2)
                return self._send_json(200, {"columns": cols, "rows": rows, "elapsedMs": ms})
            except Exception as exc:
                return self._send_json(400, {"error": str(exc)})

        if path in ("/api/auth/register", "/api/auth/login"):
            email = (body.get("email") or "").strip().lower()
            role = body.get("role", "Recruiter")
            name = (body.get("name") or email.split("@")[0] or "User").strip()
            pw_hash = hashlib.sha256((email + ":smart_hire").encode()).hexdigest()
            with get_conn() as conn:
                existing = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
                if not existing:
                    uid = "user-" + str(int(time.time() * 1000))
                    conn.execute(
                        "INSERT INTO users (id, name, email, role, password_hash) VALUES (?, ?, ?, ?, ?)",
                        (uid, name, email, role, pw_hash),
                    )
                    conn.commit()
                else:
                    conn.execute("UPDATE users SET role = ? WHERE email = ?", (role, email))
                    conn.commit()
                    name = existing["name"]
            return self._send_json(200, {"user": {"name": name, "email": email, "role": role}})

        if path == "/api/reset":
            init_db(force_reset=True)
            return self._send_json(200, {"status": "reset_complete"})

        return self._send_json(404, {"error": "Unknown API endpoint"})

    def do_PATCH(self):
        parsed = urlparse(self.path)
        parts = [p for p in parsed.path.split("/") if p]
        if len(parts) == 4 and parts[0] == "api" and parts[1] == "candidates" and parts[3] == "stage":
            cand_id = parts[2]
            body = self._read_json()
            stage = body.get("stage", "Applied")
            score = body.get("interviewScore")
            with get_conn() as conn:
                if score is not None:
                    conn.execute(
                        "UPDATE candidates SET stage = ?, interview_score = ? WHERE id = ?",
                        (stage, int(score), cand_id),
                    )
                else:
                    conn.execute("UPDATE candidates SET stage = ? WHERE id = ?", (stage, cand_id))
                conn.commit()
                row = conn.execute("SELECT * FROM candidates WHERE id = ?", (cand_id,)).fetchone()
            if not row:
                return self._send_json(404, {"error": "Candidate not found"})
            return self._send_json(200, {"candidate": row_to_cand(row)})
        return self._send_json(404, {"error": "Unknown PATCH endpoint"})


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", "5000"))
    print(f"Smart Hiring System (Backend + SQLite) running at http://127.0.0.1:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), SmartHiringHandler).serve_forever()