package com.mikva.app;

import android.content.res.Configuration;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MikvaWidgetPlugin.class);
        registerPlugin(DriveAuthPlugin.class);
        registerPlugin(MikvaWatchPlugin.class);
        super.onCreate(savedInstanceState);
        styleSystemBars();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        styleSystemBars();
    }

    @Override
    public void onResume() {
        super.onResume();
        protectIfLocked();
    }

    @Override
    public void onPause() {
        protectIfLocked();
        super.onPause();
    }

    // כשמוגדר קוד נעילה: בלי צילומי מסך, ובלי תצוגה מקדימה ברשימת האפליקציות האחרונות
    private void protectIfLocked() {
        boolean locked = getSharedPreferences("CapacitorStorage", MODE_PRIVATE).contains("mikva.lock.v1");
        if (locked) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    // אחרי Capacitor, שצובע את הפסים לפי מצב כהה/בהיר של הטלפון. כאן העיצוב קבוע.
    private void styleSystemBars() {
        getWindow().getDecorView().post(() -> {
            getWindow().getDecorView().setBackgroundResource(R.drawable.window_bars);
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
            bars.setAppearanceLightStatusBars(false);
            bars.setAppearanceLightNavigationBars(true);
        });
    }
}
