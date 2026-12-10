# Aether Health

<!-- APK_SECTION_START -->
[![Download Android APK](https://img.shields.io/badge/Download-Android%20APK%20v2.1.0-0381FE?style=for-the-badge&logo=android&logoColor=white)](https://github.com/YOUR_USERNAME/YOUR_REPO/releases/latest/download/Aether-Health-debug.apk)
[![Latest Release](https://img.shields.io/badge/GitHub-Releases-17171A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/YOUR_USERNAME/YOUR_REPO/releases/latest)
[![Build APK](https://img.shields.io/badge/GitHub-Actions-25C77A?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/YOUR_USERNAME/YOUR_REPO/actions)

## Download Android APK

- **Direct APK Download (`v2.1.0`):** [Aether-Health-debug.apk](https://github.com/YOUR_USERNAME/YOUR_REPO/releases/latest/download/Aether-Health-debug.apk)
- **All Releases:** [GitHub Releases](https://github.com/YOUR_USERNAME/YOUR_REPO/releases)
- **Workflow Artifacts:** [GitHub Actions](https://github.com/YOUR_USERNAME/YOUR_REPO/actions)
- **Compatibility:** Android 6.0+ (API 23 – Target API 35; Google Health Connect on Android 14+ / API 34+)

> **How to install:** Tap **Aether-Health-debug.apk** above on your Android phone, open the downloaded APK, and allow **Install unknown apps** when prompted.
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
| `INTERNET` | Loads typography resources and optional Firebase Google Sign-In / Cloud Firestore sync. |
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
2. **Native Capacitor Bridge (`HardwareSensorsPlugin.java` + `HealthConnectBridge.java`):** Exposes sensor capabilities, runtime permission requests, live sensor events (`stepUpdate`, `motionUpdate`), background service controls, Android App Settings deep-linking, and reflection-isolated Android 14+ (`API 34+`) `HealthConnectManager` reads/writes to the React UI.
3. **Offline-First + Optional Cloud Sync:** Every daily log, workout session, weight entry, badge, and customization preset is saved locally on-device across `@capacitor/preferences` and IndexedDB, with optional verified Google Sign-In synchronization to Cloud Firestore.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), `IntersectionObserver`
- **Cloud Sync (Optional):** Firebase Authentication (`GoogleAuthProvider`) & Cloud Firestore with owner-isolated security rules
- **Native Runtime & Plugins:** Capacitor v7 (`@capacitor/android`, `@capacitor/core`, `@capacitor/geolocation`, `@capacitor/device`, `@capacitor/haptics`, `@capacitor/local-notifications`, `@capacitor/preferences`)
- **Android Native Layer:** Java 21, Gradle, Android SDK 35 (`HardwareSensorsPlugin`, `HealthConnectBridge`, `StepCounterService`, `BootReceiver`, platform `HealthConnectManager`)

---

## Automated APK Builds

This repository uses **GitHub Actions** (`.github/workflows/android-apk.yml`) to build `Aether-Health-debug.apk` automatically on every push to `main`/`master` (or version tag `v*`):

1. Installs Android SDK 35 (`platforms;android-35`, `build-tools;35.0.0`), Temurin JDK 21, and Node.js 22.
2. Runs `npm ci --legacy-peer-deps`, `npm run build`, and `npx cap sync android`.
3. Builds `./gradlew assembleDebug` inside `android/`.
4. Uploads `Aether-Health-debug.apk` as a workflow artifact and publishes it to the latest **GitHub Release**, updating the download links in `README.md`.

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
