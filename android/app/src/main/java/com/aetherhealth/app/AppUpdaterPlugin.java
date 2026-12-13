package com.aetherhealth.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final String GITHUB_OWNER = "oceanrover";
    private static final String GITHUB_REPO = "Health-trackx";
    private static final String USER_AGENT = "AetherHealth-Android-Updater";

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean cancelled = new AtomicBoolean(false);
    private final AtomicBoolean downloading = new AtomicBoolean(false);
    private volatile File lastDownloadedApk = null;

    private boolean hasUnknownAppInstallPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return true;
        }
        Context context = getContext();
        return context != null && context.getPackageManager().canRequestPackageInstalls();
    }

    @PluginMethod
    public void canRequestPackageInstalls(PluginCall call) {
        JSObject res = new JSObject();
        res.put("allowed", hasUnknownAppInstallPermission());
        call.resolve(res);
    }

    @PluginMethod
    public void openUnknownAppSourcesSettings(PluginCall call) {
        try {
            Context context = getContext();
            if (context == null) {
                JSObject res = new JSObject();
                res.put("opened", false);
                res.put("error", "Android context unavailable.");
                call.resolve(res);
                return;
            }
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + context.getPackageName())
                );
            } else {
                intent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("opened", false);
            res.put("error", t.getMessage() != null ? t.getMessage() : "Unable to open app install settings.");
            call.resolve(res);
        }
    }

    @PluginMethod
    public void checkLatestRelease(PluginCall call) {
        executor.execute(() -> {
            try {
                String latestUrl =
                    "https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/releases/latest";
                HttpResponse latestResp = fetchGithubJson(latestUrl);

                if (latestResp.statusCode == 200 && latestResp.body != null) {
                    JSONObject releaseJson = new JSONObject(latestResp.body);
                    JSObject res = new JSObject();
                    res.put("ok", true);
                    res.put("statusCode", 200);
                    res.put("release", JSObject.fromJSONObject(releaseJson));
                    call.resolve(res);
                    return;
                }

                if (latestResp.statusCode == 404) {
                    String listUrl =
                        "https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/releases?per_page=5";
                    HttpResponse listResp = fetchGithubJson(listUrl);
                    if (listResp.statusCode == 200 && listResp.body != null) {
                        JSONArray arr = new JSONArray(listResp.body);
                        JSONObject picked = pickBestRelease(arr);
                        if (picked != null) {
                            JSObject res = new JSObject();
                            res.put("ok", true);
                            res.put("statusCode", 200);
                            res.put("release", JSObject.fromJSONObject(picked));
                            call.resolve(res);
                            return;
                        }
                    }
                }

                JSObject res = new JSObject();
                res.put("ok", false);
                res.put("statusCode", latestResp.statusCode);
                call.resolve(res);
            } catch (Throwable t) {
                call.reject(t.getMessage() != null ? t.getMessage() : "Unable to reach GitHub.", new Exception(t));
            }
        });
    }

    private JSONObject pickBestRelease(JSONArray arr) {
        JSONObject fallback = null;
        for (int i = 0; i < arr.length(); i++) {
            JSONObject rel = arr.optJSONObject(i);
            if (rel == null || rel.optBoolean("draft", false)) continue;
            String tag = rel.optString("tag_name", "").trim();
            if (tag.isEmpty()) continue;
            if (fallback == null) {
                fallback = rel;
            }
            JSONArray assets = rel.optJSONArray("assets");
            if (assets != null) {
                for (int j = 0; j < assets.length(); j++) {
                    JSONObject asset = assets.optJSONObject(j);
                    if (asset != null) {
                        String name = asset.optString("name", "").toLowerCase(Locale.ROOT);
                        if (name.endsWith(".apk")) {
                            return rel;
                        }
                    }
                }
            }
        }
        return fallback;
    }

    private static class HttpResponse {
        final int statusCode;
        final String body;

        HttpResponse(int statusCode, String body) {
            this.statusCode = statusCode;
            this.body = body;
        }
    }

    private HttpResponse fetchGithubJson(String urlStr) throws Exception {
        HttpURLConnection conn = null;
        InputStream in = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(15000);
            conn.setUseCaches(false);
            conn.setRequestProperty("User-Agent", USER_AGENT);
            conn.setRequestProperty("Accept", "application/vnd.github+json");
            conn.connect();

            int code = conn.getResponseCode();
            if (code >= 200 && code < 300) {
                in = new BufferedInputStream(conn.getInputStream());
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                }
                return new HttpResponse(code, new String(out.toByteArray(), StandardCharsets.UTF_8));
            }
            return new HttpResponse(code, null);
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (Throwable ignored) {}
            }
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        cancelled.set(true);
        JSObject res = new JSObject();
        res.put("cancelled", true);
        call.resolve(res);
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String urlStr = call.getString("url");
        if (urlStr == null || (!urlStr.startsWith("https://") && !urlStr.startsWith("http://"))) {
            call.reject("Invalid APK download URL.");
            return;
        }

        if (!downloading.compareAndSet(false, true)) {
            call.reject("An update download is already in progress.");
            return;
        }

        String rawName = call.getString("fileName", "Aether-Health-update.apk");
        String safeName = (rawName != null ? rawName : "Aether-Health-update.apk")
            .replaceAll("[^a-zA-Z0-9._-]", "_");
        if (!safeName.toLowerCase(Locale.ROOT).endsWith(".apk")) {
            safeName = safeName + ".apk";
        }

        cancelled.set(false);
        final String finalFileName = safeName;
        final String finalUrl = urlStr;

        executor.execute(() -> {
            HttpURLConnection conn = null;
            InputStream input = null;
            FileOutputStream output = null;
            File tempFile = null;

            try {
                Context context = getContext();
                if (context == null) {
                    call.reject("Android context unavailable for update download.");
                    return;
                }
                File updatesDir = new File(context.getCacheDir(), "updates");
                if (!updatesDir.exists() && !updatesDir.mkdirs()) {
                    call.reject("Unable to prepare app cache directory.");
                    return;
                }

                File[] existing = updatesDir.listFiles();
                if (existing != null) {
                    for (File old : existing) {
                        //noinspection ResultOfMethodCallIgnored
                        old.delete();
                    }
                }

                File targetFile = new File(updatesDir, finalFileName);
                tempFile = new File(updatesDir, finalFileName + ".part");

                URL currentUrl = new URL(finalUrl);
                int redirects = 0;
                int statusCode = 0;

                while (redirects < 10) {
                    conn = (HttpURLConnection) currentUrl.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setUseCaches(false);
                    conn.setRequestProperty("User-Agent", USER_AGENT);
                    conn.setRequestProperty("Accept", "application/octet-stream");
                    conn.connect();

                    statusCode = conn.getResponseCode();
                    if (
                        statusCode == HttpURLConnection.HTTP_MOVED_PERM ||
                        statusCode == HttpURLConnection.HTTP_MOVED_TEMP ||
                        statusCode == HttpURLConnection.HTTP_SEE_OTHER ||
                        statusCode == 307 ||
                        statusCode == 308
                    ) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        conn = null;
                        if (location == null || location.isEmpty()) {
                            call.reject("Download redirect missing destination URL.");
                            return;
                        }
                        currentUrl = new URL(currentUrl, location);
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (conn == null || statusCode < 200 || statusCode >= 300) {
                    if (statusCode == 404) {
                        call.reject("APK download returned HTTP 404. Make sure oceanrover/Health-trackx is Public and the release contains an .apk asset.");
                    } else if (statusCode == 403 || statusCode == 429) {
                        call.reject("GitHub blocked or rate-limited the download (HTTP " + statusCode + "). Try again shortly or open GitHub Releases.");
                    } else {
                        call.reject("Download failed with server status " + statusCode + ".");
                    }
                    return;
                }

                String contentType = conn.getContentType();
                if (contentType != null && contentType.toLowerCase(Locale.ROOT).contains("text/html")) {
                    call.reject("Server returned an HTML page instead of an APK. Verify the GitHub release asset is publicly accessible.");
                    return;
                }

                long totalBytes = -1L;
                String contentLengthHeader = conn.getHeaderField("Content-Length");
                if (contentLengthHeader != null) {
                    try {
                        totalBytes = Long.parseLong(contentLengthHeader.trim());
                    } catch (NumberFormatException ignored) {}
                }

                emitProgress(0, 0L, totalBytes);

                input = new BufferedInputStream(conn.getInputStream(), 16384);
                output = new FileOutputStream(tempFile);

                byte[] buffer = new byte[16384];
                long downloaded = 0L;
                int bytesRead;
                int lastPercent = 0;
                long lastEmitMs = System.currentTimeMillis();

                while ((bytesRead = input.read(buffer)) != -1) {
                    if (cancelled.get()) {
                        output.close();
                        output = null;
                        //noinspection ResultOfMethodCallIgnored
                        tempFile.delete();
                        JSObject res = new JSObject();
                        res.put("status", "cancelled");
                        call.resolve(res);
                        return;
                    }

                    output.write(buffer, 0, bytesRead);
                    downloaded += bytesRead;

                    int percent = totalBytes > 0
                        ? (int) Math.min(99L, (downloaded * 100L) / totalBytes)
                        : -1;
                    long now = System.currentTimeMillis();
                    if ((percent >= 0 && percent != lastPercent) || (now - lastEmitMs) >= 120) {
                        lastPercent = percent;
                        lastEmitMs = now;
                        emitProgress(Math.max(0, percent), downloaded, totalBytes);
                    }
                }

                output.flush();
                output.close();
                output = null;
                input.close();
                input = null;

                if (downloaded < 1024L || !isValidZipApkHeader(tempFile)) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                    call.reject("Downloaded file is not a valid Android APK package.");
                    return;
                }

                if (targetFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetFile.delete();
                }
                if (!tempFile.renameTo(targetFile)) {
                    call.reject("Failed to finalize downloaded APK in cache.");
                    return;
                }

                PackageInfo archiveInfo = getArchivePackageInfo(context.getPackageManager(), targetFile.getAbsolutePath());
                if (archiveInfo == null || !context.getPackageName().equals(archiveInfo.packageName)) {
                    String foundPkg = archiveInfo != null ? archiveInfo.packageName : "unknown";
                    call.reject("Downloaded APK package (" + foundPkg + ") does not match com.aetherhealth.app.");
                    return;
                }

                PackageInfo installedInfo = getInstalledPackageInfo(context.getPackageManager(), context.getPackageName());
                if (installedInfo != null) {
                    long installedCode = getPackageVersionCode(installedInfo);
                    long archiveCode = getPackageVersionCode(archiveInfo);
                    if (archiveCode > 0 && installedCode > 0 && archiveCode < installedCode) {
                        call.reject(
                            "Downloaded APK build (" + archiveCode + ") is older than the installed build (" + installedCode + ")."
                        );
                        return;
                    }
                }

                lastDownloadedApk = targetFile;
                emitProgress(100, downloaded, totalBytes > 0 ? totalBytes : downloaded);

                if (!hasCompatibleSignature(context, targetFile.getAbsolutePath())) {
                    JSObject res = new JSObject();
                    res.put("status", "signature_mismatch");
                    res.put("filePath", targetFile.getAbsolutePath());
                    call.resolve(res);
                    return;
                }

                if (!hasUnknownAppInstallPermission()) {
                    JSObject res = new JSObject();
                    res.put("status", "permission_required");
                    res.put("filePath", targetFile.getAbsolutePath());
                    call.resolve(res);
                    return;
                }

                launchSystemInstaller(targetFile, call, targetFile.getAbsolutePath());
            } catch (Throwable t) {
                if (tempFile != null && tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                call.reject(t.getMessage() != null ? t.getMessage() : "APK download failed.", new Exception(t));
            } finally {
                downloading.set(false);
                try {
                    if (output != null) output.close();
                } catch (Throwable ignored) {}
                try {
                    if (input != null) input.close();
                } catch (Throwable ignored) {}
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    @PluginMethod
    public void installCachedApk(PluginCall call) {
        try {
            Context context = getContext();
            if (context == null) {
                call.reject("Android context unavailable.");
                return;
            }
            File apk = lastDownloadedApk;
            if (apk == null || !apk.exists()) {
                File updatesDir = new File(context.getCacheDir(), "updates");
                File[] files = updatesDir.listFiles();
                if (files != null) {
                    for (File f : files) {
                        if (f.isFile() && f.getName().toLowerCase(Locale.ROOT).endsWith(".apk")) {
                            apk = f;
                            lastDownloadedApk = f;
                            break;
                        }
                    }
                }
            }

            if (apk == null || !apk.exists()) {
                JSObject res = new JSObject();
                res.put("status", "missing");
                call.resolve(res);
                return;
            }

            if (!hasCompatibleSignature(context, apk.getAbsolutePath())) {
                JSObject res = new JSObject();
                res.put("status", "signature_mismatch");
                res.put("filePath", apk.getAbsolutePath());
                call.resolve(res);
                return;
            }

            if (!hasUnknownAppInstallPermission()) {
                JSObject res = new JSObject();
                res.put("status", "permission_required");
                call.resolve(res);
                return;
            }

            launchSystemInstaller(apk, call, apk.getAbsolutePath());
        } catch (Throwable t) {
            call.reject(t.getMessage() != null ? t.getMessage() : "Failed to launch installer.", new Exception(t));
        }
    }

    private boolean isValidZipApkHeader(File file) {
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] header = new byte[4];
            int read = fis.read(header);
            return read == 4 && header[0] == 0x50 && header[1] == 0x4B && header[2] == 0x03 && header[3] == 0x04;
        } catch (Throwable ignored) {
            return false;
        }
    }

    @SuppressWarnings("deprecation")
    private long getPackageVersionCode(PackageInfo info) {
        if (info == null) return 0L;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            return info.getLongVersionCode();
        }
        return info.versionCode;
    }

    private PackageInfo getArchivePackageInfo(PackageManager pm, String apkPath) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                @SuppressWarnings("deprecation")
                int flags = PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES;
                PackageInfo info = pm.getPackageArchiveInfo(apkPath, flags);
                if (info != null) {
                    return info;
                }
            }
            @SuppressWarnings("deprecation")
            PackageInfo legacyInfo = pm.getPackageArchiveInfo(apkPath, PackageManager.GET_SIGNATURES);
            return legacyInfo;
        } catch (Throwable ignored) {
            return pm.getPackageArchiveInfo(apkPath, 0);
        }
    }

    private boolean hasCompatibleSignature(Context context, String apkPath) {
        try {
            PackageManager pm = context.getPackageManager();
            Set<String> installedDigests = extractCertDigests(getInstalledPackageInfo(pm, context.getPackageName()));
            Set<String> archiveDigests = extractCertDigests(getArchivePackageInfo(pm, apkPath));
            if (installedDigests.isEmpty() || archiveDigests.isEmpty()) {
                // If device OEM doesn't expose archive certs cleanly, let system installer decide
                return true;
            }
            for (String digest : archiveDigests) {
                if (installedDigests.contains(digest)) {
                    return true;
                }
            }
            return false;
        } catch (Throwable ignored) {
            return true;
        }
    }

    private PackageInfo getInstalledPackageInfo(PackageManager pm, String packageName) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                @SuppressWarnings("deprecation")
                int flags = PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES;
                return pm.getPackageInfo(packageName, flags);
            }
            @SuppressWarnings("deprecation")
            PackageInfo info = pm.getPackageInfo(packageName, PackageManager.GET_SIGNATURES);
            return info;
        } catch (Throwable ignored) {
            return null;
        }
    }

    private Set<String> extractCertDigests(PackageInfo info) {
        Set<String> digests = new HashSet<>();
        if (info == null) return digests;
        Signature[] sigs = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && info.signingInfo != null) {
            SigningInfo si = info.signingInfo;
            sigs = si.hasMultipleSigners() ? si.getApkContentsSigners() : si.getSigningCertificateHistory();
        }
        if ((sigs == null || sigs.length == 0)) {
            @SuppressWarnings("deprecation")
            Signature[] legacySigs = info.signatures;
            sigs = legacySigs;
        }
        if (sigs == null) return digests;
        for (Signature s : sigs) {
            if (s == null) continue;
            try {
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                byte[] hash = md.digest(s.toByteArray());
                StringBuilder hex = new StringBuilder();
                for (byte b : hash) {
                    hex.append(String.format(Locale.ROOT, "%02X", b));
                }
                digests.add(hex.toString());
            } catch (Throwable ignored) {}
        }
        return digests;
    }

    private void emitProgress(int progress, long bytesDownloaded, long totalBytes) {
        JSObject payload = new JSObject();
        payload.put("progress", progress);
        payload.put("bytesDownloaded", bytesDownloaded);
        payload.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", payload);
    }

    private void launchSystemInstaller(File apkFile, PluginCall call, String filePath) {
        Context context = getContext();
        if (context == null) {
            call.reject("Android context unavailable for APK installation.");
            return;
        }
        Uri apkUri = FileProvider.getUriForFile(
            context,
            context.getPackageName() + ".fileprovider",
            apkFile
        );
        new Handler(Looper.getMainLooper()).post(() -> {
            try {
                PackageManager pm = context.getPackageManager();
                Intent viewIntent = new Intent(Intent.ACTION_VIEW);
                viewIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                viewIntent.setClipData(ClipData.newRawUri("", apkUri));
                viewIntent.addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK
                );

                Intent chosenIntent = viewIntent;
                if (viewIntent.resolveActivity(pm) == null) {
                    @SuppressWarnings("deprecation")
                    Intent installFallback = new Intent(Intent.ACTION_INSTALL_PACKAGE);
                    installFallback.setData(apkUri);
                    installFallback.setClipData(ClipData.newRawUri("", apkUri));
                    installFallback.addFlags(
                        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK
                    );
                    if (installFallback.resolveActivity(pm) != null) {
                        chosenIntent = installFallback;
                    }
                }

                Activity activity = getActivity();
                if (activity != null && !activity.isFinishing()) {
                    activity.startActivity(chosenIntent);
                } else {
                    context.startActivity(chosenIntent);
                }

                JSObject res = new JSObject();
                res.put("status", "installing");
                res.put("filePath", filePath);
                call.resolve(res);
            } catch (Throwable t) {
                call.reject(
                    t.getMessage() != null ? t.getMessage() : "Unable to open Android package installer.",
                    new Exception(t)
                );
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        cancelled.set(true);
        downloading.set(false);
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
