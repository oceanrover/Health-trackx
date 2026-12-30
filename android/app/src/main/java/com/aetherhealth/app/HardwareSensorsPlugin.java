package com.aetherhealth.app;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "HardwareSensors",
    permissions = {
        @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION })
    }
)
public class HardwareSensorsPlugin extends Plugin implements SensorEventListener {

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor accelerometerSensor;
    private boolean isForegroundListening = false;
    private BroadcastReceiver serviceStepReceiver;

    private final float[] gravity = new float[] { 0f, 0f, 9.81f };
    private long lastPeakTimestampMs = 0L;
    private long lastCadenceCheckMs = 0L;
    private int consecutivePeaks = 0;

    @Override
    public void load() {
        try {
            Context context = getContext();
            if (context != null) {
                sensorManager = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
                if (sensorManager != null) {
                    stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
                    accelerometerSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
                }
                registerServiceReceiver();
            }
        } catch (Throwable ignored) {}
    }

    private void registerServiceReceiver() {
        if (serviceStepReceiver != null || getContext() == null) return;
        serviceStepReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null) return;
                int stepsToday = intent.getIntExtra(StepCounterService.EXTRA_STEPS_TODAY, 0);
                String source = intent.getStringExtra(StepCounterService.EXTRA_SOURCE);
                JSObject payload = new JSObject();
                payload.put("stepsToday", stepsToday);
                payload.put("source", source != null ? source : "hardware_step_counter");
                payload.put("hourlySteps", StepCounterService.getHourlyStepsJson(context, StepCounterService.getTodayKey()));
                notifyListeners("stepUpdate", payload);
            }
        };
        try {
            IntentFilter filter = new IntentFilter(StepCounterService.ACTION_STEP_UPDATE);
            ContextCompat.registerReceiver(
                getContext(),
                serviceStepReceiver,
                filter,
                ContextCompat.RECEIVER_NOT_EXPORTED
            );
        } catch (Throwable ignored) {}
    }

    private boolean isActivityGranted() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true;
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACTIVITY_RECOGNITION)
            == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isNotificationGranted() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true;
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS)
            == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isLocationGranted() {
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION)
            == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_COARSE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isHealthConnectAvailable() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                Class<?> bridge = Class.forName("com.aetherhealth.app.HealthConnectBridge");
                Object ok = bridge.getMethod("isAvailable", Context.class).invoke(null, getContext());
                return Boolean.TRUE.equals(ok);
            }
            getContext().getPackageManager().getPackageInfo("com.google.android.apps.healthdata", 0);
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    private boolean hasHealthPermission(String permission) {
        try {
            return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable e) {
            return false;
        }
    }

    private boolean isAnyHealthVitalGranted() {
        return hasHealthPermission("android.permission.health.READ_HEART_RATE") ||
            hasHealthPermission("android.permission.health.READ_RESTING_HEART_RATE") ||
            hasHealthPermission("android.permission.health.READ_HEART_RATE_VARIABILITY") ||
            hasHealthPermission("android.permission.health.READ_OXYGEN_SATURATION") ||
            hasHealthPermission("android.permission.health.READ_SLEEP") ||
            hasHealthPermission("android.permission.health.READ_STEPS") ||
            hasHealthPermission("android.permission.health.READ_DISTANCE") ||
            hasHealthPermission("android.permission.health.READ_ACTIVE_CALORIES_BURNED") ||
            hasHealthPermission("android.permission.health.READ_HYDRATION") ||
            hasHealthPermission("android.permission.health.READ_WEIGHT") ||
            hasHealthPermission("android.permission.health.WRITE_HYDRATION") ||
            hasHealthPermission("android.permission.health.WRITE_WEIGHT");
    }

    @PluginMethod
    public void getCapabilities(PluginCall call) {
        try {
            String today = StepCounterService.getTodayKey();
            JSObject result = new JSObject();
            result.put("isNative", true);
            result.put("hasStepCounter", stepCounterSensor != null);
            result.put("hasAccelerometer", accelerometerSensor != null);
            result.put("activityPermissionGranted", isActivityGranted());
            result.put("notificationsPermissionGranted", isNotificationGranted());
            result.put("locationPermissionGranted", isLocationGranted());
            result.put("backgroundServiceRunning", StepCounterService.isRunning);
            result.put("storedStepsToday", StepCounterService.getStoredStepsToday(getContext()));
            result.put("hourlySteps", StepCounterService.getHourlyStepsJson(getContext(), today));
            result.put("sleepEstimate", StepCounterService.getSleepEstimateJson(getContext(), today));
            result.put("healthConnectAvailable", isHealthConnectAvailable());
            result.put("healthConnectPermissionsGranted", isAnyHealthVitalGranted());
            call.resolve(result);
        } catch (Throwable t) {
            call.reject("Unable to read sensor capabilities", new Exception(t));
        }
    }

    @PluginMethod
    public void requestSensorPermissions(PluginCall call) {
        if (isActivityGranted()) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
            return;
        }
        requestPermissionForAlias("activity", call, "activityPermissionCallback");
    }

    @PermissionCallback
    private void activityPermissionCallback(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted", isActivityGranted());
        call.resolve(result);
    }

    @PluginMethod
    public void startSensors(PluginCall call) {
        if (sensorManager == null) {
            JSObject result = new JSObject();
            result.put("started", false);
            result.put("source", "none");
            result.put("stepsToday", StepCounterService.getStoredStepsToday(getContext()));
            result.put("hourlySteps", StepCounterService.getHourlyStepsJson(getContext(), StepCounterService.getTodayKey()));
            call.resolve(result);
            return;
        }
        String activeSource = "none";
        try {
            if (!isForegroundListening) {
                if (stepCounterSensor != null && isActivityGranted()) {
                    sensorManager.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_UI);
                    activeSource = "hardware_step_counter";
                } else if (accelerometerSensor != null) {
                    sensorManager.registerListener(this, accelerometerSensor, SensorManager.SENSOR_DELAY_GAME);
                    activeSource = "hardware_accelerometer";
                }
                isForegroundListening = !"none".equals(activeSource);
            } else {
                activeSource = stepCounterSensor != null && isActivityGranted()
                    ? "hardware_step_counter"
                    : "hardware_accelerometer";
            }
        } catch (Throwable ignored) {}

        JSObject result = new JSObject();
        result.put("started", isForegroundListening);
        result.put("source", activeSource);
        result.put("stepsToday", StepCounterService.getStoredStepsToday(getContext()));
        result.put("hourlySteps", StepCounterService.getHourlyStepsJson(getContext(), StepCounterService.getTodayKey()));
        call.resolve(result);
    }

    @PluginMethod
    public void stopSensors(PluginCall call) {
        try {
            if (sensorManager != null && isForegroundListening) {
                sensorManager.unregisterListener(this);
                isForegroundListening = false;
            }
        } catch (Throwable ignored) {}
        JSObject result = new JSObject();
        result.put("stopped", true);
        call.resolve(result);
    }

    @PluginMethod
    public void startBackgroundStepService(PluginCall call) {
        if (!isActivityGranted()) {
            JSObject result = new JSObject();
            result.put("running", false);
            call.resolve(result);
            return;
        }
        try {
            Intent serviceIntent = new Intent(getContext(), StepCounterService.class);
            ContextCompat.startForegroundService(getContext(), serviceIntent);
            JSObject result = new JSObject();
            result.put("running", true);
            call.resolve(result);
        } catch (Throwable t) {
            JSObject result = new JSObject();
            result.put("running", false);
            call.resolve(result);
        }
    }

    @PluginMethod
    public void stopBackgroundStepService(PluginCall call) {
        try {
            SharedPreferences prefs = getContext().getSharedPreferences(StepCounterService.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean("bg_service_enabled", false).apply();
            Intent serviceIntent = new Intent(getContext(), StepCounterService.class);
            getContext().stopService(serviceIntent);
        } catch (Throwable ignored) {}
        JSObject result = new JSObject();
        result.put("running", false);
        call.resolve(result);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        } catch (Throwable ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void connectHealthConnect(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            try {
                Intent intent = new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS");
                intent.putExtra(Intent.EXTRA_PACKAGE_NAME, getContext().getPackageName());
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                JSObject res = new JSObject();
                res.put("opened", true);
                call.resolve(res);
                return;
            } catch (Throwable ignored) {}
        }
        try {
            Intent hcIntent = new Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS");
            hcIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(hcIntent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
            return;
        } catch (Throwable ignored) {}
        try {
            Intent appIntent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            appIntent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
            appIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(appIntent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Throwable e) {
            JSObject res = new JSObject();
            res.put("opened", false);
            res.put("error", "Health Connect app is not installed on this device.");
            call.resolve(res);
        }
    }

    @PluginMethod
    public void readHealthConnectSummary(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                JSObject res = new JSObject();
                res.put("available", isHealthConnectAvailable());
                res.put("connected", false);
                res.put("message", "Requires Android 14+ Health Connect.");
                call.resolve(res);
                return;
            }
            Class<?> bridge = Class.forName("com.aetherhealth.app.HealthConnectBridge");
            bridge.getMethod("readSummary", Context.class, PluginCall.class).invoke(null, getContext(), call);
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("available", false);
            res.put("connected", false);
            res.put("message", "Health Connect unavailable on this device.");
            call.resolve(res);
        }
    }

    @PluginMethod
    public void writeHealthConnectHydration(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                JSObject res = new JSObject();
                res.put("written", false);
                call.resolve(res);
                return;
            }
            double ml = call.getDouble("ml", 250.0);
            Class<?> bridge = Class.forName("com.aetherhealth.app.HealthConnectBridge");
            bridge.getMethod("writeHydration", Context.class, double.class, PluginCall.class)
                .invoke(null, getContext(), ml, call);
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("written", false);
            call.resolve(res);
        }
    }

    @PluginMethod
    public void writeHealthConnectWeight(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                JSObject res = new JSObject();
                res.put("written", false);
                call.resolve(res);
                return;
            }
            double weightKg = call.getDouble("weightKg", 68.0);
            Class<?> bridge = Class.forName("com.aetherhealth.app.HealthConnectBridge");
            bridge.getMethod("writeWeight", Context.class, double.class, PluginCall.class)
                .invoke(null, getContext(), weightKg, call);
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("written", false);
            call.resolve(res);
        }
    }

    @Override
    protected void handleOnDestroy() {
        try {
            if (sensorManager != null && isForegroundListening) {
                sensorManager.unregisterListener(this);
                isForegroundListening = false;
            }
            if (serviceStepReceiver != null && getContext() != null) {
                getContext().unregisterReceiver(serviceStepReceiver);
                serviceStepReceiver = null;
            }
        } catch (Throwable ignored) {}
        super.handleOnDestroy();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.sensor == null || StepCounterService.isRunning) return;

        SharedPreferences prefs = getContext().getSharedPreferences(StepCounterService.PREFS_NAME, Context.MODE_PRIVATE);
        String today = StepCounterService.getTodayKey();

        if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            int hwTotal = Math.round(event.values[0]);
            String savedDate = prefs.getString("step_date", "");
            int baseline = prefs.getInt("step_baseline", -1);
            int carryover = prefs.getInt("step_carryover", 0);
            int prevToday = prefs.getInt("step_today", 0);
            int lastHw = prefs.getInt("last_hw_steps", hwTotal);

            if (!today.equals(savedDate)) {
                baseline = hwTotal;
                carryover = 0;
                prevToday = 0;
            } else if (baseline < 0) {
                baseline = hwTotal;
            } else if (hwTotal < baseline || hwTotal < lastHw) {
                carryover = prevToday;
                baseline = hwTotal;
            }

            int nextSteps = carryover + Math.max(0, hwTotal - baseline);
            int delta = Math.max(0, nextSteps - prevToday);

            prefs.edit()
                .putString("step_date", today)
                .putInt("step_baseline", baseline)
                .putInt("step_carryover", carryover)
                .putInt("step_today", nextSteps)
                .putInt("last_hw_steps", hwTotal)
                .apply();

            if (delta > 0) {
                incrementHourlyBucket(prefs, today, delta);
            }

            JSObject payload = new JSObject();
            payload.put("stepsToday", nextSteps);
            payload.put("source", "hardware_step_counter");
            payload.put("hourlySteps", StepCounterService.getHourlyStepsJson(getContext(), today));
            notifyListeners("stepUpdate", payload);
        } else if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
            final float alpha = 0.8f;
            gravity[0] = alpha * gravity[0] + (1 - alpha) * event.values[0];
            gravity[1] = alpha * gravity[1] + (1 - alpha) * event.values[1];
            gravity[2] = alpha * gravity[2] + (1 - alpha) * event.values[2];

            float lx = event.values[0] - gravity[0];
            float ly = event.values[1] - gravity[1];
            float lz = event.values[2] - gravity[2];
            double linearMag = Math.sqrt(lx * lx + ly * ly + lz * lz);

            long now = System.currentTimeMillis();
            if (linearMag > 1.85 && linearMag < 18.0 && (now - lastPeakTimestampMs) > 290) {
                if (now - lastCadenceCheckMs > 1800) {
                    consecutivePeaks = 0;
                }
                consecutivePeaks++;
                lastCadenceCheckMs = now;
                lastPeakTimestampMs = now;

                if ((stepCounterSensor == null || !isActivityGranted()) && consecutivePeaks >= 2) {
                    int current = StepCounterService.getStoredStepsToday(getContext());
                    int next = current + 1;
                    prefs.edit().putString("step_date", today).putInt("step_today", next).apply();
                    incrementHourlyBucket(prefs, today, 1);

                    JSObject payload = new JSObject();
                    payload.put("stepsToday", next);
                    payload.put("source", "hardware_accelerometer");
                    payload.put("hourlySteps", StepCounterService.getHourlyStepsJson(getContext(), today));
                    notifyListeners("stepUpdate", payload);
                }

                JSObject motionPayload = new JSObject();
                motionPayload.put("isMoving", true);
                notifyListeners("motionUpdate", motionPayload);
            }
        }
    }

    private void incrementHourlyBucket(SharedPreferences prefs, String dateKey, int deltaSteps) {
        try {
            int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
            String raw = prefs.getString("hourly_steps_" + dateKey, "{}");
            JSONObject map = new JSONObject(raw);
            map.put(String.valueOf(hour), map.optInt(String.valueOf(hour), 0) + deltaSteps);
            prefs.edit().putString("hourly_steps_" + dateKey, map.toString()).apply();
        } catch (Exception ignored) {}
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
