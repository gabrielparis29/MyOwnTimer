// Shared between index.html (main.js) and mini.html (mini.js): activity
// definitions and the small bits of state logic both pages need to read.
// Order here is also the key order written to the exported .md frontmatter,
// matching the existing Registros files.
const ACTIVITIES = [
    { key: "extras", name: "Extras & Pendientes", icon: "list-todo", color: "#9ca3af", goalMin: 30 },
    { key: "proempresas", name: "ProEmpresas (PA2)", icon: "briefcase", color: "#3b82f6", goalMin: 180 },
    { key: "adermio", name: "aDermio (PA1)", icon: "stethoscope", color: "#f97316", goalMin: 150 },
    { key: "estudios", name: "Estudios técnicos (PA6)", icon: "wrench", color: "#2dd4bf", goalMin: 60 },
    { key: "matematicas", name: "Matemáticas (PA6)", icon: "calculator", color: "#eab308", goalMin: 90 },
    { key: "idiomas", name: "Idiomas (PA11)", icon: "languages", color: "#ec4899", goalMin: 60 },
    { key: "escritura", name: "Escritura (PA6, 8 y 11)", icon: "pen-line", color: "#22c55e", goalMin: 60 },
    { key: "lectura", name: "Lectura", icon: "book-open", color: "#8b5cf6", goalMin: 80 },
    { key: "act_rd", name: "ACT RD (PA4)", icon: "activity", color: "#ef4444", goalMin: 15 },
];

const STATE_KEY = "timerState";
const PENDING_KEY = "timerPendingExport";

// shortcut: storage access is wrapped because some contexts (sandboxed
// previews, private browsing) throw on any localStorage call; the app still
// works, it just won't persist across reloads there.
function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
}
function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* no persistence available */ }
}
function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (e) { /* no persistence available */ }
}

function todayStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function formatTime(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
    return `${m}:${String(sec).padStart(2, "0")}`;
}

function formatGoal(totalMinutes) {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}:${String(m).padStart(2, "0")}`;
}

function freshState() {
    const durations = {};
    ACTIVITIES.forEach(a => durations[a.key] = 0);
    return { date: todayStr(), durations, activeKey: null, activeStart: null, downloaded: false };
}

function loadState() {
    const raw = safeGet(STATE_KEY);
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.date && parsed.durations) {
                ACTIVITIES.forEach(a => { if (!(a.key in parsed.durations)) parsed.durations[a.key] = 0; });
                return parsed;
            }
        } catch (e) { /* fall through to fresh state */ }
    }
    return freshState();
}

function liveDurationOf(state, key) {
    let d = state.durations[key] || 0;
    if (state.activeKey === key && state.activeStart) {
        d += Math.floor((Date.now() - state.activeStart) / 1000);
    }
    return d;
}
