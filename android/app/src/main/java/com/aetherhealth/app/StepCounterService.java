package com.aetherhealth.app;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

public class StepCounterService extends Service implements SensorEventListener {

    public static final String PREFS_NAME = "aether_hardware_sensors";
    public static final String ACTION_STEP_UPDATE = "com.aetherhealth.app.STEP_UPDATE";
    public static final String EXTRA_STEPS_TODAY = "stepsToday";
    public static final String EXTRA_SOURCE = "source";

    private static final String CHANNEL_ID = "aether_step_service";
    private static final int NOTIFICATION_ID = 4102;
    private static final String KEY_BG_ENABLED = "bg_service_enabled";
    private static final String KEY_DATE = "step_date";
    private static final String KEY_BASELINE = "step_baseline";
    private static final String KEY_CARRYOVER = "step_carryover";
    private static final String KEY_TODAY_STEPS = "step_today";
    private static final String KEY_LAST_HW_STEPS = "last_hw_steps";
    private static final String KEY_SCREEN_OFF_MS = "last_screen_off_ms";

    public static volatile boolean isRunning = false;

    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private Sensor accelerometerSensor;
    private BroadcastReceiver screenReceiver;

    private final float[] gravity = new float[] { 0f, 0f, 9.81f };
    private long lastPeakTimestampMs = 0L;
    private long lastCadenceCheckMs = 0L;
    private int consecutivePeaks = 0;

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            createNotificationChannel();
            sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
            if (sensorManager != null) {
                stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
                accelerometerSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            }
            registerScreenReceiver();
        } catch (Throwable ignored) {}
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        boolean activityGranted =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACTIVITY_RECOGNITION)
                == PackageManager.PERMISSION_GRANTED;

        if (!activityGranted) {
            isRunning = false;
            stopSelf();
            return START_NOT_STICKY;
        }

        try {
            int currentSteps = getStoredStepsToday(this);
            Notification notification = buildNotification(currentSteps);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }

            isRunning = true;
            getPrefs().edit().putBoolean(KEY_BG_ENABLED, true).apply();
            registerStepListeners();
            return START_STICKY;
        } catch (Throwable t) {
            isRunning = false;
            stopSelf();
            return START_NOT_STICKY;
        }
    }

    private void registerStepListeners() {
        if (sensorManager == null) return;
        sensorManager.unregisterListener(this);

        boolean activityGranted =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.ACTIVITY_RECOGNITION)
                == PackageManager.PERMISSION_GRANTED;

        if (stepCounterSensor != null && activityGranted) {
            sensorManager.registerListener(this, stepCounterSensor, SensorManager.SENSOR_DELAY_UI);
        } else if (accelerometerSensor != null) {
            sensorManager.registerListener(this, accelerometerSensor, SensorManager.SENSOR_DELAY_GAME);
        }
    }

    private void registerScreenReceiver() {
        if (screenReceiver != null) return;
        screenReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null || intent.getAction() == null) return;
                long now = System.currentTimeMillis();
                if (Intent.ACTION_SCREEN_OFF.equals(intent.getAction())) {
                    getPrefs().edit().putLong(KEY_SCREEN_OFF_MS, now).apply();
                } else if (
                    Intent.ACTION_SCREEN_ON.equals(intent.getAction()) ||
                    Intent.ACTION_USER_PRESENT.equals(intent.getAction())
                ) {
                    long offMs = getPrefs().getLong(KEY_SCREEN_OFF_MS, 0L);
                    if (offMs > 0L) {
                        long durationMins = (now - offMs) / 60000L;
                        getPrefs().edit().remove(KEY_SCREEN_OFF_MS).apply();
                        if (durationMins >= 90 && durationMins <= 900) {
                            Calendar offCal = Calendar.getInstance();
                            offCal.setTimeInMillis(offMs);
                            int offHour = offCal.get(Calendar.HOUR_OF_DAY);
                            Calendar wakeCal = Calendar.getInstance();
                            wakeCal.setTimeInMillis(now);
                            int wakeHour = wakeCal.get(Calendar.HOUR_OF_DAY);

                            boolean isNightWindow = offHour >= 20 || offHour <= 5 || wakeHour <= 11;
                            if (isNightWindow) {
                                saveSleepEstimate(offMs, now, (int) durationMins);
                            }
                        }
                    }
                }
            }
        };
        try {
            IntentFilter filter = new IntentFilter();
            filter.addAction(Intent.ACTION_SCREEN_OFF);
            filter.addAction(Intent.ACTION_SCREEN_ON);
            filter.addAction(Intent.ACTION_USER_PRESENT);
            ContextCompat.registerReceiver(this, screenReceiver, filter, ContextCompat.RECEIVER_EXPORTED);
        } catch (Throwable ignored) {}
    }

    private void saveSleepEstimate(long startMs, long endMs, int durationMins) {
        try {
            String today = getTodayKey();
            String key = "sleep_estimate_" + today;
            SharedPreferences prefs = getPrefs();
            int existingDuration = 0;
            long earliestStart = startMs;
            String raw = prefs.getString(key, null);
            if (raw != null) {
                JSONObject prev = new JSONObject(raw);
                existingDuration = prev.optInt("durationMins", 0);
                earliestStart = Math.min(prev.optLong("startMs", startMs), startMs);
            }
            JSONObject obj = new JSONObject();
            obj.put("dateKey", today);
            obj.put("startMs", earliestStart);
            obj.put("endMs", endMs);
            obj.put("durationMins", Math.min(960, existingDuration + durationMins));
            obj.put("source", "screen_usage");
            prefs.edit().putString(key, obj.toString()).apply();
        } catch (Exception ignored) {}
    }

    private SharedPreferences getPrefs() {
        return getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static String getTodayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    public static int getStoredStepsToday(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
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

    public static String getHourlyStepsJson(Context context, String dateKey) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString("hourly_steps_" + dateKey, "{}");
    }

    public static String getSleepEstimateJson(Context context, String dateKey) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getString("sleep_estimate_" + dateKey, "");
    }

    private void incrementHourlyBucket(String dateKey, int deltaSteps) {
        if (deltaSteps <= 0) return;
        try {
            int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
            String hourKey = String.valueOf(hour);
            SharedPreferences prefs = getPrefs();
            String raw = prefs.getString("hourly_steps_" + dateKey, "{}");
            JSONObject map = new JSONObject(raw);
            int curr = map.optInt(hourKey, 0);
            map.put(hourKey, curr + deltaSteps);
            prefs.edit().putString("hourly_steps_" + dateKey, map.toString()).apply();
        } catch (Exception ignored) {}
    }

    private void updateNotification(int stepsToday) {
        try {
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, buildNotification(stepsToday));
            }
        } catch (Throwable ignored) {}
    }

    private Notification buildNotification(int stepsToday) {
        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
            : PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent pendingIntent = PendingIntent.getActivity(this, 0, launchIntent, flags);

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Aether Health · Step Tracking")
            .setContentText(String.format(Locale.US, "%,d steps measured today", stepsToday))
            .setSmallIcon(R.drawable.ic_stat_steps)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(pendingIntent)
            .build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Step Counter Service",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Keeps hardware step counting active when Aether Health is closed.");
            channel.setShowBadge(false);
            NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.sensor == null) return;

        if (event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            int hwTotal = Math.round(event.values[0]);
            String today = getTodayKey();
            SharedPreferences prefs = getPrefs();
            String savedDate = prefs.getString(KEY_DATE, "");
            int baseline = prefs.getInt(KEY_BASELINE, -1);
            int carryover = prefs.getInt(KEY_CARRYOVER, 0);
            int prevTodaySteps = prefs.getInt(KEY_TODAY_STEPS, 0);
            int lastHw = prefs.getInt(KEY_LAST_HW_STEPS, hwTotal);

            if (!today.equals(savedDate)) {
                baseline = hwTotal;
                carryover = 0;
                prevTodaySteps = 0;
            } else if (baseline < 0) {
                baseline = hwTotal;
            } else if (hwTotal < baseline || hwTotal < lastHw) {
                carryover = prevTodaySteps;
                baseline = hwTotal;
            }

            int nextTodaySteps = carryover + Math.max(0, hwTotal - baseline);
            int delta = Math.max(0, nextTodaySteps - prevTodaySteps);

            prefs.edit()
                .putString(KEY_DATE, today)
                .putInt(KEY_BASELINE, baseline)
                .putInt(KEY_CARRYOVER, carryover)
                .putInt(KEY_TODAY_STEPS, nextTodaySteps)
                .putInt(KEY_LAST_HW_STEPS, hwTotal)
                .apply();

            incrementHourlyBucket(today, delta);
            updateNotification(nextTodaySteps);
            emitBroadcast(nextTodaySteps, "hardware_step_counter");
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

                if (consecutivePeaks >= 2) {
                    String today = getTodayKey();
                    int current = getStoredStepsToday(this);
                    int next = current + 1;
                    getPrefs().edit().putString(KEY_DATE, today).putInt(KEY_TODAY_STEPS, next).apply();
                    incrementHourlyBucket(today, 1);
                    updateNotification(next);
                    emitBroadcast(next, "hardware_accelerometer");
                }
            }
        }
    }

    private void emitBroadcast(int stepsToday, String source) {
        try {
            Intent update = new Intent(ACTION_STEP_UPDATE);
            update.setPackage(getPackageName());
            update.putExtra(EXTRA_STEPS_TODAY, stepsToday);
            update.putExtra(EXTRA_SOURCE, source);
            sendBroadcast(update);
        } catch (Throwable ignored) {}
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    @Override
    public void onDestroy() {
        isRunning = false;
        try {
            if (sensorManager != null) {
                sensorManager.unregisterListener(this);
            }
            if (screenReceiver != null) {
                unregisterReceiver(screenReceiver);
                screenReceiver = null;
            }
        } catch (Throwable ignored) {}
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
