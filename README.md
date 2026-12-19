# Aether Health

<!-- APK_SECTION_START -->
[![Download Android APK](https://img.shields.io/badge/Download-Android%20APK-0381FE?style=for-the-badge&logo=android&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health.apk)
[![Latest Release](https://img.shields.io/badge/GitHub-Releases-17171A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest)
[![Build APK](https://img.shields.io/badge/GitHub-Actions-25C77A?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/oceanrover/Health-trackx/actions)

## Download Android APK

- **Direct APK Download:** [Aether-Health.apk](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health.apk)
- **All Releases:** [GitHub Releases](https://github.com/oceanrover/Health-trackx/releases)
- **Workflow Artifacts:** [GitHub Actions](https://github.com/oceanrover/Health-trackx/actions)
- **Compatibility:** Android 6.0+ (API 23 – Target API 35; Google Health Connect on Android 14+ / API 34+)

> **How to install:** Tap **Aether-Health.apk** above on your Android phone, open the downloaded APK, and allow **Install unknown apps** when prompted. Subsequent releases update seamlessly right inside the app!
<!-- APK_SECTION_END -->

---

**Aether Health** is a privacy-first, One UI–styled wellness and fitness companion for Android built with React, TypeScript, Vite, Tailwind CSS, Capacitor, and optional Firebase Cloud Sync. Inspired by Samsung Health, Mi Fitness, and Huawei Health, it uses real hardware sensors, GPS, and Google Health Connect—zero fabricated numbers.

---

## Features

- **Real Hardware Step Counting:** Uses Android `TYPE_STEP_COUNTER` (with `TYPE_ACCELEROMETER` / Web `DeviceMotionEvent` fallback) and a background foreground service so steps keep counting even when the app is closed.
- **Physics-Based Distance & Calories:** Automatically computes step distance and calories burned from real step counts calibrated to your profile height, weight, age, and gender.
- **Live GPS & Indoor Workouts:** Start, pause, resume, and stop **Walk**, **Run**, and **Cycle** sessions via `@capacitor/geolocation` with live distance, average pace, and elapsed timer, plus **Gym** and **Yoga** logging and saved history.
- **Expanded Google Health Connect Support (Android 14+):** Reads **Steps**, **Distance**, **Active Calories**, **Resting Heart Rate**, **Heart Rate**, **HRV (RMSSD)**, **SpO2**, **Sleep Sessions**, and **Weight**; writes **Hydration** (`HydrationRecord`) and **Body Weight** (`WeightRecord`) back to Health Connect. Displays *"No device connected"* cleanly when no wearable is paired.
- **Intersection in UI & Cross-Metric Matrix:** Uses native `IntersectionObserver` scroll-reveal card entrances, a scroll-reactive elevated header, and a real-data **Health Intersection Matrix** comparing **Sleep × Next-Day Steps**, **Steps ∩ Water ∩ Sleep**, and **Hydration ∩ Activity** across logged days.
- **In-App Updates:** Automatically checks GitHub Releases every 6 hours (plus manual **Settings > About > Check for updates**), compares semantic versions, downloads the signed `.apk` with live progress, and launches the Android installer safely via `FileProvider`.
- **Deep UI Customization:** AMOLED Black, Dark, and Light themes; **6 accent palettes** (Blue, Green, Purple, Coral, Teal, Amber); **Card Corner Styles** (Pillowy, Balanced, Compact); **Font Scaling** (Compact, Standard, Large); Ambient Glow toggle; custom Quick Water amount (`150/250/330/500 ml`); Week Start (`Mon/Sun`); and Home screen card reordering/hiding.
- **Optional Google Sign-In & Cloud Sync:** Verified Google Sign-In via Firebase Authentication with owner-isolated Cloud Firestore sync across devices, automatic offline-first fallback, and JSON/CSV export.
- **Sleep, Body, Hydration & Nutrition:** Overnight screen-off sleep estimate, BMI calculator, weight chart, custom hydration & macro tracking, and celebratory confetti when goals unlock.
- **Spring Bouncy Dock & Startup Splash:** Glowing ring launch animation, 3-step onboarding with permission prompts, and spring-animated bottom navigation with light `@capacitor/haptics` feedback.

---

## Permissions Table

| Android Permission | Purpose |
| :--- | :--- |
| `ACTIVITY_RECOGNITION` | Required at runtime (Android 10+) to read `TYPE_STEP_COUNTER` hardware step data. |
| `ACCESS_FINE_LOCATION` / `ACCESS_COARSE_LOCATION` | Measures live GPS distance and pace during outdoor Walk, Run, and Cycle workouts. |
| `FOREGROUND_SERVICE` / `FOREGROUND_SERVICE_HEALTH` | Runs `StepCounterService` reliably in the background so steps keep counting when the app is closed. |
| `POST_NOTIFICATIONS` | Displays the persistent background step counter notification plus local water, bedtime, and inactivity reminders. |
| `RECEIVE_BOOT_COMPLETED` | Automatically restarts `StepCounterService` after device reboot if background step tracking is enabled. |
| `WAKE_LOCK` | Ensures accurate step batching and night screen-off sleep timestamp capture. |
| `REQUEST_INSTALL_PACKAGES` | Allows the in-app updater to open Android's system package installer for downloaded APK releases. |
| `INTERNET` | Checks GitHub Releases for app updates and supports optional Firebase Google Sign-In / Cloud Firestore sync. |
| `android.permission.health.READ_STEPS` | Reads step records synced into Google Health Connect. |
| `android.permission.health.READ_DISTANCE` | Reads distance records from Google Health Connect. |
| `android.permission.health.READ_ACTIVE_CALORIES_BURNED` | Reads active energy expenditure from Google Health Connect. |
| `android.permission.health.READ_EXERCISE` | Reads workout exercise sessions in Google Health Connect. |
| `android.permission.health.READ_SLEEP` | Reads sleep sessions synced by a wearable via Health Connect. |
| `android.permission.health.READ_HEART_RATE` | Reads real heart rate samples from a Health Connect wearable. |
| `android.permission.health.READ_RESTING_HEART_RATE` | Reads resting heart rate samples from a wearable via Health Connect. |
| `android.permission.health.READ_HEART_RATE_VARIABILITY` | Reads RMSSD heart rate variability samples from Health Connect. |
| `android.permission.health.READ_OXYGEN_SATURATION` | Reads blood oxygen saturation (SpO2) samples from Health Connect. |
| `android.permission.health.READ_WEIGHT` / `WRITE_WEIGHT` | Syncs body weight measurements to and from Google Health Connect. |
| `android.permission.health.WRITE_HYDRATION` | Writes logged water intake (`HydrationRecord`) into Google Health Connect. |

---

## How It Works

1. **Background Step Service (`StepCounterService.java`):** When enabled, Android starts a `FOREGROUND_SERVICE_HEALTH` service listening to `Sensor.TYPE_STEP_COUNTER` (cumulative steps since boot). It calculates daily deltas per local date (`yyyy-MM-dd`), populates 24-hour JSON buckets (`hourly_steps_<date>`) inside `SharedPreferences`, and listens to `ACTION_SCREEN_OFF` / `ACTION_SCREEN_ON` overnight to estimate sleep duration automatically.
2. **Native Capacitor Bridges (`HardwareSensorsPlugin.java`, `HealthConnectBridge.java`, `AppUpdaterPlugin.java`):** Exposes sensor capabilities, runtime permission requests, live sensor events, reflection-isolated Android 14+ (`API 34+`) `HealthConnectManager` reads/writes, and cached APK downloading + `FileProvider` installation to the React UI.
3. **Offline-First + Optional Cloud Sync:** Every daily log, workout session, weight entry, badge, and customization preset is saved locally on-device across `@capacitor/preferences` and IndexedDB, with optional verified Google Sign-In synchronization to Cloud Firestore.

---

## In-App Updates

Aether Health includes a built-in over-the-air APK updater powered by GitHub Releases:

1. **Automatic & Manual Version Checks:** On app launch (at most once every **6 hours**) or whenever you tap **Settings > About > Check for updates**, the app queries `https://api.github.com/repos/oceanrover/Health-trackx/releases/latest`, reads the installed version from `@capacitor/app` (`App.getInfo()`), and compares versions semantically.
2. **Animated Update Sheet & Download Progress:** When a newer release tag exists (for example `v1.0.12`), an animated One UI bottom sheet shows the new version, release notes, **Update now**, and **Later** buttons. Tapping **Update now** downloads the release `.apk` into the app's private cache (`cache/updates/`) while streaming live percentage progress.
3. **Safe System Installer via `FileProvider`:** Once downloaded, `AppUpdaterPlugin.java` checks `canRequestPackageInstalls()`. If **Install unknown apps** is not enabled yet for Aether Health, the sheet explains why and opens Android's permission screen directly; once enabled, it launches the system package installer using `FileProvider` and `ACTION_VIEW`.

### Setting Up Your Release Keystore & GitHub Secrets

Android requires every update APK to share the **exact same signing certificate** as the installed app. Follow these steps once:

1. **Generate a release keystore (run locally with Java JDK installed):**
   ```bash
   keytool -genkeypair -v -keystore aether-release.keystore -alias aether -keyalg RSA -keysize 2048 -validity 10000
   ```
   Choose a strong keystore password and key password, and keep `aether-release.keystore` backed up safely (never commit it to Git).

2. **Encode the keystore as Base64:**
   - **macOS / Linux:**
     ```bash
     base64 -i aether-release.keystore | tr -d '\n' > keystore.b64.txt
     ```
   - **Windows PowerShell:**
     ```powershell
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("aether-release.keystore")) | Set-Content keystore.b64.txt
     ```

3. **Add the Secrets on GitHub:**
   Go to your repository on GitHub → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, and add:
   - `KEYSTORE_BASE64`: Paste the entire contents of `keystore.b64.txt`
   - `KEYSTORE_PASSWORD`: The keystore password you entered in step 1
   - `KEY_ALIAS`: `aether` (or whatever alias you chose)
   - `KEY_PASSWORD`: The key password you entered in step 1
   - `VITE_GOOGLE_MAPS_API_KEY` *(for Live Walk/Run Maps in APK)*: Your Google Maps JavaScript API key (if using HTTP referrer restrictions, include `https://localhost/*` for Capacitor Android WebView)

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), `IntersectionObserver`
- **Cloud Sync (Optional):** Firebase Authentication (`GoogleAuthProvider`) & Cloud Firestore with owner-isolated security rules
- **Native Runtime & Plugins:** Capacitor v7 (`@capacitor/android`, `@capacitor/app`, `@capacitor/core`, `@capacitor/geolocation`, `@capacitor/device`, `@capacitor/haptics`, `@capacitor/local-notifications`, `@capacitor/preferences`)
- **Android Native Layer:** Java 21, Gradle, Android SDK 35 (`HardwareSensorsPlugin`, `HealthConnectBridge`, `AppUpdaterPlugin`, `StepCounterService`, `BootReceiver`, platform `HealthConnectManager`)

---

## Automated APK Builds

This repository uses **GitHub Actions** (`.github/workflows/android-apk.yml`) to build `Aether-Health.apk` automatically on every push to `main`/`master` (or version tag `v*`):

1. Sets `versionCode` from `github.run_number` and `versionName` from the release tag (`v1.0.<run_number>`).
2. Installs Android SDK 35 (`platforms;android-35`, `build-tools;35.0.0`), Temurin JDK 21, and Node.js 22.
3. Runs `npm ci --legacy-peer-deps`, `npm run build`, and `npx cap sync android`.
4. Decodes `KEYSTORE_BASE64` and builds `./gradlew assembleRelease` inside `android/` signed with your fixed release keystore.
5. Uploads `Aether-Health.apk` as a workflow artifact and publishes a **GitHub Release** tagged `v1.0.<run_number>`.

### Build Locally

```bash
npm install --legacy-peer-deps
npm run build:android
cd android && ./gradlew assembleDebug
```

The debug APK outputs to `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Known Limitations

- **Wearable Required for Heart Rate, Resting HR, HRV & SpO2:** Smartphones cannot passively measure clinical SpO2 or continuous HR/HRV without an external wearable. Aether Health reads these strictly from **Google Health Connect** and never invents fallback values.
- **Health Connect API Level:** Platform `android.health.connect.HealthConnectManager` queries require **Android 14 (API 34) or higher**. Older Android versions still support steps, GPS workouts, hydration, nutrition, weight logs, and screen-usage sleep tracking cleanly without crashing.
- **Google Sign-In inside Embedded WebViews:** Google Sign-In popup authentication works seamlessly in web/Chrome browsers; some strict Android WebViews restrict OAuth popups, in which case local offline tracking remains 100% functional and displays an informative notice.
- **Screen-Usage Sleep Estimate:** Overnight phone screen-off detection provides a practical approximation when you set your phone down to sleep; for sleep stages or high precision, pair a smartwatch via Health Connect or adjust manually in the Sleep sheet.
