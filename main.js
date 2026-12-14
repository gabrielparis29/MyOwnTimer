// Requires shared.js (ACTIVITIES, STATE_KEY, PENDING_KEY, formatTime,
// formatGoal, safeGet/Set/Remove, freshState, loadState, liveDurationOf) and
// sync.js (initSync, syncPush) to be loaded first.

let state = loadState();

function saveState() {
    safeSet(STATE_KEY, JSON.stringify(state));
}

// Use after a LOCAL change (saves here and pushes to the other device).
// applyRemoteState() below calls saveState() directly instead, so receiving
// an update never re-broadcasts it.
function persist() {
    saveState();
    syncPush(state);
}

function applyRemoteState(remote) {
    if (!remote || !remote.date) return;
    state = remote;
    saveState();
    render();
    postStateToMini();
}

function commitActive() {
    if (state.activeKey && state.activeStart) {
        const elapsed = Math.floor((Date.now() - state.activeStart) / 1000);
        state.durations[state.activeKey] = (state.durations[state.activeKey] || 0) + elapsed;
        state.activeStart = Date.now();
    }
}

function liveDuration(key) {
    return liveDurationOf(state, key);
}

function totalTodaySeconds() {
    return ACTIVITIES.reduce((sum, a) => sum + liveDuration(a.key), 0);
}

// shortcut: only the most recent unflushed day is kept for recovery; if the
// app stays closed across two midnights, the older of the two is lost.
function checkDayRollover() {
    const today = todayStr();
    if (state.date === today) return;

    commitActive();
    const hadTime = ACTIVITIES.some(a => (state.durations[a.key] || 0) > 0);
    if (!state.downloaded && hadTime) {
        safeSet(PENDING_KEY, JSON.stringify({ date: state.date, durations: state.durations }));
    }
    state = freshState();
    persist();
    showPendingBannerIfAny();
    postStateToMini();
}

function buildFrontmatter(durations) {
    let out = "---\ntype: csa\n";
    ACTIVITIES.forEach(a => {
        const minutes = Math.round((durations[a.key] || 0) / 60);
        if (minutes > 0) out += `${a.key}: ${minutes}\n`;
    });
    out += "---\n";
    return out;
}

function downloadMd(filenameDate, durations) {
    const content = buildFrontmatter(durations);
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filenameDate}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

(function selfCheck() {
    console.assert(formatTime(65) === "1:05", "formatTime minute/second failed");
    console.assert(formatTime(3661) === "1:01:01", "formatTime hour failed");
    console.assert(formatGoal(420) === "7:00", "formatGoal failed");
    const fm = buildFrontmatter({ extras: 0, proempresas: 5400, lectura: 90 });
    console.assert(fm.includes("proempresas: 90"), "buildFrontmatter minutes failed");
    console.assert(fm.includes("lectura: 2"), "buildFrontmatter rounding failed");
    console.assert(!fm.includes("extras:"), "buildFrontmatter should omit zero entries");
})();

const backgroundEl = document.querySelector(".background");
const grid = document.getElementById("activityGrid");
const totalTimeEl = document.getElementById("total-time");
const todaysDateEl = document.getElementById("todaysDate");
const downloadBtn = document.getElementById("downloadBtn");
const miniButton = document.getElementById("miniButton");
const pendingBanner = document.getElementById("pendingBanner");
const pendingDateEl = document.getElementById("pendingDate");
const pendingTotalEl = document.getElementById("pendingTotal");
const pendingDownloadBtn = document.getElementById("pendingDownloadBtn");
const pendingDismissBtn = document.getElementById("pendingDismissBtn");

function buildCards() {
    grid.innerHTML = "";
    ACTIVITIES.forEach(a => {
        const card = document.createElement("div");
        card.className = "card";
        card.dataset.key = a.key;
        card.style.setProperty("--accent", a.color);

        const icon = document.createElement("div");
        icon.className = "card-icon";
        const iconEl = document.createElement("i");
        iconEl.setAttribute("data-lucide", a.icon);
        icon.appendChild(iconEl);

        const body = document.createElement("div");
        body.className = "card-body";

        const name = document.createElement("p");
        name.className = "card-name";
        name.textContent = a.name;

        const timeRow = document.createElement("div");
        timeRow.className = "card-time-row";

        const time = document.createElement("p");
        time.className = "card-time";
        time.textContent = "0:00";
        timeRow.appendChild(time);

        if (a.goalMin != null) {
            const goal = document.createElement("p");
            goal.className = "card-goal";
            goal.textContent = `/ ${formatGoal(a.goalMin)}`;
            timeRow.appendChild(goal);
        }

        body.appendChild(name);
        body.appendChild(timeRow);
        card.appendChild(icon);
        card.appendChild(body);

        card.addEventListener("click", () => onCardClick(a.key));

        grid.appendChild(card);
    });
    if (window.lucide) lucide.createIcons();
}

function onCardClick(key) {
    checkDayRollover();
    commitActive();
    state.activeKey = (state.activeKey === key) ? null : key;
    state.activeStart = state.activeKey ? Date.now() : null;
    persist();
    render();
    postStateToMini();
}

function render() {
    ACTIVITIES.forEach(a => {
        const card = grid.querySelector(`[data-key="${a.key}"]`);
        card.querySelector(".card-time").textContent = formatTime(liveDuration(a.key));
        card.classList.toggle("active", state.activeKey === a.key);
    });
    totalTimeEl.textContent = formatTime(totalTodaySeconds());
    backgroundEl.classList.toggle("resting", !state.activeKey);
}

function tick() {
    checkDayRollover();
    render();
}

downloadBtn.addEventListener("click", () => {
    commitActive();
    state.downloaded = true;
    persist();
    downloadMd(state.date, state.durations);
});

// file:// documents don't reliably share localStorage with each other, so the
// mini popup can't just read our state from storage: we push it directly via
// postMessage, both on every change and whenever the popup announces itself
// (on open, and periodically in case this page reloaded and lost the handle).
let miniWindow = null;

function postStateToMini() {
    if (!miniWindow || miniWindow.closed) return;
    const durations = {};
    if (state.activeKey) durations[state.activeKey] = state.durations[state.activeKey] || 0;
    miniWindow.postMessage({
        type: "timerUpdate",
        activeKey: state.activeKey,
        activeStart: state.activeStart,
        durations
    }, "*");
}

window.addEventListener("message", (e) => {
    if (e.data && e.data.type === "miniReady") {
        miniWindow = e.source;
        postStateToMini();
    }
});

miniButton.addEventListener("click", () => {
    miniWindow = window.open("mini.html", "timerMini", "width=380,height=150,resizable=yes");
});

function showPendingBannerIfAny() {
    const raw = safeGet(PENDING_KEY);
    if (!raw) {
        pendingBanner.classList.add("hidden");
        return;
    }
    try {
        const pending = JSON.parse(raw);
        const total = Object.values(pending.durations).reduce((s, v) => s + v, 0);
        pendingDateEl.textContent = pending.date;
        pendingTotalEl.textContent = formatTime(total);
        pendingBanner.classList.remove("hidden");
    } catch (e) {
        safeRemove(PENDING_KEY);
        pendingBanner.classList.add("hidden");
    }
}

pendingDownloadBtn.addEventListener("click", () => {
    const raw = safeGet(PENDING_KEY);
    if (!raw) return;
    const pending = JSON.parse(raw);
    downloadMd(pending.date, pending.durations);
    safeRemove(PENDING_KEY);
    pendingBanner.classList.add("hidden");
});

pendingDismissBtn.addEventListener("click", () => {
    safeRemove(PENDING_KEY);
    pendingBanner.classList.add("hidden");
});

function init() {
    checkDayRollover();
    buildCards();
    render();
    showPendingBannerIfAny();
    todaysDateEl.textContent = new Date().toLocaleDateString("es-ES", {
        weekday: "long", day: "numeric", month: "long"
    });
    setInterval(tick, 1000);
    window.addEventListener("beforeunload", () => {
        commitActive();
        persist();
    });
    initSync(applyRemoteState);
}

init();
