# Orba — Run the app on your phone

Use this guide when you come back to test the mobile app on a physical device.

**Last updated:** May 2026 · **Project SDK:** Expo SDK 56 (`expo ~56.0.8`)

---

## The problem you hit

Scanning the QR code with **Expo Go from the Play Store / App Store** shows:

```text
Uncaught Error: java.lang.Exception: Incompatible SDK version
```

**Why:** Orba uses **Expo SDK 56**. The public app-store version of Expo Go is still on an **older SDK** (54/55). They must match.

**Fix:** Do **not** expect store Expo Go to work. Use one of the options below.

---

## Before you start (every time)

### 1. Start the backend

```powershell
cd backend
cp .env.example .env   # first time only — fill in Supabase + DB values
python -m venv .venv     # first time only
.\.venv\Scripts\pip install -r requirements.txt   # first time only
.\.venv\Scripts\uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Confirm: open `http://localhost:8000/health` → `{"status":"ok","app":"Orba"}`

### 2. Point mobile at your PC’s IP (physical phone only)

On a real phone, `localhost` is the phone — not your computer.

1. Find your PC’s Wi‑Fi IPv4:

   ```powershell
   ipconfig
   ```

   Example: `192.168.1.42`

2. Create or edit `mobile/.env`:

   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.42:8000
   ```

3. Phone and PC must be on the **same Wi‑Fi**.

4. Test from the phone browser: `http://192.168.1.42:8000/health`

   If this fails → Windows Firewall may be blocking port 8000. Allow Python/uvicorn on private networks.

### 3. Start Metro

```powershell
cd mobile
npm install              # first time only
npx expo start
```

Restart Expo after changing `mobile/.env`.

---

## Option A — SDK 56 Expo Go (Android, quickest)

Install the **correct** Expo Go — not the Play Store version.

1. On your PC, open:  
   **https://expo.dev/go?sdkVersion=56&platform=android&device=true**

2. On your **Android phone**, scan the QR on **that page** (installs SDK 56 Expo Go APK).

3. Allow install from browser if prompted.

4. Open **that** Expo Go app (you may have two Expo Go icons).

5. Scan the QR from your `npx expo start` terminal.

**iPhone:** Store Expo Go won’t work for SDK 56. Use Option B or Expo’s TestFlight beta for SDK 56 (see [Expo changelog](https://expo.dev/changelog/expo-go-and-app-store-may-2026)).

---

## Option B — Development build (recommended)

Best for Orba long term. Native modules (Skia charts, Reanimated, worklets) are fully supported. Works like Expo Go after the first install — scan QR from `expo start`.

### Android (USB)

1. Enable **Developer options** + **USB debugging** on the phone.
2. Connect phone via USB; accept debugging prompt.
3. One-time build + install:

   ```powershell
   cd mobile
   npx expo run:android
   ```

4. After install, daily dev is:

   ```powershell
   # Terminal 1 — backend (see above)
   # Terminal 2
   cd mobile
   npx expo start
   ```

   Open the **Orba dev app** on the phone (not store Expo Go) and connect to Metro.

### iOS (partner’s iPhone)

Requires a Mac + Apple Developer account for device installs:

```bash
cd mobile
npx expo run:ios
```

Or use **EAS Build** + TestFlight later for production-style distribution.

---

## Option C — Android emulator on your PC

No phone needed:

```powershell
cd mobile
npx expo start
```

Press **`a`** in the terminal (Android Studio emulator must be installed).

Emulator API URL default: `http://10.0.2.2:8000` (already the fallback in `src/api/client.ts`).

---

## If QR / network still fails

Try tunnel mode (slower, but works on restrictive Wi‑Fi):

```powershell
cd mobile
npx expo start --tunnel
```

You still need `EXPO_PUBLIC_API_URL` set to your PC’s LAN IP for **API calls** (tunnel only helps Metro, not the backend).

---

## Config fixes already applied in this repo

These were fixed so the project builds and starts cleanly:

| Fix | File / change |
|-----|----------------|
| Missing peer deps | `package.json` — `@shopify/react-native-skia`, `react-native-worklets` |
| Expo SDK patch | `expo ~56.0.8` |
| Babel + Reanimated | `babel.config.js` + `babel-preset-expo` dev dep |
| Hermes mismatch | `android/gradle.properties` → `hermesEnabled=true` (local `android/` only) |
| FAB opens add-expense modal | `DashboardScreen`, `ExpenseListScreen` → navigate to `AddExpenseModal` |
| Gesture handler entry | `index.ts` imports `react-native-gesture-handler` first |
| Backend env template | `backend/.env.example` |

Verify health after pulling changes:

```powershell
cd mobile
npx expo-doctor          # expect 21/21 passed
npx tsc --noEmit         # expect no errors
```

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Incompatible SDK version | Store Expo Go | Option A or B above |
| Login / API fails on phone | Wrong API URL | Set `EXPO_PUBLIC_API_URL` to PC IP; restart Expo |
| `/health` fails on phone browser | Firewall / different Wi‑Fi | Same network; allow port 8000 |
| Metro works, API 401 | Expected without login | Sign up / log in in the app |
| `babel-preset-expo` not found | Missing install | `npx expo install babel-preset-expo -- --save-dev` |
| Hermes error on `expo export` | Stale `android/` folder | Ensure `hermesEnabled=true` in `android/gradle.properties` or run `npx expo prebuild --clean` |
| Gradle path too long (Windows) | Deep cache paths | Build from shorter path or enable long paths; or use EAS Build in cloud |

---

## Should you downgrade the app for store Expo Go?

**Short answer: no**, unless you refuse dev builds entirely.

Downgrading SDK + replacing Skia charts is a **compatibility pass**, not required for production. Production means **hosted backend + EAS/dev builds**, not store Expo Go.

See “Production checklist” below when you’re ready to ship beyond personal testing.

---

## Production checklist (Module 1 — later)

Not needed for tomorrow’s phone test, but this is what “production ready” means for Orba:

- [ ] Deploy backend (HTTPS) — not `localhost`
- [ ] Production Supabase project + secrets on host (not in git)
- [ ] Lock CORS to your app origin (backend currently allows `*`)
- [ ] **EAS Build** — signed Android AAB + iOS IPA
- [ ] `EXPO_PUBLIC_API_URL` via EAS env (prod API domain)
- [ ] TestFlight (iOS) + Play internal track (Android) for you + partner
- [ ] Error states on all screens (some API failures are still silent)
- [ ] Basic monitoring (uptime + error alerts)

---

## Quick reference — tomorrow’s workflow

```powershell
# Terminal 1
cd backend
.\.venv\Scripts\uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2
cd mobile
npx expo start
# Then: open SDK 56 Expo Go (Android) OR your dev build app
```

**Check Expo Go SDK version:** Expo Go app → Settings / About.

**Check project SDK:** `mobile/package.json` → `"expo": "~56.0.8"`.

They must match.

---

## Links

- [Expo Go SDK 56 — Android install](https://expo.dev/go?sdkVersion=56&platform=android&device=true)
- [Expo Go & App Store status (May 2026)](https://expo.dev/changelog/expo-go-and-app-store-may-2026)
- [Expo SDK 56 docs](https://docs.expo.dev/versions/v56.0.0/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
