package com.aetherhealth.app;

import android.content.Context;
import android.content.pm.PackageManager;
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
import android.os.Build;
import android.os.OutcomeReceiver;
import androidx.annotation.RequiresApi;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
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
        boolean permHrv = hasPerm(context, "android.permission.health.READ_HEART_RATE_VARIABILITY");
        boolean permSpo2 = hasPerm(context, "android.permission.health.READ_OXYGEN_SATURATION");
        boolean permSleep = hasPerm(context, "android.permission.health.READ_SLEEP");
        boolean permSteps = hasPerm(context, "android.permission.health.READ_STEPS");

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

            int taskCount =
                (permHr ? 1 : 0) +
                (permHrv ? 1 : 0) +
                (permSpo2 ? 1 : 0) +
                (permSleep ? 1 : 0) +
                (permSteps ? 1 : 0);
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

            boolean hasAnyRecord =
                latestHr[0] != null ||
                latestHrv[0] != null ||
                latestSpo2[0] != null ||
                hcSleepMins[0] != null ||
                hcSteps[0] != null;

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
}
