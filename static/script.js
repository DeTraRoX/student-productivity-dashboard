// ---- storage keys ----
const STORAGE_KEYS = {
  USERS: "spd_users",
  CURRENT_USER: "spd_current_user",
  THEME: "spd_theme"
};

function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "{}");
}
function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}
function getCurrentUserId() {
  return localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
}
function setCurrentUserId(id) {
  if (id) localStorage.setItem(STORAGE_KEYS.CURRENT_USER, id);
  else localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
}
function getTheme() {
  return localStorage.getItem(STORAGE_KEYS.THEME) || "light";
}
function setTheme(t) {
  localStorage.setItem(STORAGE_KEYS.THEME, t);
}


// ---- app state ----
let activeUser = null;
let pomodoro = {
  isRunning: false,
  isFocus: true,
  remainingSeconds: 25 * 60,
  intervalId: null
};

/*
  user shape (keyed by username):
  {
    password: string,
    data: {
      tasks: [{id, title, priority, completed}],
      notes: [{id, title, body, createdAt}],
      goals: [{id, title, completed}],
      settings: { theme, focusDuration, breakDuration }
    }
  }
*/


// ---- grab DOM refs ----
const authScreen   = document.getElementById("auth-screen");
const dashboard    = document.getElementById("dashboard");

const loginTab     = document.getElementById("login-tab");
const signupTab    = document.getElementById("signup-tab");
const authForm     = document.getElementById("auth-form");
const authUsername = document.getElementById("auth-username");
const authPassword = document.getElementById("auth-password");
const authError    = document.getElementById("auth-error");
const authSubmit   = document.getElementById("auth-submit");

const userDisplay = document.getElementById("user-display");
const todayLabel  = document.getElementById("today-label");
const themeToggle = document.getElementById("theme-toggle");
const logoutBtn   = document.getElementById("logout-btn");

// tasks
const taskForm          = document.getElementById("task-form");
const taskTitle         = document.getElementById("task-title");
const taskPriority      = document.getElementById("task-priority");
const taskList          = document.getElementById("task-list");
const taskCount         = document.getElementById("task-count");
const taskProgress      = document.getElementById("task-progress");
const taskProgressLabel = document.getElementById("task-progress-label");

// pomodoro
const pomodoroDisplay   = document.getElementById("pomodoro-display");
const pomodoroStartBtn  = document.getElementById("pomodoro-start");
const pomodoroPauseBtn  = document.getElementById("pomodoro-pause");
const pomodoroResetBtn  = document.getElementById("pomodoro-reset");
const focusDurationInput = document.getElementById("focus-duration");
const breakDurationInput = document.getElementById("break-duration");
const pomodoroStatus    = document.getElementById("pomodoro-status");

// goals
const goalForm  = document.getElementById("goal-form");
const goalTitle = document.getElementById("goal-title");
const goalList  = document.getElementById("goal-list");

// notes
const noteForm  = document.getElementById("note-form");
const noteTitle = document.getElementById("note-title");
const noteBody  = document.getElementById("note-body");
const noteList  = document.getElementById("note-list");

// AI panel
const aiPlanDaysInput   = document.getElementById("ai-plan-days");
const aiExamDateInput   = document.getElementById("ai-exam-date");
const aiPdfFileInput    = document.getElementById("ai-pdf-file");
const aiUploadPdfBtn    = document.getElementById("ai-upload-pdf-btn");
const aiPdfStatus       = document.getElementById("ai-pdf-status");
const aiSummarizeBtn    = document.getElementById("ai-summarize-btn");
const aiPlanBtn         = document.getElementById("ai-plan-btn");
const aiSubjectPlanBtn  = document.getElementById("ai-subject-plan-btn");
const aiExamPlanBtn     = document.getElementById("ai-exam-plan-btn");
const aiSuggestBtn      = document.getElementById("ai-suggest-btn");
const aiAddTasksBtn     = document.getElementById("ai-add-tasks-btn");
const aiOutput          = document.getElementById("ai-output");
const aiSourceBadge     = document.getElementById("ai-source-badge");

// attendance
const attendanceDateInput      = document.getElementById("attendance-date");
const attendanceMonthLabel     = document.getElementById("attendance-month-label");
const attendancePresentCount   = document.getElementById("attendance-present-count");
const attendanceAbsentCount    = document.getElementById("attendance-absent-count");
const attendancePercentage     = document.getElementById("attendance-percentage");
const attendanceTargetMessage  = document.getElementById("attendance-target-message");
const attendanceTableBody      = document.getElementById("attendance-table-body");


// ---- timetable config ----
const TIMETABLE = [
  { day: "Monday", slots: [
    { id: "MON-1", time: "09:00 - 10:00", subject: "Mathematics" },
    { id: "MON-2", time: "10:15 - 11:15", subject: "Physics" },
    { id: "MON-3", time: "12:00 - 01:00", subject: "Computer Science" }
  ]},
  { day: "Tuesday", slots: [
    { id: "TUE-1", time: "09:00 - 10:00", subject: "Chemistry" },
    { id: "TUE-2", time: "10:15 - 11:15", subject: "English" },
    { id: "TUE-3", time: "12:00 - 01:00", subject: "Data Structures" }
  ]},
  { day: "Wednesday", slots: [
    { id: "WED-1", time: "09:00 - 10:00", subject: "Electronics" },
    { id: "WED-2", time: "10:15 - 11:15", subject: "Mathematics" },
    { id: "WED-3", time: "12:00 - 01:00", subject: "Operating Systems" }
  ]},
  { day: "Thursday", slots: [
    { id: "THU-1", time: "09:00 - 10:00", subject: "Physics" },
    { id: "THU-2", time: "10:15 - 11:15", subject: "Computer Networks" },
    { id: "THU-3", time: "12:00 - 01:00", subject: "Database Systems" }
  ]},
  { day: "Friday", slots: [
    { id: "FRI-1", time: "09:00 - 10:00", subject: "Chemistry Lab" },
    { id: "FRI-2", time: "10:15 - 11:15", subject: "Programming Lab" },
    { id: "FRI-3", time: "12:00 - 01:00", subject: "Soft Skills" }
  ]}
];


// ---- auth ----
let currentMode = "login";

function switchMode(mode) {
  currentMode = mode;
  if (mode === "login") {
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
    authSubmit.textContent = "Login";
  } else {
    signupTab.classList.add("active");
    loginTab.classList.remove("active");
    authSubmit.textContent = "Sign up";
  }
  authError.textContent = "";
  authForm.reset();
}

loginTab.addEventListener("click", () => switchMode("login"));
signupTab.addEventListener("click", () => switchMode("signup"));

authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const uname = authUsername.value.trim();
  const pwd   = authPassword.value.trim();
  if (!uname || !pwd) return;

  const users = getUsers();

  if (currentMode === "signup") {
    if (users[uname]) {
      authError.textContent = "Username already exists. Try logging in.";
      return;
    }
    users[uname] = {
      password: pwd,
      data: {
        tasks: [], notes: [], goals: [],
        attendance: { records: {} },
        settings: { theme: "light", focusDuration: 25, breakDuration: 5 }
      }
    };
    saveUsers(users);
    setCurrentUserId(uname);
    loadUser(uname);
  } else {
    const found = users[uname];
    if (!found || found.password !== pwd) {
      authError.textContent = "Invalid credentials.";
      return;
    }
    setCurrentUserId(uname);
    loadUser(uname);
  }
});


// ---- load / save user ----
function loadUser(uname) {
  const users = getUsers();
  const u = users[uname];
  if (!u) return;

  activeUser = u;
  fixUserShape(activeUser);
  userDisplay.textContent = uname;

  const theme = u.data.settings.theme || getTheme();
  applyTheme(theme);

  focusDurationInput.value = u.data.settings.focusDuration || 25;
  breakDurationInput.value = u.data.settings.breakDuration || 5;
  resetPomodoro();

  renderTasks();
  renderGoals();
  renderNotes();
  renderAttendance();
  refreshPdfStatus();
  updateTodayLabel();

  authScreen.classList.add("hidden");
  dashboard.classList.remove("hidden");
}

function saveUserData() {
  if (!activeUser) return;
  const uname = getCurrentUserId();
  const users = getUsers();
  users[uname] = activeUser;
  saveUsers(users);
}

// make sure old accounts don't break when new fields are added
function fixUserShape(u) {
  if (!u.data) u.data = {};
  if (!Array.isArray(u.data.tasks))  u.data.tasks  = [];
  if (!Array.isArray(u.data.notes))  u.data.notes  = [];
  if (!Array.isArray(u.data.goals))  u.data.goals  = [];

  if (!u.data.attendance || typeof u.data.attendance !== "object")
    u.data.attendance = { records: {} };
  if (!u.data.attendance.records || typeof u.data.attendance.records !== "object")
    u.data.attendance.records = {};

  if (!u.data.settings || typeof u.data.settings !== "object")
    u.data.settings = {};
  if (!u.data.ai || typeof u.data.ai !== "object")
    u.data.ai = {};
  if (typeof u.data.ai.pdfNotesText !== "string")
    u.data.ai.pdfNotesText = "";

  if (typeof u.data.settings.theme !== "string")         u.data.settings.theme = "light";
  if (typeof u.data.settings.focusDuration !== "number") u.data.settings.focusDuration = 25;
  if (typeof u.data.settings.breakDuration !== "number") u.data.settings.breakDuration = 5;
}


// ---- theme ----
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "light" ? "🌙" : "☀️";
  setTheme(theme);
  if (activeUser) {
    activeUser.data.settings.theme = theme;
    saveUserData();
  }
}

themeToggle.addEventListener("click", () => {
  const cur = document.documentElement.getAttribute("data-theme") || "light";
  applyTheme(cur === "light" ? "dark" : "light");
});


// ---- logout ----
logoutBtn.addEventListener("click", () => {
  setCurrentUserId(null);
  activeUser = null;
  dashboard.classList.add("hidden");
  authScreen.classList.remove("hidden");
  authForm.reset();
  aiPdfStatus.textContent = "No PDF uploaded";
});


// ---- tasks ----
function makeId() {
  return Date.now().toString(36) + Math.random().toString(16).slice(2, 6);
}

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!activeUser) return;
  const title = taskTitle.value.trim();
  const priority = taskPriority.value;
  if (!title) return;

  activeUser.data.tasks.push({ id: makeId(), title, priority, completed: false });
  saveUserData();
  taskForm.reset();
  renderTasks();
});

function toggleTaskCompleted(id) {
  const t = activeUser.data.tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveUserData();
  renderTasks();
}

function deleteTask(id) {
  activeUser.data.tasks = activeUser.data.tasks.filter(x => x.id !== id);
  saveUserData();
  renderTasks();
}

function renderTasks() {
  if (!activeUser) return;
  const tasks = activeUser.data.tasks;

  const rank = { high: 0, medium: 1, low: 2 };
  tasks.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return rank[a.priority] - rank[b.priority];
  });

  taskList.innerHTML = "";
  tasks.forEach(task => {
    const li = document.createElement("li");
    li.className = "task-item" + (task.completed ? " completed" : "");
    li.innerHTML = `
      <input type="checkbox" ${task.completed ? "checked" : ""} />
      <span class="task-title">${task.title}</span>
      <span class="task-priority-pill priority-${task.priority}">${task.priority}</span>
      <span class="icon-delete" title="Delete task">✕</span>
    `;
    li.querySelector("input[type='checkbox']").addEventListener("change", () => toggleTaskCompleted(task.id));
    li.querySelector(".icon-delete").addEventListener("click", () => deleteTask(task.id));
    taskList.appendChild(li);
  });

  taskCount.textContent = `${tasks.length} task${tasks.length !== 1 ? "s" : ""}`;
  const done = tasks.filter(t => t.completed).length;
  const pct  = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);
  taskProgress.style.width = `${pct}%`;
  taskProgressLabel.textContent = `${pct}%`;
}


// ---- pomodoro ----
function resetPomodoro() {
  const mins = Number(focusDurationInput.value) || 25;
  pomodoro.isRunning = false;
  pomodoro.isFocus = true;
  pomodoro.remainingSeconds = mins * 60;
  if (pomodoro.intervalId) clearInterval(pomodoro.intervalId);
  pomodoro.intervalId = null;
  updatePomodoroDisplay();
  updatePomodoroStatus();
}

function updatePomodoroDisplay() {
  const m = Math.floor(pomodoro.remainingSeconds / 60).toString().padStart(2, "0");
  const s = (pomodoro.remainingSeconds % 60).toString().padStart(2, "0");
  pomodoroDisplay.textContent = `${m}:${s}`;
}

function updatePomodoroStatus(msg) {
  if (msg) { pomodoroStatus.textContent = msg; return; }
  if (!pomodoro.isRunning) {
    pomodoroStatus.textContent = pomodoro.isFocus ? "Focus session paused." : "Break paused.";
  } else {
    pomodoroStatus.textContent = pomodoro.isFocus
      ? "Focus time: stay concentrated on your task."
      : "Break time: relax and move around.";
  }
}

function startPomodoro() {
  if (pomodoro.isRunning) return;
  pomodoro.isRunning = true;

  if (activeUser) {
    activeUser.data.settings.focusDuration = Number(focusDurationInput.value) || 25;
    activeUser.data.settings.breakDuration = Number(breakDurationInput.value) || 5;
    saveUserData();
  }

  pomodoro.intervalId = setInterval(() => {
    if (pomodoro.remainingSeconds > 0) {
      pomodoro.remainingSeconds--;
      updatePomodoroDisplay();
    } else {
      const wasFocus  = pomodoro.isFocus;
      const focusMins = Number(focusDurationInput.value) || 25;
      const breakMins = Number(breakDurationInput.value) || 5;
      pomodoro.isFocus = !pomodoro.isFocus;
      pomodoro.remainingSeconds = pomodoro.isFocus ? focusMins * 60 : breakMins * 60;
      updatePomodoroDisplay();
      updatePomodoroStatus(
        wasFocus ? "Focus session complete! Time for a break." : "Break finished! Back to focus."
      );
      try { window.navigator.vibrate?.(150); } catch (_) {}
    }
  }, 1000);

  updatePomodoroStatus();
}

function pausePomodoro() {
  pomodoro.isRunning = false;
  if (pomodoro.intervalId) clearInterval(pomodoro.intervalId);
  pomodoro.intervalId = null;
  updatePomodoroStatus();
}

pomodoroStartBtn.addEventListener("click", startPomodoro);
pomodoroPauseBtn.addEventListener("click", pausePomodoro);
pomodoroResetBtn.addEventListener("click", resetPomodoro);


// ---- goals ----
goalForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!activeUser) return;
  const title = goalTitle.value.trim();
  if (!title) return;
  activeUser.data.goals.push({ id: makeId(), title, completed: false });
  saveUserData();
  goalForm.reset();
  renderGoals();
});

function toggleGoalCompleted(id) {
  const g = activeUser.data.goals.find(x => x.id === id);
  if (!g) return;
  g.completed = !g.completed;
  saveUserData();
  renderGoals();
}

function deleteGoal(id) {
  activeUser.data.goals = activeUser.data.goals.filter(x => x.id !== id);
  saveUserData();
  renderGoals();
}

function renderGoals() {
  if (!activeUser) return;
  goalList.innerHTML = "";
  activeUser.data.goals.forEach(goal => {
    const li = document.createElement("li");
    li.className = "goal-item" + (goal.completed ? " completed" : "");
    li.innerHTML = `
      <input type="checkbox" ${goal.completed ? "checked" : ""} />
      <span class="goal-title">${goal.title}</span>
      <span class="icon-delete" title="Delete goal">✕</span>
    `;
    li.querySelector("input[type='checkbox']").addEventListener("change", () => toggleGoalCompleted(goal.id));
    li.querySelector(".icon-delete").addEventListener("click", () => deleteGoal(goal.id));
    goalList.appendChild(li);
  });
}


// ---- notes ----
noteForm.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!activeUser) return;
  const title = noteTitle.value.trim();
  const body  = noteBody.value.trim();
  if (!title || !body) return;

  activeUser.data.notes.unshift({
    id: makeId(), title, body,
    createdAt: new Date().toISOString()
  });
  saveUserData();
  noteForm.reset();
  renderNotes();
});

function deleteNote(id) {
  activeUser.data.notes = activeUser.data.notes.filter(x => x.id !== id);
  saveUserData();
  renderNotes();
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function renderNotes() {
  if (!activeUser) return;
  noteList.innerHTML = "";
  activeUser.data.notes.forEach(note => {
    const li = document.createElement("li");
    li.className = "note-item";
    li.innerHTML = `
      <div class="note-header">
        <span class="note-title">${note.title}</span>
        <div class="note-meta">
          <span>${fmtDate(note.createdAt)}</span>
          <span class="icon-delete" title="Delete note" style="margin-left:8px;">✕</span>
        </div>
      </div>
      <div class="note-body">${note.body}</div>
    `;
    li.querySelector(".icon-delete").addEventListener("click", () => deleteNote(note.id));
    noteList.appendChild(li);
  });
}


// ---- AI assistant ----
function gatherNotes() {
  if (!activeUser || !Array.isArray(activeUser.data.notes)) return "";
  const manual = activeUser.data.notes
    .map((n, i) => `Note ${i + 1}: ${n.title}\n${n.body}`)
    .join("\n\n");
  const pdfText = (activeUser.data.ai?.pdfNotesText || "").trim();
  if (!pdfText) return manual;
  return `${manual}\n\nPDF Notes:\n${pdfText}`.trim();
}

function lockAIButtons(lock) {
  [aiSummarizeBtn, aiPlanBtn, aiSubjectPlanBtn, aiExamPlanBtn, aiSuggestBtn, aiAddTasksBtn]
    .forEach(btn => { btn.disabled = lock; });
}

function buildAttendanceSummary() {
  if (!activeUser) return "";

  // init per-subject counters
  const stats = {};
  TIMETABLE.forEach(({ slots }) => {
    slots.forEach(s => {
      if (!stats[s.subject]) stats[s.subject] = { present: 0, absent: 0 };
    });
  });

  // map lecture id -> subject
  const idToSubject = {};
  TIMETABLE.forEach(({ slots }) => {
    slots.forEach(s => { idToSubject[s.id] = s.subject; });
  });

  Object.entries(activeUser.data.attendance.records).forEach(([key, val]) => {
    const lid = key.split("|")[1];
    const subj = idToSubject[lid];
    if (!subj || !stats[subj]) return;
    if (val === "present") stats[subj].present++;
    if (val === "absent")  stats[subj].absent++;
  });

  return Object.entries(stats).map(([subj, s]) => {
    const total = s.present + s.absent;
    const pct = total === 0 ? 0 : Math.round((s.present / total) * 100);
    return `${subj}: ${s.present} present, ${s.absent} absent, ${pct}%`;
  }).join("\n");
}

async function runAIAssistant(task) {
  if (!activeUser) return;
  const notes = gatherNotes();
  if (!notes.trim()) {
    aiOutput.textContent = "Add at least one note to use the AI assistant.";
    aiSourceBadge.textContent = "Needs notes";
    return;
  }

  const days             = Number(aiPlanDaysInput.value) || 7;
  const examDate         = aiExamDateInput.value || "";
  const attendanceSummary = buildAttendanceSummary();

  lockAIButtons(true);
  aiOutput.textContent = "Generating response...";
  aiSourceBadge.textContent = "Working";

  try {
    const res  = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task, notes, days, examDate, attendanceSummary })
    });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || "AI request failed.");

    aiOutput.textContent    = json.result;
    aiSourceBadge.textContent = json.source === "openai" ? "AI Online" : "Local Fallback";
  } catch (err) {
    aiOutput.textContent    = `Could not generate AI response: ${err.message}`;
    aiSourceBadge.textContent = "Error";
  } finally {
    lockAIButtons(false);
  }
}

aiSummarizeBtn.addEventListener("click",   () => runAIAssistant("summarize"));
aiPlanBtn.addEventListener("click",        () => runAIAssistant("study_plan"));
aiSubjectPlanBtn.addEventListener("click", () => runAIAssistant("subject_plan"));
aiExamPlanBtn.addEventListener("click",    () => runAIAssistant("exam_plan"));
aiSuggestBtn.addEventListener("click",     () => runAIAssistant("suggestions"));

function refreshPdfStatus() {
  if (!activeUser) return;
  const txt = (activeUser.data.ai?.pdfNotesText || "").trim();
  aiPdfStatus.textContent = txt ? `PDF loaded (${txt.length} chars)` : "No PDF uploaded";
}

aiUploadPdfBtn.addEventListener("click", async () => {
  if (!activeUser) return;
  const file = aiPdfFileInput.files?.[0];
  if (!file) { aiPdfStatus.textContent = "Choose a PDF first"; return; }

  const fd = new FormData();
  fd.append("pdf", file);
  aiUploadPdfBtn.disabled = true;
  aiPdfStatus.textContent = "Uploading...";

  try {
    const res  = await fetch("/api/ai/upload-pdf", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok || !json.ok) throw new Error(json.error || "Upload failed");

    activeUser.data.ai.pdfNotesText = json.text;
    saveUserData();
    aiPdfStatus.textContent = json.trimmed
      ? `PDF loaded (${json.chars} chars, trimmed)`
      : `PDF loaded (${json.chars} chars)`;
    aiOutput.textContent      = "PDF notes uploaded. AI tools will now use these notes too.";
    aiSourceBadge.textContent = "PDF Ready";
  } catch (err) {
    aiPdfStatus.textContent = `Upload error: ${err.message}`;
  } finally {
    aiUploadPdfBtn.disabled = false;
  }
});

aiAddTasksBtn.addEventListener("click", () => {
  if (!activeUser) return;
  const raw = aiOutput.textContent || "";
  const lines = raw
    .split("\n")
    .map(l => l.replace(/^[-*]\s*/, "").trim())
    .filter(l => l.length > 0)
    .slice(0, 8);

  if (!lines.length || raw.includes("AI output will appear here")) {
    aiOutput.textContent      = "Generate a study plan/suggestions first, then use Add Plan To To-Do.";
    aiSourceBadge.textContent = "Needs output";
    return;
  }

  const existing = new Set(activeUser.data.tasks.map(t => t.title.trim().toLowerCase()));
  let added = 0;
  lines.forEach(line => {
    const title = line.slice(0, 120);
    if (!title || existing.has(title.toLowerCase())) return;
    activeUser.data.tasks.push({ id: makeId(), title, priority: "medium", completed: false });
    existing.add(title.toLowerCase());
    added++;
  });

  if (added === 0) { aiSourceBadge.textContent = "No new tasks"; return; }
  saveUserData();
  renderTasks();
  aiSourceBadge.textContent = `Added ${added}`;
});


// ---- attendance ----
function todayISO() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function selectedDate() {
  return attendanceDateInput.value || todayISO();
}

function recKey(date, lid) {
  return `${date}|${lid}`;
}

function getStatus(date, lid) {
  return activeUser?.data.attendance.records[recKey(date, lid)] || "";
}

function markAttendance(lid, status) {
  if (!activeUser) return;
  const date = selectedDate();
  activeUser.data.attendance.records[recKey(date, lid)] = status;
  saveUserData();
  renderAttendance();
}

function monthSummary() {
  if (!activeUser) return { present: 0, absent: 0, percentage: 0 };
  const d = new Date(selectedDate());
  const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const recs = activeUser.data.attendance.records;

  let present = 0, absent = 0;
  Object.entries(recs).forEach(([k, v]) => {
    if (!k.split("|")[0].startsWith(prefix)) return;
    if (v === "present") present++;
    if (v === "absent")  absent++;
  });

  const total = present + absent;
  return { present, absent, percentage: total === 0 ? 0 : Math.round((present / total) * 100) };
}

// how many consecutive present lectures to hit targetPct
function lecturesNeeded(present, absent, targetPct = 75) {
  const total = present + absent;
  if (total === 0) return 0;
  if ((present / total) * 100 >= targetPct) return 0;
  const t = targetPct / 100;
  return Math.max(0, Math.ceil((t * total - present) / (1 - t)));
}

function renderAttendance() {
  if (!activeUser) return;
  if (!attendanceDateInput.value) attendanceDateInput.value = todayISO();

  const date = selectedDate();
  attendanceMonthLabel.textContent = new Date(date).toLocaleString(undefined, {
    month: "long", year: "numeric"
  });

  const s = monthSummary();
  attendancePresentCount.textContent  = `${s.present}`;
  attendanceAbsentCount.textContent   = `${s.absent}`;
  attendancePercentage.textContent    = `${s.percentage}%`;

  const needed = lecturesNeeded(s.present, s.absent, 75);
  if (s.present + s.absent === 0) {
    attendanceTargetMessage.textContent = "No lectures marked for this month yet.";
  } else if (needed === 0) {
    attendanceTargetMessage.textContent = "Great! You are at or above the 75% attendance criteria.";
  } else {
    attendanceTargetMessage.textContent =
      `You need to attend ${needed} more lecture${needed > 1 ? "s" : ""} in a row to reach 75%.`;
  }

  attendanceTableBody.innerHTML = "";
  TIMETABLE.forEach(({ day, slots }) => {
    slots.forEach(slot => {
      const status = getStatus(date, slot.id);
      const label  = status ? status[0].toUpperCase() + status.slice(1) : "Not marked";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${day}</td>
        <td>${slot.time}</td>
        <td>${slot.subject}</td>
        <td><span class="attendance-status ${status || "unmarked"}">${label}</span></td>
        <td class="attendance-actions-cell">
          <button class="secondary-btn attendance-mark-btn ${status === "present" ? "active" : ""}"
            data-lecture-id="${slot.id}" data-status="present">Present</button>
          <button class="ghost-btn attendance-mark-btn ${status === "absent" ? "active" : ""}"
            data-lecture-id="${slot.id}" data-status="absent">Absent</button>
        </td>
      `;
      attendanceTableBody.appendChild(tr);
    });
  });
}

attendanceDateInput.addEventListener("change", renderAttendance);
attendanceTableBody.addEventListener("click", e => {
  const btn = e.target.closest(".attendance-mark-btn");
  if (!btn) return;
  markAttendance(btn.dataset.lectureId, btn.dataset.status);
});


// ---- misc ----
function updateTodayLabel() {
  todayLabel.textContent = new Date().toLocaleString(undefined, {
    weekday: "long", month: "short", day: "numeric"
  });
}


// ---- boot ----
(function init() {
  applyTheme(getTheme());
  attendanceDateInput.value = todayISO();

  const uid   = getCurrentUserId();
  const users = getUsers();
  if (uid && users[uid]) {
    loadUser(uid);
    refreshPdfStatus();
  } else {
    authScreen.classList.remove("hidden");
  }
})();