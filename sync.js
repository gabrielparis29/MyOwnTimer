// Cross-device sync via Firebase Realtime Database. Requires
// firebase-config.js (for FIREBASE_CONFIG/SYNC_ROOM_ID) and the Firebase
// compat SDK to be loaded first. Entirely optional: every function here is a
// no-op while FIREBASE_CONFIG.apiKey is empty, so the app works exactly as
// it does on a single device until it's configured.
const SYNC_PATH = `timer/${SYNC_ROOM_ID}/state`;
let syncRef = null;

function initSync(onRemoteState) {
    if (!FIREBASE_CONFIG.apiKey || typeof firebase === "undefined") return;
    try {
        firebase.initializeApp(FIREBASE_CONFIG);
        syncRef = firebase.database().ref(SYNC_PATH);
        syncRef.on("value", snap => {
            const remote = snap.val();
            if (remote) onRemoteState(remote);
        });
    } catch (e) {
        console.warn("Sync unavailable:", e);
        syncRef = null;
    }
}

function syncPush(state) {
    if (!syncRef) return;
    syncRef.set(state).catch(e => console.warn("Sync push failed:", e));
}
