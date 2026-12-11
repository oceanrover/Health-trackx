package com.aetherhealth.app;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialCustomException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "GoogleAuthNative")
public class GoogleAuthPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean signInBusy = new AtomicBoolean(false);
    private volatile CancellationSignal activeCancellationSignal = null;

    @PluginMethod
    public void signIn(PluginCall call) {
        String rawClientId = call.getString("serverClientId");
        if (rawClientId == null || rawClientId.trim().isEmpty()) {
            call.reject("Missing Google OAuth serverClientId.");
            return;
        }
        final String serverClientId = rawClientId.trim();

        Activity activity = getActivity();
        if (activity == null || activity.isFinishing()) {
            call.reject("Android activity unavailable for Google Sign-In.");
            return;
        }

        if (!signInBusy.compareAndSet(false, true)) {
            JSObject res = new JSObject();
            res.put("cancelled", true);
            res.put("inProgress", true);
            call.resolve(res);
            return;
        }

        final long primaryStartMs = System.currentTimeMillis();
        final CredentialManager credentialManager = CredentialManager.create(activity);

        GetSignInWithGoogleOption signInOption =
            new GetSignInWithGoogleOption.Builder(serverClientId).build();
        GetCredentialRequest primaryRequest = new GetCredentialRequest.Builder()
            .addCredentialOption(signInOption)
            .build();

        runCredentialRequest(
            activity,
            credentialManager,
            primaryRequest,
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse result) {
                    signInBusy.set(false);
                    activeCancellationSignal = null;
                    handleCredentialResult(result.getCredential(), call);
                }

                @Override
                public void onError(GetCredentialException e) {
                    final long primaryElapsedMs = System.currentTimeMillis() - primaryStartMs;
                    final boolean primaryInstantAbort =
                        (e instanceof GetCredentialCancellationException && primaryElapsedMs < 1800L);
                    boolean shouldTryGoogleIdFallback =
                        e instanceof NoCredentialException ||
                        e instanceof GetCredentialCustomException ||
                        primaryInstantAbort;

                    if (!shouldTryGoogleIdFallback) {
                        signInBusy.set(false);
                        activeCancellationSignal = null;
                        reportCredentialError(activity, e, primaryElapsedMs, primaryInstantAbort, call);
                        return;
                    }

                    // Fallback to GetGoogleIdOption bottom sheet when explicit SiWG dialog aborts immediately
                    final long fallbackStartMs = System.currentTimeMillis();
                    GetGoogleIdOption fallbackOption = new GetGoogleIdOption.Builder()
                        .setFilterByAuthorizedAccounts(false)
                        .setServerClientId(serverClientId)
                        .setAutoSelectEnabled(false)
                        .build();
                    GetCredentialRequest fallbackRequest = new GetCredentialRequest.Builder()
                        .addCredentialOption(fallbackOption)
                        .build();

                    runCredentialRequest(
                        activity,
                        credentialManager,
                        fallbackRequest,
                        new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                            @Override
                            public void onResult(GetCredentialResponse fallbackResult) {
                                signInBusy.set(false);
                                activeCancellationSignal = null;
                                handleCredentialResult(fallbackResult.getCredential(), call);
                            }

                            @Override
                            public void onError(GetCredentialException fallbackErr) {
                                signInBusy.set(false);
                                activeCancellationSignal = null;
                                long fallbackElapsedMs = System.currentTimeMillis() - fallbackStartMs;
                                boolean instantAbort =
                                    (fallbackErr instanceof GetCredentialCancellationException) &&
                                    (primaryInstantAbort || fallbackElapsedMs < 1800L);
                                reportCredentialError(
                                    activity,
                                    fallbackErr,
                                    fallbackElapsedMs,
                                    instantAbort,
                                    call
                                );
                            }
                        }
                    );
                }
            }
        );
    }

    private void runCredentialRequest(
        Activity activity,
        CredentialManager credentialManager,
        GetCredentialRequest request,
        CredentialManagerCallback<GetCredentialResponse, GetCredentialException> callback
    ) {
        try {
            CancellationSignal signal = new CancellationSignal();
            activeCancellationSignal = signal;
            activity.runOnUiThread(() -> {
                if (activity.isFinishing()) {
                    signInBusy.set(false);
                    return;
                }
                credentialManager.getCredentialAsync(
                    activity,
                    request,
                    signal,
                    executor,
                    callback
                );
            });
        } catch (Throwable t) {
            signInBusy.set(false);
            activeCancellationSignal = null;
            callback.onError(
                new GetCredentialCustomException(
                    "CREDENTIAL_LAUNCH_FAILED",
                    t.getMessage() != null ? t.getMessage() : "Unable to start Google Sign-In."
                )
            );
        }
    }

    private void reportCredentialError(
        Activity activity,
        GetCredentialException e,
        long elapsedMs,
        boolean instantAbortFlag,
        PluginCall call
    ) {
        String errorDetail = e.getErrorMessage() != null
            ? e.getErrorMessage().toString()
            : (e.getMessage() != null ? e.getMessage() : "");
        String appSha1 = getAppSigningSha1(activity);

        if (e instanceof GetCredentialCancellationException) {
            boolean instantAbort = instantAbortFlag || elapsedMs < 1800L;
            JSObject res = new JSObject();
            res.put("cancelled", true);
            res.put("instantAbort", instantAbort);
            res.put("elapsedMs", elapsedMs);
            if (!errorDetail.isEmpty()) {
                res.put("detail", errorDetail);
            }
            if (appSha1 != null) {
                res.put("sha1", appSha1);
            }
            call.resolve(res);
            return;
        }

        if (e instanceof NoCredentialException) {
            String sha1Hint = appSha1 != null ? " (APK SHA-1: " + appSha1 + ")" : "";
            call.reject(
                "No Google account credential available. Sign in to a Google account on your phone and verify com.aetherhealth.app SHA-1 is registered in Firebase" +
                sha1Hint +
                ".",
                "NO_CREDENTIAL",
                e
            );
            return;
        }

        if (e instanceof GetCredentialProviderConfigurationException) {
            call.reject(
                "Google Sign-In provider is unavailable or Google Play Services needs updating on this device.",
                "PROVIDER_CONFIG",
                e
            );
            return;
        }

        String msg = !errorDetail.isEmpty() ? errorDetail : "Google Sign-In failed on Android.";
        if (appSha1 != null && !msg.contains(appSha1)) {
            msg = msg + " (APK SHA-1: " + appSha1 + ")";
        }
        call.reject(msg, "CREDENTIAL_ERROR", e);
    }

    private void handleCredentialResult(Credential credential, PluginCall call) {
        if (!(credential instanceof CustomCredential)) {
            call.reject("Unsupported credential type returned by Google.");
            return;
        }

        CustomCredential customCredential = (CustomCredential) credential;
        if (!GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(customCredential.getType())) {
            call.reject("Unexpected credential type: " + customCredential.getType());
            return;
        }

        try {
            GoogleIdTokenCredential googleCred = GoogleIdTokenCredential.createFrom(customCredential.getData());
            JSObject res = new JSObject();
            res.put("cancelled", false);
            res.put("idToken", googleCred.getIdToken());
            res.put("id", googleCred.getId());
            if (googleCred.getDisplayName() != null) {
                res.put("displayName", googleCred.getDisplayName());
            }
            Uri photo = googleCred.getProfilePictureUri();
            if (photo != null) {
                res.put("photoUrl", photo.toString());
            }
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Invalid Google ID token received.", "TOKEN_PARSE_ERROR", e);
        }
    }

    @PluginMethod
    public void getAppSignatureInfo(PluginCall call) {
        Activity activity = getActivity();
        JSObject res = new JSObject();
        if (activity == null) {
            res.put("packageName", "com.aetherhealth.app");
            res.put("sha1", (String) null);
            call.resolve(res);
            return;
        }
        res.put("packageName", activity.getPackageName());
        String sha1 = getAppSigningSha1(activity);
        if (sha1 != null) {
            res.put("sha1", sha1);
        }
        call.resolve(res);
    }

    private String getAppSigningSha1(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            String pkg = context.getPackageName();
            Signature[] signatures = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(pkg, PackageManager.GET_SIGNING_CERTIFICATES);
                SigningInfo signingInfo = info.signingInfo;
                if (signingInfo != null) {
                    signatures = signingInfo.hasMultipleSigners()
                        ? signingInfo.getApkContentsSigners()
                        : signingInfo.getSigningCertificateHistory();
                }
            } else {
                @SuppressWarnings("deprecation")
                PackageInfo info = pm.getPackageInfo(pkg, PackageManager.GET_SIGNATURES);
                signatures = info.signatures;
            }
            if (signatures == null || signatures.length == 0) {
                return null;
            }
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            byte[] digest = md.digest(signatures[0].toByteArray());
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < digest.length; i++) {
                if (i > 0) sb.append(':');
                sb.append(String.format(Locale.ROOT, "%02X", digest[i]));
            }
            return sb.toString();
        } catch (Throwable ignored) {
            return null;
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        try {
            CredentialManager credentialManager = CredentialManager.create(activity);
            credentialManager.clearCredentialStateAsync(
                new ClearCredentialStateRequest(),
                null,
                executor,
                new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override
                    public void onResult(Void result) {
                        call.resolve();
                    }

                    @Override
                    public void onError(ClearCredentialException e) {
                        call.resolve();
                    }
                }
            );
        } catch (Throwable ignored) {
            call.resolve();
        }
    }

    @Override
    protected void handleOnDestroy() {
        CancellationSignal signal = activeCancellationSignal;
        if (signal != null) {
            signal.cancel();
            activeCancellationSignal = null;
        }
        signInBusy.set(false);
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
