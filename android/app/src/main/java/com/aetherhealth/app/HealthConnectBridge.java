package com.aetherhealth.app;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.InsertRecordsResponse;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ActiveCaloriesBurnedRecord;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord;
import android.health.connect.datatypes.HydrationRecord;
import android.health.connect.datatypes.Metadata;
import android.health.connect.datatypes.OxygenSaturationRecord;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.health.connect.datatypes.units.Mass;
import android.health.connect.datatypes.units.Volume;
import android.os.Build;
import android.os.OutcomeReceiver;
import androidx.annotation.RequiresApi;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;

@RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
public final class HealthConnectBridge {

    private static final String[] READ_PERMISSIONS = new String[] {
        "android.permission.health.READ_STEPS",
        "android.permission.health.READ_DISTANCE",
        "android.permission.health.READ_ACTIVE_CALORIES_BURNED",
        "android.permission.health.READ_SLEEP",
        "android.permission.health.READ_HEART_RATE",
        "android.permission.health.READ_RESTING_HEART_RATE",
        "android.permission.health.READ_HEART_RATE_VARIABILITY",
        "android.permission.health.READ_OXYGEN_SATURATION",
        "android.permission.health.READ_HYDRATION",
        "android.permission.health.READ_WEIGHT",
    };

    private static final String[] WRITE_PERMISSIONS = new String[] {
        "android.permission.health.WRITE_HYDRATION",
        "android.permission.health.WRITE_WEIGHT",
    };

    // Shared daemon executor prevents leaking thread pools across syncs.
    private static final ExecutorService HC_EXECUTOR = Executors.newFixedThreadPool(4, runnable -> {
        Thread thread = new Thread(runnable, "aether-hc-worker");
        thread.setDaemon(true);
        return thread;
    });

    private HealthConnectBridge() {}

    public static boolean isAvailable(Context context) {
        try {
            return context.getSystemService(HealthConnectManager.class) != null;
        } catch (Throwable t) {
            return false;
        }
    }

    private static boolean hasPerm(Context context, String perm) {
        try {
            return ContextCompat.checkSelfPermission(context, perm) == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    public static boolean hasAnyPermission(Context context) {
        for (String perm : READ_PERMISSIONS) {
            if (hasPerm(context, perm)) return true;
        }
        for (String perm : WRITE_PERMISSIONS) {
            if (hasPerm(context, perm)) return true;
        }
        return false;
    }

    private static JSONArray buildPermissionList(Context context, boolean granted) {
        JSONArray list = new JSONArray();
        for (String perm : READ_PERMISSIONS) {
            if (hasPerm(context, perm) == granted) list.put(perm);
        }
        for (String perm : WRITE_PERMISSIONS) {
            if (hasPerm(context, perm) == granted) list.put(perm);
        }
        return list;
    }

    private static String resolveAppLabel(Context context, String packageName) {
        if (packageName == null || packageName.isEmpty()) return null;
        try {
            PackageManager pm = context.getPackageManager();
            ApplicationInfo appInfo = pm.getApplicationInfo(packageName, 0);
            CharSequence label = pm.getApplicationLabel(appInfo);
            if (label != null && label.length() > 0) {
                return label.toString();
            }
        } catch (Throwable ignored) {}
        return null;
    }

    private static String pickDominantOrigin(Map<String, Double> totalsByOrigin) {
        String bestPkg = null;
        double bestVal = -1;
        for (Map.Entry<String, Double> entry : totalsByOrigin.entrySet()) {
            if (entry.getValue() > bestVal) {
                bestVal = entry.getValue();
                bestPkg = entry.getKey();
            }
        }
        return bestPkg;
    }

    private static long mergeSleepIntervalsMinutes(List<long[]> intervals) {
        if (intervals.isEmpty()) return 0L;
        Collections.sort(intervals, Comparator.comparingLong(a -> a[0]));
        long mergedStart = intervals.get(0)[0];
        long mergedEnd = intervals.get(0)[1];
        long totalMs = 0L;
        for (int i = 1; i < intervals.size(); i++) {
            long[] next = intervals.get(i);
            if (next[0] <= mergedEnd) {
                if (next[1] > mergedEnd) mergedEnd = next[1];
            } else {
                totalMs += Math.max(0L, mergedEnd - mergedStart);
                mergedStart = next[0];
                mergedEnd = next[1];
            }
        }
        totalMs += Math.max(0L, mergedEnd - mergedStart);
        return totalMs / 60_000L;
    }

    public static void readSummary(Context context, PluginCall call) {
        HealthConnectManager hc = context.getSystemService(HealthConnectManager.class);
        if (hc == null) {
            JSObject res = new JSObject();
            res.put("available", false);
            res.put("permissionGranted", false);
            res.put("connected", false);
            res.put("message", "Health Connect service is not available on this device.");
            call.resolve(res);
            return;
        }

        boolean permHr = hasPerm(context, "android.permission.health.READ_HEART_RATE");
        boolean permRestingHr = hasPerm(context, "android.permission.health.READ_RESTING_HEART_RATE");
        boolean permHrv = hasPerm(context, "android.permission.health.READ_HEART_RATE_VARIABILITY");
        boolean permSpo2 = hasPerm(context, "android.permission.health.READ_OXYGEN_SATURATION");
        boolean permSleep = hasPerm(context, "android.permission.health.READ_SLEEP");
        boolean permSteps = hasPerm(context, "android.permission.health.READ_STEPS");
        boolean permDist = hasPerm(context, "android.permission.health.READ_DISTANCE");
        boolean permCal = hasPerm(context, "android.permission.health.READ_ACTIVE_CALORIES_BURNED");
        boolean permHydration = hasPerm(context, "android.permission.health.READ_HYDRATION");
        boolean permWeight = hasPerm(context, "android.permission.health.READ_WEIGHT");

        JSONArray grantedList = buildPermissionList(context, true);
        JSONArray missingList = buildPermissionList(context, false);

        int taskCount =
            (permHr ? 1 : 0) +
            (permRestingHr ? 1 : 0) +
            (permHrv ? 1 : 0) +
            (permSpo2 ? 1 : 0) +
            (permSleep ? 1 : 0) +
            (permSteps ? 1 : 0) +
            (permDist ? 1 : 0) +
            (permCal ? 1 : 0) +
            (permHydration ? 1 : 0) +
            (permWeight ? 1 : 0);

        if (taskCount == 0) {
            JSObject res = new JSObject();
            res.put("available", true);
            res.put("connected", false);
            res.put("permissionGranted", grantedList.length() > 0);
            res.put("grantedPermissions", grantedList);
            res.put("missingPermissions", missingList);
            res.put("message", "Grant read permissions in Health Connect to sync wearable metrics.");
            call.resolve(res);
            return;
        }

        Instant end = Instant.now();
        // Use local start-of-day for daily totals so yesterday's steps/burn/hydration do not leak into today.
        Instant startOfToday = LocalDate.now(ZoneId.systemDefault())
            .atStartOfDay(ZoneId.systemDefault())
            .toInstant();
        Instant start24h = end.minus(24, ChronoUnit.HOURS);

        TimeInstantRangeFilter todayFilter = new TimeInstantRangeFilter.Builder()
            .setStartTime(startOfToday)
            .setEndTime(end)
            .build();
        TimeInstantRangeFilter vitalsFilter = new TimeInstantRangeFilter.Builder()
            .setStartTime(start24h)
            .setEndTime(end)
            .build();
        TimeInstantRangeFilter sleepFilter = new TimeInstantRangeFilter.Builder()
            .setStartTime(startOfToday.minus(12, ChronoUnit.HOURS))
            .setEndTime(end)
            .build();

        HC_EXECUTOR.execute(() -> {
            final Integer[] latestHr = { null };
            final Integer[] latestRestingHr = { null };
            final Integer[] latestHrv = { null };
            final Integer[] latestSpo2 = { null };
            final Integer[] hcSleepMins = { null };
            final Integer[] hcSteps = { null };
            final Double[] hcDistKm = { null };
            final Integer[] hcActiveKcal = { null };
            final Integer[] hcHydrationMl = { null };
            final Double[] hcWeightKg = { null };
            final String[] deviceOrigin = { null };
            final JSObject recordCounts = new JSObject();
            final JSONArray errors = new JSONArray();
            final Object lock = new Object();

            CountDownLatch latch = new CountDownLatch(taskCount);

            if (permHr) {
                ReadRecordsRequestUsingFilters<HeartRateRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(HeartRateRecord.class)
                        .setTimeRangeFilter(vitalsFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<HeartRateRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<HeartRateRecord> response) {
                        List<HeartRateRecord> records = response.getRecords();
                        Instant latestTime = null;
                        Integer bestBpm = null;
                        String bestPkg = null;
                        for (HeartRateRecord rec : records) {
                            String pkg = rec.getMetadata().getDataOrigin().getPackageName();
                            for (HeartRateRecord.HeartRateSample sample : rec.getSamples()) {
                                Instant t = sample.getTime();
                                if (latestTime == null || t.isAfter(latestTime)) {
                                    latestTime = t;
                                    bestBpm = (int) sample.getBeatsPerMinute();
                                    bestPkg = pkg;
                                }
                            }
                        }
                        synchronized (lock) {
                            recordCounts.put("heartRate", records.size());
                            if (bestBpm != null) {
                                latestHr[0] = bestBpm;
                                if (bestPkg != null) deviceOrigin[0] = bestPkg;
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Heart rate: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permRestingHr) {
                ReadRecordsRequestUsingFilters<RestingHeartRateRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(RestingHeartRateRecord.class)
                        .setTimeRangeFilter(vitalsFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<RestingHeartRateRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<RestingHeartRateRecord> response) {
                        List<RestingHeartRateRecord> records = response.getRecords();
                        RestingHeartRateRecord latest = null;
                        for (RestingHeartRateRecord rec : records) {
                            if (latest == null || rec.getTime().isAfter(latest.getTime())) {
                                latest = rec;
                            }
                        }
                        synchronized (lock) {
                            recordCounts.put("restingHeartRate", records.size());
                            if (latest != null) {
                                latestRestingHr[0] = (int) latest.getBeatsPerMinute();
                                if (deviceOrigin[0] == null) {
                                    deviceOrigin[0] = latest.getMetadata().getDataOrigin().getPackageName();
                                }
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Resting HR: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permHrv) {
                ReadRecordsRequestUsingFilters<HeartRateVariabilityRmssdRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(HeartRateVariabilityRmssdRecord.class)
                        .setTimeRangeFilter(vitalsFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<HeartRateVariabilityRmssdRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<HeartRateVariabilityRmssdRecord> response) {
                        List<HeartRateVariabilityRmssdRecord> records = response.getRecords();
                        HeartRateVariabilityRmssdRecord latest = null;
                        for (HeartRateVariabilityRmssdRecord rec : records) {
                            if (latest == null || rec.getTime().isAfter(latest.getTime())) {
                                latest = rec;
                            }
                        }
                        synchronized (lock) {
                            recordCounts.put("hrv", records.size());
                            if (latest != null) {
                                latestHrv[0] = (int) Math.round(latest.getHeartRateVariabilityMillis());
                                if (deviceOrigin[0] == null) {
                                    deviceOrigin[0] = latest.getMetadata().getDataOrigin().getPackageName();
                                }
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("HRV: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permSpo2) {
                ReadRecordsRequestUsingFilters<OxygenSaturationRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(OxygenSaturationRecord.class)
                        .setTimeRangeFilter(vitalsFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<OxygenSaturationRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<OxygenSaturationRecord> response) {
                        List<OxygenSaturationRecord> records = response.getRecords();
                        OxygenSaturationRecord latest = null;
                        for (OxygenSaturationRecord rec : records) {
                            if (latest == null || rec.getTime().isAfter(latest.getTime())) {
                                latest = rec;
                            }
                        }
                        synchronized (lock) {
                            recordCounts.put("spo2", records.size());
                            if (latest != null) {
                                latestSpo2[0] = (int) Math.round(latest.getPercentage().getValue());
                                if (deviceOrigin[0] == null) {
                                    deviceOrigin[0] = latest.getMetadata().getDataOrigin().getPackageName();
                                }
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("SpO2: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permSleep) {
                ReadRecordsRequestUsingFilters<SleepSessionRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class)
                        .setTimeRangeFilter(sleepFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<SleepSessionRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<SleepSessionRecord> response) {
                        List<SleepSessionRecord> records = response.getRecords();
                        List<long[]> intervals = new ArrayList<>();
                        String sleepPkg = null;
                        for (SleepSessionRecord rec : records) {
                            // Only count sessions ending today so yesterday's sleep does not double-count.
                            if (!rec.getEndTime().isBefore(startOfToday)) {
                                intervals.add(new long[] {
                                    rec.getStartTime().toEpochMilli(),
                                    rec.getEndTime().toEpochMilli(),
                                });
                                if (sleepPkg == null) {
                                    sleepPkg = rec.getMetadata().getDataOrigin().getPackageName();
                                }
                            }
                        }
                        long totalMins = mergeSleepIntervalsMinutes(intervals);
                        synchronized (lock) {
                            recordCounts.put("sleep", intervals.size());
                            if (totalMins > 0) {
                                hcSleepMins[0] = (int) Math.min(960L, totalMins);
                                if (deviceOrigin[0] == null && sleepPkg != null) {
                                    deviceOrigin[0] = sleepPkg;
                                }
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Sleep: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permSteps) {
                ReadRecordsRequestUsingFilters<StepsRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(StepsRecord.class)
                        .setTimeRangeFilter(todayFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<StepsRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<StepsRecord> response) {
                        List<StepsRecord> records = response.getRecords();
                        // Group by source package to avoid double-counting phone + watch entries.
                        Map<String, Double> byOrigin = new HashMap<>();
                        for (StepsRecord rec : records) {
                            String pkg = rec.getMetadata().getDataOrigin().getPackageName();
                            byOrigin.put(pkg, byOrigin.getOrDefault(pkg, 0.0) + rec.getCount());
                        }
                        String dominant = pickDominantOrigin(byOrigin);
                        double totalSteps = dominant != null ? byOrigin.getOrDefault(dominant, 0.0) : 0.0;
                        synchronized (lock) {
                            recordCounts.put("steps", records.size());
                            if (totalSteps > 0) {
                                hcSteps[0] = (int) Math.round(totalSteps);
                                if (deviceOrigin[0] == null && dominant != null) {
                                    deviceOrigin[0] = dominant;
                                }
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Steps: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permDist) {
                ReadRecordsRequestUsingFilters<DistanceRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(DistanceRecord.class)
                        .setTimeRangeFilter(todayFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<DistanceRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<DistanceRecord> response) {
                        List<DistanceRecord> records = response.getRecords();
                        Map<String, Double> byOrigin = new HashMap<>();
                        for (DistanceRecord rec : records) {
                            String pkg = rec.getMetadata().getDataOrigin().getPackageName();
                            byOrigin.put(pkg, byOrigin.getOrDefault(pkg, 0.0) + rec.getDistance().getInMeters());
                        }
                        String dominant = pickDominantOrigin(byOrigin);
                        double meters = dominant != null ? byOrigin.getOrDefault(dominant, 0.0) : 0.0;
                        synchronized (lock) {
                            recordCounts.put("distance", records.size());
                            if (meters > 0) {
                                hcDistKm[0] = Math.round((meters / 1000.0) * 100.0) / 100.0;
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Distance: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permCal) {
                ReadRecordsRequestUsingFilters<ActiveCaloriesBurnedRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(ActiveCaloriesBurnedRecord.class)
                        .setTimeRangeFilter(todayFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<ActiveCaloriesBurnedRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<ActiveCaloriesBurnedRecord> response) {
                        List<ActiveCaloriesBurnedRecord> records = response.getRecords();
                        Map<String, Double> byOrigin = new HashMap<>();
                        for (ActiveCaloriesBurnedRecord rec : records) {
                            String pkg = rec.getMetadata().getDataOrigin().getPackageName();
                            byOrigin.put(pkg, byOrigin.getOrDefault(pkg, 0.0) + (rec.getEnergy().getInCalories() / 1000.0));
                        }
                        String dominant = pickDominantOrigin(byOrigin);
                        double kcal = dominant != null ? byOrigin.getOrDefault(dominant, 0.0) : 0.0;
                        synchronized (lock) {
                            recordCounts.put("activeCalories", records.size());
                            if (kcal > 0) {
                                hcActiveKcal[0] = (int) Math.round(kcal);
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Active burn: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permHydration) {
                ReadRecordsRequestUsingFilters<HydrationRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(HydrationRecord.class)
                        .setTimeRangeFilter(todayFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<HydrationRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<HydrationRecord> response) {
                        List<HydrationRecord> records = response.getRecords();
                        double totalMl = 0.0;
                        for (HydrationRecord rec : records) {
                            totalMl += rec.getVolume().getInLiters() * 1000.0;
                        }
                        synchronized (lock) {
                            recordCounts.put("hydration", records.size());
                            if (totalMl > 0) {
                                hcHydrationMl[0] = (int) Math.round(totalMl);
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Hydration: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            if (permWeight) {
                TimeInstantRangeFilter weightFilter = new TimeInstantRangeFilter.Builder()
                    .setStartTime(end.minus(30, ChronoUnit.DAYS))
                    .setEndTime(end)
                    .build();
                ReadRecordsRequestUsingFilters<WeightRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(WeightRecord.class)
                        .setTimeRangeFilter(weightFilter)
                        .build();
                hc.readRecords(req, HC_EXECUTOR, new OutcomeReceiver<ReadRecordsResponse<WeightRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<WeightRecord> response) {
                        List<WeightRecord> records = response.getRecords();
                        WeightRecord latest = null;
                        for (WeightRecord rec : records) {
                            if (latest == null || rec.getTime().isAfter(latest.getTime())) {
                                latest = rec;
                            }
                        }
                        synchronized (lock) {
                            recordCounts.put("weight", records.size());
                            if (latest != null) {
                                hcWeightKg[0] = Math.round((latest.getWeight().getInGrams() / 1000.0) * 10.0) / 10.0;
                            }
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        synchronized (lock) {
                            errors.put("Weight: " + (e.getMessage() != null ? e.getMessage() : "read error"));
                        }
                        latch.countDown();
                    }
                });
            }

            boolean completed = false;
            try {
                completed = latch.await(6, TimeUnit.SECONDS);
            } catch (InterruptedException ignored) {}

            synchronized (lock) {
                boolean hasAnyRecord =
                    latestHr[0] != null ||
                    latestRestingHr[0] != null ||
                    latestHrv[0] != null ||
                    latestSpo2[0] != null ||
                    hcSleepMins[0] != null ||
                    hcSteps[0] != null ||
                    hcDistKm[0] != null ||
                    hcActiveKcal[0] != null ||
                    hcHydrationMl[0] != null ||
                    hcWeightKg[0] != null;

                JSObject res = new JSObject();
                res.put("available", true);
                res.put("permissionGranted", true);
                res.put("connected", hasAnyRecord);
                res.put("grantedPermissions", grantedList);
                res.put("missingPermissions", missingList);
                res.put("recordCounts", recordCounts);
                res.put("lastUpdatedAt", end.toString());
                if (errors.length() > 0) {
                    res.put("errors", errors);
                }
                if (latestHr[0] != null) res.put("heartRateBpm", latestHr[0]);
                if (latestRestingHr[0] != null) res.put("restingHeartRateBpm", latestRestingHr[0]);
                if (latestHrv[0] != null) res.put("hrvMs", latestHrv[0]);
                if (latestSpo2[0] != null) res.put("spo2Pct", latestSpo2[0]);
                if (hcSleepMins[0] != null) res.put("sleepMins", hcSleepMins[0]);
                if (hcSteps[0] != null) res.put("stepsCount", hcSteps[0]);
                if (hcDistKm[0] != null) res.put("distanceKm", hcDistKm[0]);
                if (hcActiveKcal[0] != null) res.put("activeCaloriesKcal", hcActiveKcal[0]);
                if (hcHydrationMl[0] != null) res.put("hydrationMl", hcHydrationMl[0]);
                if (hcWeightKg[0] != null) res.put("weightKg", hcWeightKg[0]);
                if (deviceOrigin[0] != null) {
                    res.put("sourcePackage", deviceOrigin[0]);
                    String label = resolveAppLabel(context, deviceOrigin[0]);
                    if (label != null) res.put("sourceAppName", label);
                }
                if (!completed) {
                    res.put("message", "Partial sync completed before timeout. Try syncing again.");
                } else if (!hasAnyRecord) {
                    res.put("message", "Connected, but no recent records were found for today.");
                }
                call.resolve(res);
            }
        });
    }

    public static void writeHydration(Context context, double ml, PluginCall call) {
        try {
            if (ml <= 0 || ml > 5000) {
                JSObject res = new JSObject();
                res.put("written", false);
                res.put("error", "Hydration amount out of valid range.");
                call.resolve(res);
                return;
            }
            HealthConnectManager hc = context.getSystemService(HealthConnectManager.class);
            if (hc == null || !hasPerm(context, "android.permission.health.WRITE_HYDRATION")) {
                JSObject res = new JSObject();
                res.put("written", false);
                res.put("error", "Hydration write permission not granted.");
                call.resolve(res);
                return;
            }
            Instant now = Instant.now();
            Metadata meta = new Metadata.Builder().build();
            HydrationRecord record = new HydrationRecord.Builder(
                meta,
                now.minus(1, ChronoUnit.MINUTES),
                now,
                Volume.fromLiters(ml / 1000.0)
            ).build();
            hc.insertRecords(
                Collections.<android.health.connect.datatypes.Record>singletonList(record),
                HC_EXECUTOR,
                new OutcomeReceiver<InsertRecordsResponse, HealthConnectException>() {
                    @Override
                    public void onResult(InsertRecordsResponse response) {
                        JSObject res = new JSObject();
                        res.put("written", true);
                        call.resolve(res);
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        JSObject res = new JSObject();
                        res.put("written", false);
                        res.put("error", e.getMessage() != null ? e.getMessage() : "Insert failed");
                        call.resolve(res);
                    }
                }
            );
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("written", false);
            res.put("error", "Unable to write hydration record.");
            call.resolve(res);
        }
    }

    public static void writeWeight(Context context, double weightKg, PluginCall call) {
        try {
            if (weightKg < 25 || weightKg > 280) {
                JSObject res = new JSObject();
                res.put("written", false);
                res.put("error", "Weight value out of valid range.");
                call.resolve(res);
                return;
            }
            HealthConnectManager hc = context.getSystemService(HealthConnectManager.class);
            if (hc == null || !hasPerm(context, "android.permission.health.WRITE_WEIGHT")) {
                JSObject res = new JSObject();
                res.put("written", false);
                res.put("error", "Weight write permission not granted.");
                call.resolve(res);
                return;
            }
            Metadata meta = new Metadata.Builder().build();
            WeightRecord record = new WeightRecord.Builder(
                meta,
                Instant.now(),
                Mass.fromGrams(weightKg * 1000.0)
            ).build();
            hc.insertRecords(
                Collections.<android.health.connect.datatypes.Record>singletonList(record),
                HC_EXECUTOR,
                new OutcomeReceiver<InsertRecordsResponse, HealthConnectException>() {
                    @Override
                    public void onResult(InsertRecordsResponse response) {
                        JSObject res = new JSObject();
                        res.put("written", true);
                        call.resolve(res);
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        JSObject res = new JSObject();
                        res.put("written", false);
                        res.put("error", e.getMessage() != null ? e.getMessage() : "Insert failed");
                        call.resolve(res);
                    }
                }
            );
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("written", false);
            res.put("error", "Unable to write weight record.");
            call.resolve(res);
        }
    }
}
