package com.aetherhealth.app;

import android.app.Activity;
import android.net.Uri;
import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "GoogleAuthNative")
public class GoogleAuthPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void signIn(PluginCall call) {
        String serverClientId = call.getString("serverClientId");
        if (serverClientId == null || serverClientId.trim().isEmpty()) {
            call.reject("Missing Google OAuth serverClientId.");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity unavailable for Google Sign-In.");
            return;
        }

        try {
            CredentialManager credentialManager = CredentialManager.create(activity);
            GetSignInWithGoogleOption googleOption =
                new GetSignInWithGoogleOption.Builder(serverClientId.trim()).build();

            GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(googleOption)
                .build();

            activity.runOnUiThread(() ->
                credentialManager.getCredentialAsync(
                    activity,
                    request,
                    null,
                    executor,
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse result) {
                            handleCredentialResult(result.getCredential(), call);
                        }

                        @Override
                        public void onError(GetCredentialException e) {
                            if (e instanceof GetCredentialCancellationException) {
                                JSObject res = new JSObject();
                                res.put("cancelled", true);
                                call.resolve(res);
                                return;
                            }
                            if (e instanceof NoCredentialException) {
                                call.reject(
                                    "No Google account credential available. Sign in to a Google account on your phone and verify this app's SHA-1 fingerprint is registered in Firebase.",
                                    "NO_CREDENTIAL",
                                    e
                                );
                                return;
                            }
                            if (e instanceof GetCredentialProviderConfigurationException) {
                                call.reject(
                                    "Google Sign-In provider is unavailable or Play Services needs updating on this device.",
                                    "PROVIDER_CONFIG",
                                    e
                                );
                                return;
                            }
                            String msg = e.getMessage() != null ? e.getMessage() : "Google Sign-In failed on Android.";
                            call.reject(msg, "CREDENTIAL_ERROR", e);
                        }
                    }
                )
            );
        } catch (Throwable t) {
            call.reject(t.getMessage() != null ? t.getMessage() : "Unable to start Google Sign-In.", new Exception(t));
        }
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
        } catch (GoogleIdTokenParsingException e) {
            call.reject("Invalid Google ID token received.", "TOKEN_PARSE_ERROR", e);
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
        executor.shutdownNow();
        super.handleOnDestroy();
    }
}
