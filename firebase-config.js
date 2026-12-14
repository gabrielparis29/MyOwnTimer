// Cross-device sync config. Fill in FIREBASE_CONFIG with your own Firebase
// project's values (Firebase console → Project settings → General → Your
// apps → SDK setup and configuration). Leave apiKey empty to run with no
// sync — the app then behaves exactly as it does on a single device.
//
// This file ends up public on GitHub Pages. That's normal for a Firebase
// web config (it's not a secret by itself); what actually protects your
// data is the Realtime Database security rules you set in the Firebase
// console, scoped to SYNC_ROOM_ID below. See the setup notes for the exact
// rules to paste in.
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyApLqOHC9LN1q6gRS-TIl1Ze_7cLypL6XA",
    authDomain: "mytimer-d5cc8.firebaseapp.com",
    databaseURL: "https://mytimer-d5cc8-default-rtdb.firebaseio.com",
    projectId: "mytimer-d5cc8",
};

// Random, unguessable path segment so this timer's data isn't sitting at an
// obvious location in the database. Already generated — no need to change it.
const SYNC_ROOM_ID = "450c8e4a-aff4-4e7b-b75f-fd5f661c17e7";
