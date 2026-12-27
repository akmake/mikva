package com.mikva.app;

import android.content.res.Configuration;
import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MikvaWidgetPlugin.class);
        super.onCreate(savedInstanceState);
        styleSystemBars();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        styleSystemBars();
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
