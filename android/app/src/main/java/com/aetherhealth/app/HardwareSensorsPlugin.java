package com.aetherhealth.app;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

@CapacitorPlugin(
    name = "HardwareSensors",
    permissions = {
        @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION })
    }
)
public class HardwareSensorsPlugin extends Plugin implements SensorEventListener {

    private static final String PREFS_NAME = "aether_hardware_sensors";
    private static final String KEY_DATE = "step_date";
    private static final String KEY_BASELINE = "step_baseline";
    private static final String KEY_CARRYOVER = "step_carryover";
    private static final String KEY_TODAY_STEPS = "step_today";

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor accelerometerSensor;
    private Sensor heartRateSensor;
    private boolean isListening = false;

    // Fallback accelerometer pedometer state when hardware TYPE_STEP_COUNTER is absent
    private final float[] gravity = new float[] { 0f, 0f, 9.81f };
    private long lastPeakTimestampMs = 0L;
    private long lastCadenceCheckMs = 0L;
    private int consecutiveRhythmicPeaks = 0;

    @Override
    public void load() {
        Context context = getContext();
        sensorManager = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        if (sensorManager != null) {
            stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            accelerometerSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            heartRateSensor = sensorManager.getDefaultSensor(Sensor.TYPE_HEART_RATE);
        }
    }

    private String getTodayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private boolean isActivityRecognitionGranted() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return true;
        }
        return getPermissionState("activity") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void getCapabilities(PluginCall call) {
        JSObject result = new JSObject();
        result.put("isNative", true);
        result.put("hasStepCounter", stepCounterSensor != null);
        result.put("hasAccelerometer", accelerometerSensor != null);
        result.put("hasHeartRateSensor", heartRateSensor != null);
        result.put("activityPermissionGranted", isActivityRecognitionGranted());
        result.put("storedStepsToday", getStoredStepsToday());
        call.resolve(result);
    }

    @PluginMethod
    public void requestSensorPermissions(PluginCall call) {
        if (isActivityRecognitionGranted()) {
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
        result.put("granted", isActivityRecognitionGranted());
        call.resolve(result);
    }

    @PluginMethod
    public void startSensors(PluginCall call) {
        if (sensorManager == null) {
            call.reject("SensorManager unavailable on this device");
            return;
        }

        if (isListening) {
            JSObject result = new JSObject();
            result.put("started", true);
            result.put("source", stepCounterSensor != null && isActivityRecognitionGranted() ? "hardware_step_counter" : "hardware_accelerometer");
            result.put("stepsToday", getStoredStepsToday());
            call.resolve(result);
            return;
        }

        String activeSource = "none";
        if (stepCounterSensor != null && isActivityRecognitionGranted()) {
            sensorManager.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_UI);
            activeSource = "hardware_step_counter";
        }

        if (accelerometerSensor != null) {
            sensorManager.registerListener(this, accelerometerSensor, SensorManager.SENSOR_DELAY_GAME);
            if ("none".equals(activeSource)) {
                activeSource = "hardware_accelerometer";
            }
        }

        if (heartRateSensor != null &&
            getContext().checkSelfPermission(Manifest.permission.BODY_SENSORS) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            sensorManager.registerListener(this, heartRateSensor, SensorManager.SENSOR_DELAY_NORMAL);
        }

        isListening = !"none".equals(activeSource);

        JSObject result = new JSObject();
        result.put("started", isListening);
        result.put("source", activeSource);
        result.put("stepsToday", getStoredStepsToday());
        call.resolve(result);
    }

    @PluginMethod
    public void stopSensors(PluginCall call) {
        unregisterListeners();
        JSObject result = new JSObject();
        result.put("stopped", true);
        call.resolve(result);
    }

    private void unregisterListeners() {
        if (sensorManager != null && isListening) {
            sensorManager.unregisterListener(this);
            isListening = false;
        }
    }

    @Override
    protected void handleOnDestroy() {
        unregisterListeners();
        super.handleOnDestroy();
    }

    private int getStoredStepsToday() {
        SharedPreferences prefs = getPrefs();
        String today = getTodayKey();
        String savedDate = prefs.getString(KEY_DATE, "");
        if (!today.equals(savedDate)) {
            prefs.edit()
                .putString(KEY_DATE, today)
                .putInt(KEY_BASELINE, -1)
                .putInt(KEY_CARRYOVER, 0)
                .putInt(KEY_TODAY_STEPS, 0)
                .apply();
            return 0;
        }
        return prefs.getInt(KEY_TODAY_STEPS, 0);
    }

    private int updateHardwareStepCounter(int hwCumulativeSteps) {
        SharedPreferences prefs = getPrefs();
        String today = getTodayKey();
        String savedDate = prefs.getString(KEY_DATE, "");

        int baseline = prefs.getInt(KEY_BASELINE, -1);
        int carryover = prefs.getInt(KEY_CARRYOVER, 0);
        int todaySteps = prefs.getInt(KEY_TODAY_STEPS, 0);

        if (!today.equals(savedDate)) {
            baseline = hwCumulativeSteps;
            carryover = 0;
            todaySteps = 0;
        } else if (baseline < 0) {
            baseline = hwCumulativeSteps;
        } else if (hwCumulativeSteps < baseline) {
            // Device rebooted since last reading
            carryover = todaySteps;
            baseline = hwCumulativeSteps;
        }

        todaySteps = carryover + Math.max(0, hwCumulativeSteps - baseline);

        prefs.edit()
            .putString(KEY_DATE, today)
            .putInt(KEY_BASELINE, baseline)
            .putInt(KEY_CARRYOVER, carryover)
            .putInt(KEY_TODAY_STEPS, todaySteps)
            .apply();

        return todaySteps;
    }

    private int incrementFallbackStep() {
        SharedPreferences prefs = getPrefs();
        String today = getTodayKey();
        String savedDate = prefs.getString(KEY_DATE, "");
        int current = today.equals(savedDate) ? prefs.getInt(KEY_TODAY_STEPS, 0) : 0;
        int next = current + 1;
        prefs.edit()
            .putString(KEY_DATE, today)
            .putInt(KEY_TODAY_STEPS, next)
            .apply();
        return next;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.sensor == null) return;

        int type = event.sensor.getType();
        if (type == Sensor.TYPE_STEP_COUNTER) {
            int hwTotal = Math.round(event.values[0]);
            int stepsToday = updateHardwareStepCounter(hwTotal);
            JSObject payload = new JSObject();
            payload.put("stepsToday", stepsToday);
            payload.put("source", "hardware_step_counter");
            payload.put("hardwareTotal", hwTotal);
            notifyListeners("stepUpdate", payload);
        } else if (type == Sensor.TYPE_ACCELEROMETER) {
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
                    consecutiveRhythmicPeaks = 0;
                }
                consecutiveRhythmicPeaks++;
                lastCadenceCheckMs = now;
                lastPeakTimestampMs = now;

                // Only count as steps if hardware step counter isn't active & rhythmic walking detected
                if ((stepCounterSensor == null || !isActivityRecognitionGranted()) && consecutiveRhythmicPeaks >= 2) {
                    int stepsToday = incrementFallbackStep();
                    JSObject stepPayload = new JSObject();
                    stepPayload.put("stepsToday", stepsToday);
                    stepPayload.put("source", "hardware_accelerometer");
                    notifyListeners("stepUpdate", stepPayload);
                }

                JSObject motionPayload = new JSObject();
                motionPayload.put("linearMagnitude", Math.round(linearMag * 100.0) / 100.0);
                motionPayload.put("isMoving", true);
                notifyListeners("motionUpdate", motionPayload);
            }
        } else if (type == Sensor.TYPE_HEART_RATE) {
            int bpm = Math.round(event.values[0]);
            if (bpm >= 35 && bpm <= 220) {
                JSObject hrPayload = new JSObject();
                hrPayload.put("bpm", bpm);
                hrPayload.put("source", "hardware_heart_rate");
                notifyListeners("heartRateUpdate", hrPayload);
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Not required
    }
}
