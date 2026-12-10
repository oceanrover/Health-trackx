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
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord;
import android.health.connect.datatypes.OxygenSaturationRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.net.Uri;
import android.os.Build;
import android.os.OutcomeReceiver;
import android.provider.Settings;
import androidx.annotation.RequiresApi;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "HardwareSensors",
    permissions = {
        @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION }),
        @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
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
        Context context = getContext();
        sensorManager = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            accelerometerSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        }
        registerServiceReceiver();
    }

    private void registerServiceReceiver() {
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
        IntentFilter filter = new IntentFilter(StepCounterService.ACTION_STEP_UPDATE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(serviceStepReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(serviceStepReceiver, filter);
        }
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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            return getContext().getSystemService(HealthConnectManager.class) != null;
        }
        try {
            getContext().getPackageManager().getPackageInfo("com.google.android.apps.healthdata", 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean hasHealthPermission(String permission) {
        return ContextCompat.checkSelfPermission(getContext(), permission) == PackageManager.PERMISSION_GRANTED;
    }

    private boolean isAnyHealthVitalGranted() {
        return hasHealthPermission("android.permission.health.READ_HEART_RATE") ||
            hasHealthPermission("android.permission.health.READ_HEART_RATE_VARIABILITY") ||
            hasHealthPermission("android.permission.health.READ_OXYGEN_SATURATION") ||
            hasHealthPermission("android.permission.health.READ_SLEEP") ||
            hasHealthPermission("android.permission.health.READ_STEPS");
    }

    @PluginMethod
    public void getCapabilities(PluginCall call) {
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
            call.reject("SensorManager unavailable");
            return;
        }
        String activeSource = "none";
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

        JSObject result = new JSObject();
        result.put("started", isForegroundListening);
        result.put("source", activeSource);
        result.put("stepsToday", StepCounterService.getStoredStepsToday(getContext()));
        result.put("hourlySteps", StepCounterService.getHourlyStepsJson(getContext(), StepCounterService.getTodayKey()));
        call.resolve(result);
    }

    @PluginMethod
    public void stopSensors(PluginCall call) {
        if (sensorManager != null && isForegroundListening) {
            sensorManager.unregisterListener(this);
            isForegroundListening = false;
        }
        JSObject result = new JSObject();
        result.put("stopped", true);
        call.resolve(result);
    }

    @PluginMethod
    public void startBackgroundStepService(PluginCall call) {
        if (!isActivityGranted()) {
            call.reject("ACTIVITY_RECOGNITION permission is required before starting background step tracking.");
            return;
        }
        Intent serviceIntent = new Intent(getContext(), StepCounterService.class);
        ContextCompat.startForegroundService(getContext(), serviceIntent);
        JSObject result = new JSObject();
        result.put("running", true);
        call.resolve(result);
    }

    @PluginMethod
    public void stopBackgroundStepService(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(StepCounterService.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean("bg_service_enabled", false).apply();
        Intent serviceIntent = new Intent(getContext(), StepCounterService.class);
        getContext().stopService(serviceIntent);
        JSObject result = new JSObject();
        result.put("running", false);
        call.resolve(result);
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
        call.resolve();
    }

    @PluginMethod
    public void connectHealthConnect(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                Intent intent = new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS");
                intent.putExtra(Intent.EXTRA_PACKAGE_NAME, getContext().getPackageName());
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                JSObject res = new JSObject();
                res.put("opened", true);
                call.resolve(res);
                return;
            }
            Intent hcIntent = new Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS");
            hcIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(hcIntent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Exception e) {
            JSObject res = new JSObject();
            res.put("opened", false);
            res.put("error", "Health Connect app is not installed on this device.");
            call.resolve(res);
        }
    }

    @PluginMethod
    public void readHealthConnectSummary(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            JSObject res = new JSObject();
            res.put("available", isHealthConnectAvailable());
            res.put("connected", false);
            res.put("message", "Requires Android 14+ Health Connect or Health Connect companion app.");
            call.resolve(res);
            return;
        }
        readHealthConnectApi34(call);
    }

    @RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
    private void readHealthConnectApi34(PluginCall call) {
        HealthConnectManager hc = getContext().getSystemService(HealthConnectManager.class);
        if (hc == null) {
            JSObject res = new JSObject();
            res.put("available", false);
            res.put("connected", false);
            call.resolve(res);
            return;
        }

        boolean permHr = hasHealthPermission("android.permission.health.READ_HEART_RATE");
        boolean permHrv = hasHealthPermission("android.permission.health.READ_HEART_RATE_VARIABILITY");
        boolean permSpo2 = hasHealthPermission("android.permission.health.READ_OXYGEN_SATURATION");
        boolean permSleep = hasHealthPermission("android.permission.health.READ_SLEEP");
        boolean permSteps = hasHealthPermission("android.permission.health.READ_STEPS");

        if (!permHr && !permHrv && !permSpo2 && !permSleep && !permSteps) {
            JSObject res = new JSObject();
            res.put("available", true);
            res.put("connected", false);
            res.put("permissionGranted", false);
            call.resolve(res);
            return;
        }

        Executor executor = Executors.newFixedThreadPool(4);
        Instant end = Instant.now();
        Instant start = end.minus(24, ChronoUnit.HOURS);
        TimeInstantRangeFilter filter = new TimeInstantRangeFilter.Builder()
            .setStartTime(start)
            .setEndTime(end)
            .build();

        executor.execute(() -> {
            final Integer[] latestHr = { null };
            final Integer[] latestHrv = { null };
            final Integer[] latestSpo2 = { null };
            final Integer[] hcSleepMins = { null };
            final Integer[] hcSteps = { null };
            final String[] deviceOrigin = { null };

            int taskCount = (permHr ? 1 : 0) + (permHrv ? 1 : 0) + (permSpo2 ? 1 : 0) + (permSleep ? 1 : 0) + (permSteps ? 1 : 0);
            CountDownLatch latch = new CountDownLatch(taskCount);

            if (permHr) {
                ReadRecordsRequestUsingFilters<HeartRateRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(HeartRateRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<HeartRateRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<HeartRateRecord> response) {
                        List<HeartRateRecord> records = response.getRecords();
                        if (!records.isEmpty()) {
                            HeartRateRecord last = records.get(records.size() - 1);
                            deviceOrigin[0] = last.getMetadata().getDataOrigin().getPackageName();
                            if (!last.getSamples().isEmpty()) {
                                HeartRateRecord.HeartRateSample sample = last.getSamples().get(last.getSamples().size() - 1);
                                latestHr[0] = (int) sample.getBeatsPerMinute();
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        latch.countDown();
                    }
                });
            }

            if (permHrv) {
                ReadRecordsRequestUsingFilters<HeartRateVariabilityRmssdRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(HeartRateVariabilityRmssdRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<HeartRateVariabilityRmssdRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<HeartRateVariabilityRmssdRecord> response) {
                        List<HeartRateVariabilityRmssdRecord> records = response.getRecords();
                        if (!records.isEmpty()) {
                            HeartRateVariabilityRmssdRecord last = records.get(records.size() - 1);
                            latestHrv[0] = (int) Math.round(last.getHeartRateVariabilityMillis());
                            if (deviceOrigin[0] == null) {
                                deviceOrigin[0] = last.getMetadata().getDataOrigin().getPackageName();
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        latch.countDown();
                    }
                });
            }

            if (permSpo2) {
                ReadRecordsRequestUsingFilters<OxygenSaturationRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(OxygenSaturationRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<OxygenSaturationRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<OxygenSaturationRecord> response) {
                        List<OxygenSaturationRecord> records = response.getRecords();
                        if (!records.isEmpty()) {
                            OxygenSaturationRecord last = records.get(records.size() - 1);
                            latestSpo2[0] = (int) Math.round(last.getPercentage().getValue());
                            if (deviceOrigin[0] == null) {
                                deviceOrigin[0] = last.getMetadata().getDataOrigin().getPackageName();
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        latch.countDown();
                    }
                });
            }

            if (permSleep) {
                ReadRecordsRequestUsingFilters<SleepSessionRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<SleepSessionRecord> response) {
                        long totalMins = 0;
                        for (SleepSessionRecord rec : response.getRecords()) {
                            totalMins += ChronoUnit.MINUTES.between(rec.getStartTime(), rec.getEndTime());
                        }
                        if (totalMins > 0) {
                            hcSleepMins[0] = (int) totalMins;
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        latch.countDown();
                    }
                });
            }

            if (permSteps) {
                ReadRecordsRequestUsingFilters<StepsRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(StepsRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<StepsRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<StepsRecord> response) {
                        long totalSteps = 0;
                        for (StepsRecord rec : response.getRecords()) {
                            totalSteps += rec.getCount();
                        }
                        if (totalSteps > 0) {
                            hcSteps[0] = (int) totalSteps;
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        latch.countDown();
                    }
                });
            }

            try {
                latch.await(4, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {}

            boolean hasAnyRecord = latestHr[0] != null || latestHrv[0] != null ||
                latestSpo2[0] != null || hcSleepMins[0] != null || hcSteps[0] != null;

            JSObject res = new JSObject();
            res.put("available", true);
            res.put("permissionGranted", true);
            res.put("connected", hasAnyRecord);
            if (latestHr[0] != null) res.put("heartRateBpm", latestHr[0]);
            if (latestHrv[0] != null) res.put("hrvMs", latestHrv[0]);
            if (latestSpo2[0] != null) res.put("spo2Pct", latestSpo2[0]);
            if (hcSleepMins[0] != null) res.put("sleepMins", hcSleepMins[0]);
            if (hcSteps[0] != null) res.put("stepsCount", hcSteps[0]);
            if (deviceOrigin[0] != null) res.put("sourcePackage", deviceOrigin[0]);
            call.resolve(res);
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (sensorManager != null && isForegroundListening) {
            sensorManager.unregisterListener(this);
            isForegroundListening = false;
        }
        if (serviceStepReceiver != null) {
            try {
                getContext().unregisterReceiver(serviceStepReceiver);
            } catch (Exception ignored) {}
        }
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
