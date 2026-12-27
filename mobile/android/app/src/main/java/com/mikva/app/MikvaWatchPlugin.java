package com.mikva.app;

import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.wearable.CapabilityClient;
import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.Wearable;

// הצד של הטלפון מול אפליקציית השעון (Wearable Data Layer)
@CapacitorPlugin(name = "MikvaWatch")
public class MikvaWatchPlugin extends Plugin implements DataClient.OnDataChangedListener {
    private static final String CAPABILITY = "mikva_watch"; // מוכרז ב־wear/res/values/wear.xml
    private static final Uri CHECKS = Uri.parse("wear://*/mikva/check");

    @Override
    public void load() {
        Wearable.getDataClient(getContext()).addListener(this, CHECKS, DataClient.FILTER_PREFIX);
    }

    @Override
    protected void handleOnDestroy() {
        Wearable.getDataClient(getContext()).removeListener(this);
    }

    @Override
    public void onDataChanged(DataEventBuffer events) {
        notifyListeners("checks", new JSObject());
    }

    // נשלח רק אם לשעון מחובר יש את האפליקציה
    @PluginMethod
    public void send(PluginCall call) {
        String json = call.getString("json");
        if (json == null) {
            call.reject("missing json");
            return;
        }
        Wearable.getCapabilityClient(getContext()).getCapability(CAPABILITY, CapabilityClient.FILTER_ALL)
            .addOnSuccessListener(info -> {
                if (!info.getNodes().isEmpty()) {
                    PutDataMapRequest request = PutDataMapRequest.create("/mikva/state");
                    request.getDataMap().putString("json", json);
                    Wearable.getDataClient(getContext()).putDataItem(request.asPutDataRequest().setUrgent());
                }
                call.resolve();
            })
            .addOnFailureListener(e -> call.resolve()); // אין Wear OS בטלפון
    }

    @PluginMethod
    public void pending(PluginCall call) {
        Wearable.getDataClient(getContext()).getDataItems(CHECKS, DataClient.FILTER_PREFIX)
            .addOnSuccessListener(buffer -> {
                JSArray items = new JSArray();
                for (DataItem item : buffer) {
                    JSObject row = new JSObject();
                    row.put("uri", item.getUri().toString());
                    row.put("json", DataMapItem.fromDataItem(item).getDataMap().getString("json"));
                    items.put(row);
                }
                buffer.release();
                JSObject result = new JSObject();
                result.put("items", items);
                call.resolve(result);
            })
            .addOnFailureListener(e -> call.resolve(new JSObject().put("items", new JSArray())));
    }

    @PluginMethod
    public void done(PluginCall call) {
        JSArray uris = call.getArray("uris", new JSArray());
        for (int i = 0; i < uris.length(); i++) {
            Wearable.getDataClient(getContext()).deleteDataItems(Uri.parse(uris.optString(i)));
        }
        call.resolve();
    }
}
