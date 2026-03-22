# Deploy Guide — Our Calendar with Live Sync + Live Events

---

## Part 1: Firebase Setup (5 min, free)

1. Go to **console.firebase.google.com** → sign in with Google
2. Click **Create a project** → name it `our-calendar` → turn off Analytics → Create
3. Left sidebar: **Build → Realtime Database → Create Database**
4. Location: **europe-west1** → **Start in test mode** → Enable
5. Click **gear icon** → **Project settings** → scroll to **Your apps** → click **web icon** `</>`
6. Nickname: `our-calendar` → Register app
7. Copy the `firebaseConfig` values → paste them into `src/firebase.js`

After 30 days, update database rules to: `{ "rules": { ".read": true, ".write": true } }`

---

## Part 2: Upload to GitHub

1. Create new repo on github.com called `our-calendar`
2. Click **uploading an existing file**
3. Drag ALL files and folders from the unzipped folder
4. Commit message: `v3 — live sync + live events`

---

## Part 3: Deploy on Vercel

1. Go to **vercel.com** → sign in with GitHub
2. **Add New → Project** → import `our-calendar`
3. Framework: Vite → Deploy

---

## Part 4: Add Environment Variables (for live events)

1. Vercel → your project → **Settings → Environment Variables**
2. Add these two:
   - `ANTHROPIC_API_KEY` → get from console.anthropic.com → API Keys
   - `FIREBASE_DATABASE_URL` → same databaseURL from firebase.js (starts with https://)
3. Go to **Deployments** → click `...` on latest → **Redeploy**

---

## Part 5: Test Live Events

1. Open your app → go to **Discover** tab
2. Tap the **Refresh** button
3. Wait 10-15 seconds — Claude searches the web for current London events
4. Events appear with a green **LIVE** badge
5. Auto-refreshes every Monday at 8am

---

## Part 6: Add to Both iPhones

1. Open Vercel URL in Safari
2. Share → Add to Home Screen → name it "Our Calendar"
3. Send the URL to your girlfriend — she does the same
4. Events sync in real time between both phones
