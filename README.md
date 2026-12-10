# Aether Health

[![Download Android APK](https://img.shields.io/badge/Download-Android%20APK-0381FE?style=for-the-badge&logo=android&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health-debug.apk)
[![Latest Release](https://img.shields.io/badge/GitHub-Releases-17171A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/oceanrover/Health-trackx/releases/latest)
[![Build APK](https://img.shields.io/badge/GitHub-Actions-25C77A?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/oceanrover/Health-trackx/actions)

## Download Android APK

- **Direct Download:** [Aether-Health-debug.apk](https://github.com/oceanrover/Health-trackx/releases/latest/download/Aether-Health-debug.apk)
- **All Releases:** [GitHub Releases](https://github.com/oceanrover/Health-trackx/releases)
- **Build Artifacts:** [GitHub Actions](https://github.com/oceanrover/Health-trackx/actions)

> **How to install:** Tap **Aether-Health-debug.apk** above on your Android phone, open the downloaded file, and allow **Install unknown apps** if prompted.  
> *(Once the first GitHub Actions build finishes on `main`, the download links above automatically point to your repository's latest release APK.)*

---

One UI Dark wellness tracker with animated first-time setup, liquid-swipe bottom navigation, 1-tap quick logging, date-keyed persistent history, and Undo support.

## Automated Android APK Builds

This repository is preconfigured with **Capacitor** (`capacitor.config.json`) and a **GitHub Actions** workflow (`.github/workflows/android-apk.yml`) that automatically builds `Aether-Health-debug.apk`, uploads it as a workflow artifact, and publishes it to **GitHub Releases** on every push to `main`/`master`, tag push (`v*`), or manual workflow run.

### Push to GitHub

```bash
git init
git add .
git commit -m "Initial Aether Health Android-ready build"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### Build Locally (with Android Studio & JDK 21)

```bash
npm install --legacy-peer-deps
npm run build:android
cd android && ./gradlew assembleDebug
```

The compiled APK will be output to `android/app/build/outputs/apk/debug/app-debug.apk`.
