package com.aetherhealth.app;

import android.content.Context;
import android.content.Intent;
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
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean cancelled = new AtomicBoolean(false);
    private volatile File lastDownloadedApk = null;

    private boolean hasUnknownAppInstallPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return true;
        }
        return getContext().getPackageManager().canRequestPackageInstalls();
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
            Intent intent;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                intent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName())
                );
            } else {
                intent = new Intent(Settings.ACTION_SECURITY_SETTINGS);
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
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

        String rawName = call.getString("fileName", "Aether-Health-update.apk");
        String safeName = (rawName != null ? rawName : "Aether-Health-update.apk")
            .replaceAll("[^a-zA-Z0-9._-]", "_");
        if (!safeName.toLowerCase().endsWith(".apk")) {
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

                while (redirects < 6) {
                    conn = (HttpURLConnection) currentUrl.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "AetherHealth-Android-Updater");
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
                        if (location == null || location.isEmpty()) {
                            call.reject("Redirect missing destination URL.");
                            return;
                        }
                        currentUrl = new URL(currentUrl, location);
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (conn == null || statusCode < 200 || statusCode >= 300) {
                    call.reject("Download failed with server status " + statusCode + ".");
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

                if (targetFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetFile.delete();
                }
                if (!tempFile.renameTo(targetFile)) {
                    call.reject("Failed to finalize downloaded APK in cache.");
                    return;
                }

                lastDownloadedApk = targetFile;
                emitProgress(100, downloaded, totalBytes > 0 ? totalBytes : downloaded);

                if (!hasUnknownAppInstallPermission()) {
                    JSObject res = new JSObject();
                    res.put("status", "permission_required");
                    res.put("filePath", targetFile.getAbsolutePath());
                    call.resolve(res);
                    return;
                }

                launchSystemInstaller(targetFile);
                JSObject res = new JSObject();
                res.put("status", "installing");
                res.put("filePath", targetFile.getAbsolutePath());
                call.resolve(res);
            } catch (Throwable t) {
                if (tempFile != null && tempFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tempFile.delete();
                }
                call.reject(t.getMessage() != null ? t.getMessage() : "APK download failed.", new Exception(t));
            } finally {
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
            File apk = lastDownloadedApk;
            if (apk == null || !apk.exists()) {
                File updatesDir = new File(getContext().getCacheDir(), "updates");
                File[] files = updatesDir.listFiles();
                if (files != null) {
                    for (File f : files) {
                        if (f.isFile() && f.getName().toLowerCase().endsWith(".apk")) {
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

            if (!hasUnknownAppInstallPermission()) {
                JSObject res = new JSObject();
                res.put("status", "permission_required");
                call.resolve(res);
                return;
            }

            launchSystemInstaller(apk);
            JSObject res = new JSObject();
            res.put("status", "installing");
            call.resolve(res);
        } catch (Throwable t) {
            call.reject(t.getMessage() != null ? t.getMessage() : "Failed to launch installer.", new Exception(t));
        }
    }

    private void emitProgress(int progress, long bytesDownloaded, long totalBytes) {
        JSObject payload = new JSObject();
        payload.put("progress", progress);
        payload.put("bytesDownloaded", bytesDownloaded);
        payload.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", payload);
    }

    private void launchSystemInstaller(File apkFile) {
        Context context = getContext();
        Uri apkUri = FileProvider.getUriForFile(
            context,
            context.getPackageName() + ".fileprovider",
            apkFile
        );
        new Handler(Looper.getMainLooper()).post(() -> {
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION
            );
            context.startActivity(installIntent);
        });
    }

    @Override
    protected void handleOnDestroy() {
        cancelled.set(true);
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
