# Aether Health

<!-- APK_SECTION_START -->
[![Download Android APK](https://img.shields.io/badge/Download-Android%20APK%20v2.0.1-0381FE?style=for-the-badge&logo=android&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health-debug.apk)
[![Latest Release](https://img.shields.io/badge/GitHub-Releases-17171A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest)
[![Build APK](https://img.shields.io/badge/GitHub-Actions-25C77A?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/oceanrover/Health-trackx/actions)

## Download Android APK

- **Direct APK Download (`v2.0.1`):** [Aether-Health-debug.apk](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health-debug.apk)
- **All Releases:** [GitHub Releases](https://github.com/oceanrover/Health-trackx/releases)
- **Workflow Artifacts:** [GitHub Actions](https://github.com/oceanrover/Health-trackx/actions)
- **Compatibility:** Android 6.0+ (API 23 – Target API 35; Health Connect integration on Android 14+ / API 34+)

> **How to install:** Tap **Aether-Health-debug.apk** above on your Android phone, open the downloaded APK, and allow **Install unknown apps** when prompted.
<!-- APK_SECTION_END -->

---

**Aether Health** is a privacy-first, One UI–styled wellness and fitness companion for Android built with React, TypeScript, Vite, and Capacitor. Inspired by Samsung Health, Mi Fitness, and Huawei Health, it relies exclusively on real hardware sensors, GPS, and Android Health Connect—zero fabricated numbers, zero cloud tracking.

---

## Features

- **Real Hardware Step Counting:** Uses Android `TYPE_STEP_COUNTER` (with `TYPE_ACCELEROMETER` / Web `DeviceMotionEvent` fallback) and a background foreground service so steps keep counting even when the app is closed.
- **Physics-Based Distance & Calories:** Automatically computes step distance and calories burned from real step counts calibrated to your profile height, weight, age, and gender.
- **Live GPS & Indoor Workouts:** Start, pause, resume, and stop **Walk**, **Run**, and **Cycle** sessions via `@capacitor/geolocation` with live distance, average pace, and elapsed timer, plus **Gym** and **Yoga** logging and saved history.
- **Steps Analytics:** Hourly 24-hour activity bars, 7-day weekly and 30-day monthly charts, and Best Day highlights.
- **Sleep Tracking & Bedtime Consistency:** Estimates overnight sleep from screen-off duration (`StepCounterService`), syncs Health Connect `SleepSessionRecord`, displays weekly sleep trends, and schedules smart bedtime reminders.
- **Wearable Vitals via Health Connect:** Reads real **Heart Rate**, **HRV (RMSSD)**, and **SpO2** strictly from Health Connect when a connected band or smartwatch provides them; displays *"No device connected"* with a **Connect** prompt otherwise.
- **Body & Hydration & Nutrition:** Built-in BMI calculator, weight log with SVG trend chart, custom water amount logger (`ml` / `oz`), calorie & protein logging, and celebratory confetti when goals or badges unlock.
- **Weekly & Monthly Reports + CSV Export:** Inspect 7-day vs 30-day summaries and export a full 30-day health log as `.csv`.
- **Full One UI Settings:** AMOLED Black, Dark, and Light themes; 4 accent colors; profile photo; custom units (`km/mi`, `kg/lb`, `ml/oz`); `@capacitor/local-notifications` reminders; JSON backup export/restore; permissions status screen; and device/battery telemetry via `@capacitor/device`.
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
| `INTERNET` | Loads typography/font resources and Capacitor WebView local assets. |
| `android.permission.health.READ_STEPS` | Reads step records synced into Health Connect by a connected wearable. |
| `android.permission.health.READ_SLEEP` | Reads sleep sessions synced by a wearable via Health Connect. |
| `android.permission.health.READ_HEART_RATE` | Reads real heart rate samples from a Health Connect wearable. |
| `android.permission.health.READ_HEART_RATE_VARIABILITY` | Reads RMSSD heart rate variability samples from Health Connect. |
| `android.permission.health.READ_OXYGEN_SATURATION` | Reads blood oxygen saturation (SpO2) samples from Health Connect. |

---

## How It Works

1. **Background Step Service (`StepCounterService.java`):** When enabled, Android starts a `FOREGROUND_SERVICE_HEALTH` service listening to `Sensor.TYPE_STEP_COUNTER` (cumulative steps since boot). It calculates daily deltas per local date (`yyyy-MM-dd`), populates 24-hour JSON buckets (`hourly_steps_<date>`) inside `SharedPreferences`, and listens to `ACTION_SCREEN_OFF` / `ACTION_SCREEN_ON` overnight to estimate sleep duration automatically.
2. **Native Capacitor Bridge (`HardwareSensorsPlugin.java`):** Exposes sensor capabilities, runtime permission requests, live sensor events (`stepUpdate`, `motionUpdate`), background service controls, Android App Settings deep-linking, and Android 14+ (`API 34+`) `HealthConnectManager` queries to the React UI.
3. **Offline Date-Keyed Persistence:** Every daily log, workout session, weight entry, badge, and setting is persisted locally on-device across `@capacitor/preferences` and IndexedDB without external servers.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`)
- **Native Runtime & Plugins:** Capacitor v7 (`@capacitor/android`, `@capacitor/core`, `@capacitor/geolocation`, `@capacitor/device`, `@capacitor/haptics`, `@capacitor/local-notifications`, `@capacitor/preferences`)
- **Android Native Layer:** Java 21, Gradle, Android SDK 35 (`HardwareSensorsPlugin`, `StepCounterService`, `BootReceiver`, platform `HealthConnectManager`)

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

- **Wearable Required for Heart Rate, HRV & SpO2:** Smartphones cannot passively measure clinical SpO2 or continuous HR/HRV without an external wearable. Aether Health reads these strictly from **Health Connect** and never invents fallback values.
- **Health Connect API Level:** Platform `android.health.connect.HealthConnectManager` queries require **Android 14 (API 34) or higher**. Older Android versions still support steps, GPS workouts, hydration, nutrition, weight logs, and screen-usage sleep tracking.
- **Screen-Usage Sleep Estimate:** Overnight phone screen-off detection provides a practical approximation when you set your phone down to sleep; for sleep stages or high precision, pair a smartwatch via Health Connect or adjust manually in the Sleep sheet.
- **Browser Preview Environment:** Running in a desktop web browser lacks Android's foreground step counter service, native local notifications, and Health Connect.
