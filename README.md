# Aether Health

One UI Dark wellness tracker with animated first-time setup, liquid-swipe bottom navigation, 1-tap quick logging, date-keyed persistent history, and Undo support.

## Building & Uploading the Android APK on GitHub

This repository is preconfigured with **Capacitor** (`capacitor.config.json`) and a **GitHub Actions** workflow (`.github/workflows/android-apk.yml`) that automatically builds `Aether-Health-debug.apk` and uploads it to GitHub.

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial Aether Health Android-ready build"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Download or Release the APK

- **Automatic Artifact**: Every push to `main`/`master` runs the **Build & Upload Android APK** workflow and uploads `Aether-Health-APK` under the **Actions** tab.
- **GitHub Release**: Tag a release (`git tag v1.0.0 && git push origin v1.0.0`) or click **Run workflow** under **Actions → Build & Upload Android APK** to automatically attach `Aether-Health-debug.apk` to a GitHub Release.

### Building Locally (with Android Studio / JDK 17)

```bash
npm install
npm run build:android
cd android && ./gradlew assembleDebug
```

The compiled APK will be output to `android/app/build/outputs/apk/debug/app-debug.apk`.
