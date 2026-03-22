// ╔══════════════════════════════════════════════════════╗
// ║  FIREBASE CONFIG — paste your values below          ║
// ║  See DEPLOY_GUIDE.md for how to get these           ║
// ╚══════════════════════════════════════════════════════╝

import { initializeApp } from "firebase/app";
import { getDatabase, ref, onValue, set } from "firebase/database";

const firebaseConfig = {
  apiKey:            "PASTE_YOUR_API_KEY_HERE",
  authDomain:        "PASTE_YOUR_AUTH_DOMAIN_HERE",
  databaseURL:       "PASTE_YOUR_DATABASE_URL_HERE",
  projectId:         "PASTE_YOUR_PROJECT_ID_HERE",
  storageBucket:     "PASTE_YOUR_STORAGE_BUCKET_HERE",
  messagingSenderId: "PASTE_YOUR_SENDER_ID_HERE",
  appId:             "PASTE_YOUR_APP_ID_HERE",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export const eventsRef   = ref(db, "calendar/events");
export const savedRef    = ref(db, "calendar/saved");
export const discoverRef = ref(db, "calendar/discover");
export { onValue, set, db };
