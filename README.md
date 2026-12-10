# Aether Health

<!-- APK_SECTION_START -->
[![Download Android APK](https://img.shields.io/badge/Download-Android%20APK%20v1.1.0-0381FE?style=for-the-badge&logo=android&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health-debug.apk)
[![Latest Release](https://img.shields.io/badge/GitHub-Releases-17171A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest)
[![Build APK](https://img.shields.io/badge/GitHub-Actions-25C77A?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/oceanrover/Health-trackx/actions)

## Download Android APK

- **Direct APK Download (`v1.1.0`):** [Aether-Health-debug.apk](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health-debug.apk)
- **All Releases:** [GitHub Releases](https://github.com/oceanrover/Health-trackx/releases)
- **Workflow Artifacts:** [GitHub Actions](https://github.com/oceanrover/Health-trackx/actions)
- **Compatibility:** Android 6.0+ (API 23 – Target API 35)

> **How to install:** Tap **Aether-Health-debug.apk** above on your Android phone, open the downloaded file, and allow **Install unknown apps** if prompted.
<!-- APK_SECTION_END -->

---

One UI Dark wellness tracker built with real device hardware sensors, animated startup splash, liquid-swipe bottom navigation, date-keyed persistent history, and Undo support.

### What's Inside (`v1.1.0`)

- **Real Hardware Sensors Only (No Fake Data):** Starts cleanly at `0` / `--` on real local calendar dates. Steps, active distance, and pulse/HRV cannot be manually inflated.
- **Native Android Step Counter & Accelerometer:** Built-in Capacitor plugin (`HardwareSensorsPlugin`) using `Sensor.TYPE_STEP_COUNTER` and `Sensor.TYPE_ACCELEROMETER` (with Web `DeviceMotionEvent` support).
- **Optical Camera PPG Heart Rate & HRV:** Measures real fingertip blood-volume pulse via your rear camera (`Measure HR`).
- **Live GPS & Motion Session Tracker:** Measures real walking, running, and cycling duration and Haversine distance.
- **Starting Animation:** One UI Dark launch splash animation (`StartupSplash`) into personalized setup or dashboard.

## Automated Android APK Builds

This repository uses **Capacitor** (`capacitor.config.json`) and **GitHub Actions** (`.github/workflows/android-apk.yml`) to build `Aether-Health-debug.apk`, upload it as a workflow artifact, publish it to **GitHub Releases**, and update the download links at the top of `README.md` automatically on every push to `main`/`master`.

### Push Updates to GitHub

```bash
git add .
git commit -m "Update Aether Health v1.1.0 APK with hardware sensors"
git push origin main
```

### Build Locally (with Android Studio & JDK 21)

```bash
npm install --legacy-peer-deps
npm run build:android
cd android && ./gradlew assembleDebug
```

The compiled APK will be output to `android/app/build/outputs/apk/debug/app-debug.apk`.
