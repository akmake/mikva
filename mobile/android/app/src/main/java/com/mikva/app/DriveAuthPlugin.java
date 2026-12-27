package com.mikva.app;

import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import java.util.Collections;

/** אסימון גישה לתיקיית הגיבוי של האפליקציה ב־Google Drive (drive.appdata בלבד). */
@CapacitorPlugin(name = "DriveAuth")
public class DriveAuthPlugin extends Plugin {
    private static final String SCOPE = "https://www.googleapis.com/auth/drive.appdata";
    private ActivityResultLauncher<IntentSenderRequest> consent;
    private PluginCall waiting;

    @Override
    public void load() {
        consent = getActivity().registerForActivityResult(
                new ActivityResultContracts.StartIntentSenderForResult(), this::onConsent);
    }

    @PluginMethod
    public void token(PluginCall call) {
        boolean interactive = Boolean.TRUE.equals(call.getBoolean("interactive", false));
        AuthorizationRequest request = AuthorizationRequest.builder()
                .setRequestedScopes(Collections.singletonList(new Scope(SCOPE)))
                .build();
        Identity.getAuthorizationClient(getActivity()).authorize(request)
                .addOnSuccessListener(result -> {
                    if (!result.hasResolution()) {
                        answer(call, result);
                    } else if (!interactive) {
                        call.reject("consent-required");
                    } else {
                        waiting = call;
                        consent.launch(new IntentSenderRequest.Builder(result.getPendingIntent().getIntentSender()).build());
                    }
                })
                .addOnFailureListener(e -> call.reject("auth-failed", e));
    }

    private void onConsent(ActivityResult activityResult) {
        PluginCall call = waiting;
        waiting = null;
        if (call == null) return;
        try {
            answer(call, Identity.getAuthorizationClient(getActivity())
                    .getAuthorizationResultFromIntent(activityResult.getData()));
        } catch (ApiException e) {
            call.reject("consent-denied", e);
        }
    }

    private void answer(PluginCall call, AuthorizationResult result) {
        String token = result.getAccessToken();
        if (token == null) {
            call.reject("no-token");
            return;
        }
        JSObject data = new JSObject();
        data.put("token", token);
        call.resolve(data);
    }
}
