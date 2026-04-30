import json
import os
from io import BytesIO
from urllib import error, request

from flask import Flask, jsonify, render_template, request as flask_request
from pypdf import PdfReader


OPENAI_API_URL = "https://api.openai.com/v1/chat/completions"
DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")


# used when no API key is set — just builds something reasonable from raw notes
def _build_fallback_response(task, notes, days, exam_date, attendance_summary):
    lines = [l.strip() for l in notes.splitlines() if l.strip()]
    if not lines:
        return "Add some notes first, then try the AI tools."

    if task == "summarize":
        picked = lines[:5]
        bullet_block = "\n".join("- " + ln[:140] for ln in picked)
        return "Quick summary from your notes:\n" + bullet_block

    if task == "study_plan":
        n = max(1, min(days, 30))
        # split lines across days roughly evenly
        day_chunks = [lines[i::n] for i in range(n)]
        out = []
        for idx, chunk in enumerate(day_chunks, start=1):
            if not chunk:
                continue
            topics = ", ".join(item[:60] for item in chunk[:3])
            out.append(f"Day {idx}: Revise {topics}.")
        return "Draft study plan (local mode):\n" + "\n".join(out[:n])

    if task == "subject_plan":
        rows = [r for r in attendance_summary.splitlines() if r.strip()]
        if not rows:
            return (
                "Subject-wise plan (local mode):\n"
                "- No attendance data yet. Start marking lectures daily.\n"
                "- Prioritize difficult notes first.\n"
                "- Review one core subject every evening."
            )
        body = "\n".join("- " + r for r in rows[:6])
        return (
            "Subject-wise plan (local mode):\n"
            "- Prioritize low-attendance subjects first.\n"
            + body
            + "\n- Add 20-minute daily revision for weakest subject."
        )

    if task == "exam_plan":
        if exam_date:
            return (
                f"Exam countdown plan (local mode) till {exam_date}:\n"
                "- Week 1: complete syllabus coverage.\n"
                "- Week 2: topic-wise problem solving.\n"
                "- Last week: mock tests + error log revision."
            )
        return "Set an exam date first to generate a countdown study plan."

    # default/fallback suggestions
    return (
        "Suggestions:\n"
        "- Start with difficult topics first.\n"
        "- Use 25-minute focus sessions with 5-minute breaks.\n"
        "- End each day with a 10-minute quick revision quiz."
    )


def _call_openai(task, notes, days, exam_date, attendance_summary):
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return _build_fallback_response(task, notes, days, exam_date, attendance_summary), "fallback"

    # map each task to what we actually want GPT to do
    prompts = {
        "summarize":    "Summarize the student's notes into concise bullet points and highlight key formulas/concepts.",
        "study_plan":   f"Create a realistic {days}-day study plan with daily goals, revision, and short breaks.",
        "suggestions":  "Give practical productivity and exam-prep suggestions based on the notes.",
        "subject_plan": "Create a subject-wise study plan and prioritize subjects with lower attendance.",
        "exam_plan":    f"Create a countdown-based exam preparation plan until {exam_date or 'the provided exam date'}."
    }
    instruction = prompts.get(task, prompts["suggestions"])

    body = {
        "model": DEFAULT_MODEL,
        "messages": [
            {
                "role": "system",
                "content": "You are a helpful academic assistant for college students."
            },
            {
                "role": "user",
                "content": (
                    f"{instruction}\n\n"
                    f"Notes:\n{notes}\n\n"
                    f"Attendance summary by subject:\n{attendance_summary or 'Not provided'}\n\n"
                    f"Exam date: {exam_date or 'Not provided'}\n\n"
                    "Keep response concise and actionable."
                )
            }
        ],
        "temperature": 0.4
    }

    req = request.Request(
        OPENAI_API_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}"
        },
        method="POST"
    )

    try:
        with request.urlopen(req, timeout=30) as resp:
            parsed = json.loads(resp.read().decode("utf-8"))
            text_out = parsed["choices"][0]["message"]["content"].strip()
            return text_out, "openai"
    except (error.URLError, error.HTTPError, KeyError, IndexError, json.JSONDecodeError):
        return _build_fallback_response(task, notes, days, exam_date, attendance_summary), "fallback"


def create_app():
    app = Flask(__name__)

    @app.route("/")
    def index():
        return render_template("index.html")

    @app.route("/api/ai", methods=["POST"])
    def ai_assistant():
        data = flask_request.get_json(silent=True) or {}

        task     = str(data.get("task", "summarize")).strip().lower()
        notes    = str(data.get("notes", "")).strip()
        days     = max(1, min(int(data.get("days", 7) or 7), 30))
        exam_date           = str(data.get("examDate", "")).strip()
        attendance_summary  = str(data.get("attendanceSummary", "")).strip()

        if not notes:
            return jsonify({"ok": False, "error": "Notes are required."}), 400

        answer, src = _call_openai(task, notes, days, exam_date, attendance_summary)
        return jsonify({"ok": True, "result": answer, "source": src})

    @app.route("/api/ai/upload-pdf", methods=["POST"])
    def upload_pdf_notes():
        pdf_file = flask_request.files.get("pdf")
        if not pdf_file:
            return jsonify({"ok": False, "error": "PDF file is required."}), 400

        fname = (pdf_file.filename or "").lower()
        if not fname.endswith(".pdf"):
            return jsonify({"ok": False, "error": "Only PDF files are supported."}), 400

        try:
            raw = pdf_file.read()
            reader = PdfReader(BytesIO(raw))
            pages = []
            for pg in reader.pages:
                chunk = (pg.extract_text() or "").strip()
                pages.append(chunk)
            full_text = "\n\n".join(c for c in pages if c).strip()
        except Exception:
            return jsonify({"ok": False, "error": "Could not read this PDF."}), 400

        if not full_text:
            return jsonify({"ok": False, "error": "No readable text found in this PDF."}), 400

        cap = 50000
        clipped = full_text[:cap]
        return jsonify({
            "ok":      True,
            "text":    clipped,
            "chars":   len(clipped),
            "trimmed": len(full_text) > cap
        })

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True)