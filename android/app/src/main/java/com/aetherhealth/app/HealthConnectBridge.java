package com.aetherhealth.app;

import android.content.Context;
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
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

@RequiresApi(api = Build.VERSION_CODES.UPSIDE_DOWN_CAKE)
public final class HealthConnectBridge {

    private HealthConnectBridge() {}

    public static boolean isAvailable(Context context) {
        try {
            return context.getSystemService(HealthConnectManager.class) != null;
        } catch (Throwable t) {
            return false;
        }
    }

    private static boolean hasPerm(Context context, String perm) {
        return ContextCompat.checkSelfPermission(context, perm) == PackageManager.PERMISSION_GRANTED;
    }

    public static void readSummary(Context context, PluginCall call) {
        HealthConnectManager hc = context.getSystemService(HealthConnectManager.class);
        if (hc == null) {
            JSObject res = new JSObject();
            res.put("available", false);
            res.put("connected", false);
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
        boolean permWeight = hasPerm(context, "android.permission.health.READ_WEIGHT");

        int taskCount =
            (permHr ? 1 : 0) +
            (permRestingHr ? 1 : 0) +
            (permHrv ? 1 : 0) +
            (permSpo2 ? 1 : 0) +
            (permSleep ? 1 : 0) +
            (permSteps ? 1 : 0) +
            (permDist ? 1 : 0) +
            (permCal ? 1 : 0) +
            (permWeight ? 1 : 0);

        if (taskCount == 0) {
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
            final Integer[] latestRestingHr = { null };
            final Integer[] latestHrv = { null };
            final Integer[] latestSpo2 = { null };
            final Integer[] hcSleepMins = { null };
            final Integer[] hcSteps = { null };
            final Double[] hcDistKm = { null };
            final Integer[] hcActiveKcal = { null };
            final Double[] hcWeightKg = { null };
            final String[] deviceOrigin = { null };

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
                                HeartRateRecord.HeartRateSample sample =
                                    last.getSamples().get(last.getSamples().size() - 1);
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

            if (permRestingHr) {
                ReadRecordsRequestUsingFilters<RestingHeartRateRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(RestingHeartRateRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<RestingHeartRateRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<RestingHeartRateRecord> response) {
                        List<RestingHeartRateRecord> records = response.getRecords();
                        if (!records.isEmpty()) {
                            RestingHeartRateRecord last = records.get(records.size() - 1);
                            latestRestingHr[0] = (int) last.getBeatsPerMinute();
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

            if (permDist) {
                ReadRecordsRequestUsingFilters<DistanceRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(DistanceRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<DistanceRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<DistanceRecord> response) {
                        double meters = 0;
                        for (DistanceRecord rec : response.getRecords()) {
                            meters += rec.getDistance().getInMeters();
                        }
                        if (meters > 0) {
                            hcDistKm[0] = Math.round((meters / 1000.0) * 100.0) / 100.0;
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
                        latch.countDown();
                    }
                });
            }

            if (permCal) {
                ReadRecordsRequestUsingFilters<ActiveCaloriesBurnedRecord> req =
                    new ReadRecordsRequestUsingFilters.Builder<>(ActiveCaloriesBurnedRecord.class)
                        .setTimeRangeFilter(filter)
                        .build();
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<ActiveCaloriesBurnedRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<ActiveCaloriesBurnedRecord> response) {
                        double kcal = 0;
                        for (ActiveCaloriesBurnedRecord rec : response.getRecords()) {
                            kcal += rec.getEnergy().getInCalories() / 1000.0;
                        }
                        if (kcal > 0) {
                            hcActiveKcal[0] = (int) Math.round(kcal);
                        }
                        latch.countDown();
                    }

                    @Override
                    public void onError(HealthConnectException e) {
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
                hc.readRecords(req, executor, new OutcomeReceiver<ReadRecordsResponse<WeightRecord>, HealthConnectException>() {
                    @Override
                    public void onResult(ReadRecordsResponse<WeightRecord> response) {
                        List<WeightRecord> records = response.getRecords();
                        if (!records.isEmpty()) {
                            WeightRecord last = records.get(records.size() - 1);
                            hcWeightKg[0] = Math.round((last.getWeight().getInGrams() / 1000.0) * 10.0) / 10.0;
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

            boolean hasAnyRecord =
                latestHr[0] != null ||
                latestRestingHr[0] != null ||
                latestHrv[0] != null ||
                latestSpo2[0] != null ||
                hcSleepMins[0] != null ||
                hcSteps[0] != null ||
                hcDistKm[0] != null ||
                hcActiveKcal[0] != null ||
                hcWeightKg[0] != null;

            JSObject res = new JSObject();
            res.put("available", true);
            res.put("permissionGranted", true);
            res.put("connected", hasAnyRecord);
            if (latestHr[0] != null) res.put("heartRateBpm", latestHr[0]);
            if (latestRestingHr[0] != null) res.put("restingHeartRateBpm", latestRestingHr[0]);
            if (latestHrv[0] != null) res.put("hrvMs", latestHrv[0]);
            if (latestSpo2[0] != null) res.put("spo2Pct", latestSpo2[0]);
            if (hcSleepMins[0] != null) res.put("sleepMins", hcSleepMins[0]);
            if (hcSteps[0] != null) res.put("stepsCount", hcSteps[0]);
            if (hcDistKm[0] != null) res.put("distanceKm", hcDistKm[0]);
            if (hcActiveKcal[0] != null) res.put("activeCaloriesKcal", hcActiveKcal[0]);
            if (hcWeightKg[0] != null) res.put("weightKg", hcWeightKg[0]);
            if (deviceOrigin[0] != null) res.put("sourcePackage", deviceOrigin[0]);
            call.resolve(res);
        });
    }

    public static void writeHydration(Context context, double ml, PluginCall call) {
        try {
            HealthConnectManager hc = context.getSystemService(HealthConnectManager.class);
            if (hc == null || !hasPerm(context, "android.permission.health.WRITE_HYDRATION")) {
                JSObject res = new JSObject();
                res.put("written", false);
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
            Executor executor = Executors.newSingleThreadExecutor();
            hc.insertRecords(
                Collections.<android.health.connect.datatypes.Record>singletonList(record),
                executor,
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
                        call.resolve(res);
                    }
                }
            );
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("written", false);
            call.resolve(res);
        }
    }

    public static void writeWeight(Context context, double weightKg, PluginCall call) {
        try {
            HealthConnectManager hc = context.getSystemService(HealthConnectManager.class);
            if (hc == null || !hasPerm(context, "android.permission.health.WRITE_WEIGHT")) {
                JSObject res = new JSObject();
                res.put("written", false);
                call.resolve(res);
                return;
            }
            Metadata meta = new Metadata.Builder().build();
            WeightRecord record = new WeightRecord.Builder(
                meta,
                Instant.now(),
                Mass.fromGrams(weightKg * 1000.0)
            ).build();
            Executor executor = Executors.newSingleThreadExecutor();
            hc.insertRecords(
                Collections.<android.health.connect.datatypes.Record>singletonList(record),
                executor,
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
                        call.resolve(res);
                    }
                }
            );
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("written", false);
            call.resolve(res);
        }
    }
}
