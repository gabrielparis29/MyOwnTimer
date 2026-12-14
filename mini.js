// Read-only companion view: shows only the currently active activity, its
// elapsed time and its goal. file:// documents don't reliably share
// localStorage with each other, so this gets its data pushed from the
// opener page via postMessage instead of reading storage directly, and ticks
// its own display locally (from the received activeStart timestamp) so it
// stays accurate even if the opener tab is throttled in the background.

let liveState = { activeKey: null, activeStart: null, durations: {} };

const miniPageEl = document.querySelector(".mini-page");
const miniIconEl = document.getElementById("miniIcon");
const miniNameEl = document.getElementById("miniName");
const miniTimeEl = document.getElementById("miniTime");
const miniGoalEl = document.getElementById("miniGoal");

function render() {
    const activity = ACTIVITIES.find(a => a.key === liveState.activeKey);
    miniPageEl.classList.toggle("resting", !activity);

    if (!activity) {
        miniNameEl.textContent = "Sin actividad activa";
        miniTimeEl.textContent = "0:00";
        miniGoalEl.textContent = "";
        miniIconEl.innerHTML = "";
        miniIconEl.style.removeProperty("--accent");
        miniIconEl.dataset.renderedFor = "";
        return;
    }

    miniNameEl.textContent = activity.name;
    miniTimeEl.textContent = formatTime(liveDurationOf(liveState, activity.key));
    miniGoalEl.textContent = activity.goalMin != null ? `/ ${formatGoal(activity.goalMin)}` : "";
    miniIconEl.style.setProperty("--accent", activity.color);

    if (miniIconEl.dataset.renderedFor !== activity.key) {
        miniIconEl.innerHTML = `<i data-lucide="${activity.icon}"></i>`;
        miniIconEl.dataset.renderedFor = activity.key;
        if (window.lucide) lucide.createIcons();
    }
}

window.addEventListener("message", (e) => {
    if (e.data && e.data.type === "timerUpdate") {
        liveState = e.data;
        render();
    }
});

function announce() {
    if (window.opener) window.opener.postMessage({ type: "miniReady" }, "*");
}

announce();
setInterval(announce, 5000);
setInterval(render, 1000);
render();
