package com.aetherhealth.app;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            return;
        }
        try {
            boolean activityGranted =
                Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.ACTIVITY_RECOGNITION)
                    == PackageManager.PERMISSION_GRANTED;

            if (!activityGranted) {
                return;
            }

            SharedPreferences prefs =
                context.getSharedPreferences(StepCounterService.PREFS_NAME, Context.MODE_PRIVATE);
            if (prefs.getBoolean("bg_service_enabled", false)) {
                Intent serviceIntent = new Intent(context, StepCounterService.class);
                ContextCompat.startForegroundService(context, serviceIntent);
            }
        } catch (Throwable ignored) {}
    }
}
