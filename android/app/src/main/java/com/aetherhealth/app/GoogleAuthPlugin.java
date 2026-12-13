package com.aetherhealth.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import androidx.activity.result.ActivityResult;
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
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.tasks.Task;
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

    private static final long INSTANT_ABORT_THRESHOLD_MS = 550L;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean signInBusy = new AtomicBoolean(false);
    private volatile CancellationSignal activeCancellationSignal = null;
    private volatile String lastServerClientId = null;

    @PluginMethod
    public void signIn(PluginCall call) {
        String rawClientId = call.getString("serverClientId");
        if (rawClientId == null || rawClientId.trim().isEmpty()) {
            call.reject("Missing Google OAuth serverClientId.");
            return;
        }
        final String serverClientId = rawClientId.trim();
        lastServerClientId = serverClientId;

        Activity activity = getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
            call.reject("Android activity unavailable for Google Sign-In.");
            return;
        }

        int playStatus = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(activity);
        if (playStatus == ConnectionResult.SERVICE_MISSING || playStatus == ConnectionResult.SERVICE_DISABLED) {
            call.reject(
                "Google Play Services is missing or disabled on this device, which is required for Google Sign-In.",
                "PROVIDER_CONFIG"
            );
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
                        (e instanceof GetCredentialCancellationException && primaryElapsedMs < INSTANT_ABORT_THRESHOLD_MS);

                    // If user deliberately dismissed the Sign-In UI after seeing it, resolve cancelled immediately
                    if (e instanceof GetCredentialCancellationException && !primaryInstantAbort) {
                        signInBusy.set(false);
                        activeCancellationSignal = null;
                        resolveCancelled(call, primaryElapsedMs, false, e);
                        return;
                    }

                    // Fallback 1: GetGoogleIdOption Credential Manager sheet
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
                                activeCancellationSignal = null;
                                long fallbackElapsedMs = System.currentTimeMillis() - fallbackStartMs;
                                boolean fallbackInstantAbort =
                                    (fallbackErr instanceof GetCredentialCancellationException) &&
                                    (primaryInstantAbort || fallbackElapsedMs < INSTANT_ABORT_THRESHOLD_MS);

                                if (fallbackErr instanceof GetCredentialCancellationException && !fallbackInstantAbort) {
                                    signInBusy.set(false);
                                    resolveCancelled(call, fallbackElapsedMs, false, fallbackErr);
                                    return;
                                }

                                // Fallback 2: Classic Google Play Services account picker (works on MIUI/HyperOS & when Credential Manager provider is disabled)
                                launchLegacyGoogleSignIn(activity, serverClientId, fallbackErr, call);
                            }
                        }
                    );
                }
            }
        );
    }

    private void launchLegacyGoogleSignIn(
        Activity activity,
        String serverClientId,
        GetCredentialException priorError,
        PluginCall call
    ) {
        if (activity.isFinishing() || activity.isDestroyed()) {
            signInBusy.set(false);
            reportCredentialError(activity, priorError, 0L, true, call);
            return;
        }

        try {
            GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(serverClientId)
                .requestEmail()
                .requestProfile()
                .build();
            GoogleSignInClient legacyClient = GoogleSignIn.getClient(activity, gso);
            legacyClient.signOut().addOnCompleteListener(activity, ignored -> {
                activity.runOnUiThread(() -> {
                    if (activity.isFinishing() || activity.isDestroyed()) {
                        signInBusy.set(false);
                        call.reject("Android activity closed before Google Sign-In completed.");
                        return;
                    }
                    try {
                        Intent signInIntent = legacyClient.getSignInIntent();
                        startActivityForResult(call, signInIntent, "handleLegacySignInResult");
                    } catch (Throwable launchErr) {
                        signInBusy.set(false);
                        reportCredentialError(activity, priorError, 0L, true, call);
                    }
                });
            });
        } catch (Throwable t) {
            signInBusy.set(false);
            reportCredentialError(activity, priorError, 0L, true, call);
        }
    }

    @ActivityCallback
    private void handleLegacySignInResult(PluginCall call, ActivityResult result) {
        signInBusy.set(false);
        activeCancellationSignal = null;
        if (call == null) {
            return;
        }

        Activity activity = getActivity();
        String appSha1 = activity != null ? getAppSigningSha1(activity) : null;
        Intent data = result != null ? result.getData() : null;

        if (data == null && (result == null || result.getResultCode() == Activity.RESULT_CANCELED)) {
            JSObject res = new JSObject();
            res.put("cancelled", true);
            res.put("instantAbort", false);
            if (appSha1 != null) res.put("sha1", appSha1);
            call.resolve(res);
            return;
        }

        try {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
            GoogleSignInAccount account = task.getResult(ApiException.class);
            if (account == null || account.getIdToken() == null || account.getIdToken().isEmpty()) {
                call.reject(
                    "Google account selected, but no ID token was returned. Verify your Web OAuth Client ID and SHA-1 in Firebase Console" +
                    (appSha1 != null ? " (APK SHA-1: " + appSha1 + ")" : "") +
                    ".",
                    "TOKEN_PARSE_ERROR"
                );
                return;
            }

            JSObject res = new JSObject();
            res.put("cancelled", false);
            res.put("idToken", account.getIdToken());
            if (account.getEmail() != null) res.put("id", account.getEmail());
            if (account.getDisplayName() != null) res.put("displayName", account.getDisplayName());
            Uri photo = account.getPhotoUrl();
            if (photo != null) res.put("photoUrl", photo.toString());
            call.resolve(res);
        } catch (ApiException apiEx) {
            int code = apiEx.getStatusCode();
            if (code == GoogleSignInStatusCodes.SIGN_IN_CANCELLED || code == CommonStatusCodes.CANCELED) {
                JSObject res = new JSObject();
                res.put("cancelled", true);
                res.put("instantAbort", false);
                if (appSha1 != null) res.put("sha1", appSha1);
                call.resolve(res);
                return;
            }
            if (code == CommonStatusCodes.DEVELOPER_ERROR) {
                call.reject(
                    "Developer Error (10): package com.aetherhealth.app and its signing SHA-1 are not registered in Firebase Console for this project" +
                    (appSha1 != null ? " (APK SHA-1: " + appSha1 + ")" : "") +
                    ".",
                    "DEVELOPER_ERROR",
                    apiEx
                );
                return;
            }
            if (code == GoogleSignInStatusCodes.SIGN_IN_FAILED) {
                call.reject(
                    "Google Sign-In failed (code 12500). Enable Google Sign-In and set a Support Email in Firebase Console -> Project Settings" +
                    (appSha1 != null ? " (APK SHA-1: " + appSha1 + ")" : "") +
                    ".",
                    "SIGN_IN_FAILED",
                    apiEx
                );
                return;
            }
            if (code == CommonStatusCodes.NETWORK_ERROR) {
                call.reject(
                    "Network error while connecting to Google Play Services. Check your internet connection.",
                    "NETWORK_ERROR",
                    apiEx
                );
                return;
            }
            if (code == GoogleSignInStatusCodes.SIGN_IN_CURRENTLY_IN_PROGRESS) {
                JSObject res = new JSObject();
                res.put("cancelled", true);
                res.put("inProgress", true);
                call.resolve(res);
                return;
            }
            call.reject(
                "Google Sign-In failed (Play Services code " +
                code +
                ")" +
                (appSha1 != null ? " (APK SHA-1: " + appSha1 + ")" : "") +
                ".",
                "CREDENTIAL_ERROR",
                apiEx
            );
        } catch (Throwable t) {
            call.reject(
                t.getMessage() != null ? t.getMessage() : "Google Sign-In failed on Android.",
                "CREDENTIAL_ERROR"
            );
        }
    }

    private void resolveCancelled(
        PluginCall call,
        long elapsedMs,
        boolean instantAbort,
        GetCredentialException e
    ) {
        Activity activity = getActivity();
        String appSha1 = activity != null ? getAppSigningSha1(activity) : null;
        String errorDetail = e != null && e.getErrorMessage() != null
            ? e.getErrorMessage().toString()
            : (e != null && e.getMessage() != null ? e.getMessage() : "");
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
                if (activity.isFinishing() || activity.isDestroyed()) {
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
        String errorDetail = e != null && e.getErrorMessage() != null
            ? e.getErrorMessage().toString()
            : (e != null && e.getMessage() != null ? e.getMessage() : "");
        String appSha1 = getAppSigningSha1(activity);

        if (e instanceof GetCredentialCancellationException) {
            boolean instantAbort = instantAbortFlag || elapsedMs < INSTANT_ABORT_THRESHOLD_MS;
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

    @SuppressWarnings("deprecation")
    private String getAppSigningSha1(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            String pkg = context.getPackageName();
            Signature[] signatures = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(
                    pkg,
                    PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES
                );
                SigningInfo signingInfo = info.signingInfo;
                if (signingInfo != null) {
                    signatures = signingInfo.hasMultipleSigners()
                        ? signingInfo.getApkContentsSigners()
                        : signingInfo.getSigningCertificateHistory();
                }
                if ((signatures == null || signatures.length == 0) && info.signatures != null) {
                    signatures = info.signatures;
                }
            } else {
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
        String clientId = lastServerClientId;
        if (clientId != null && !clientId.isEmpty()) {
            try {
                GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestIdToken(clientId)
                    .build();
                GoogleSignIn.getClient(activity, gso).signOut();
            } catch (Throwable ignored) {
                // Best effort
            }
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
