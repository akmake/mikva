package com.mikva.app.wear;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.Wearable;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * מסך אחד: מצב היום, ובדיקת בוקר וערב. השעון לא מחשב שום דבר הלכתי —
 * הטלפון שולח ימים וחלונות זמן, והשעון מחזיר רק "נקייה". כל רישום אחר נעשה בטלפון.
 */
public class MainActivity extends Activity implements DataClient.OnDataChangedListener {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Set<String> waiting = new HashSet<>();          // נשמרו בשעון וטרם נקלטו בטלפון
    private final Map<String, Long> justSent = new HashMap<>();   // עד שהמצב החדש חוזר מהטלפון
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            render();
            handler.postDelayed(this, 30_000);
        }
    };
    private LinearLayout column;
    private JSONObject state;
    private String confirming;
    private boolean english;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER_HORIZONTAL);
        // מסך עגול: שוליים רחבים, כדי ששום דבר לא ייחתך בפינות
        int side = getResources().getDisplayMetrics().widthPixels / 10;
        column.setPadding(side, side * 2, side, side * 3);
        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.BLACK);
        scroll.setFillViewport(true);
        scroll.addView(column, new ViewGroup.LayoutParams(-1, -2));
        setContentView(scroll);
        scroll.setFocusableInTouchMode(true);
        scroll.requestFocus(); // גלילה בכתר המסתובב
    }

    @Override
    protected void onResume() {
        super.onResume();
        Wearable.getDataClient(this).addListener(this);
        load();
        handler.post(tick);
    }

    @Override
    protected void onPause() {
        Wearable.getDataClient(this).removeListener(this);
        handler.removeCallbacks(tick);
        confirming = null;
        super.onPause();
    }

    @Override
    public void onDataChanged(DataEventBuffer events) {
        load();
    }

    private void load() {
        Wearable.getDataClient(this).getDataItems(Uri.parse("wear://*/mikva"), DataClient.FILTER_PREFIX)
            .addOnSuccessListener(buffer -> {
                waiting.clear();
                for (DataItem item : buffer) {
                    String path = item.getUri().getPath();
                    if (path == null) continue;
                    if (path.startsWith("/mikva/check/")) waiting.add(path.substring("/mikva/check/".length()));
                    else if (path.equals("/mikva/state")) {
                        try {
                            state = new JSONObject(DataMapItem.fromDataItem(item).getDataMap().getString("json", ""));
                        } catch (JSONException e) {
                            state = null;
                        }
                    }
                }
                buffer.release();
                render();
            });
    }

    private String t(String he, String en) {
        return english ? en : he;
    }

    private void render() {
        column.removeAllViews();
        english = state != null ? "en".equals(state.optString("lang"))
            : !getResources().getConfiguration().getLocales().get(0).getLanguage().equals("iw");
        column.setLayoutDirection(english ? View.LAYOUT_DIRECTION_LTR : View.LAYOUT_DIRECTION_RTL);
        JSONObject day = today();
        if (day == null) {
            text(t("כדאי לפתוח את האפליקציה בטלפון", "Open the app on your phone"), 15, Color.WHITE, false);
            return;
        }
        boolean discreet = state.optBoolean("discreet");
        text(day.optString("date"), 12, 0xFFB9AED0, false);
        if (!discreet) {
            String level = day.optString("level");
            int color = level.equals("red") ? 0xFFF08A8A : level.equals("amber") ? 0xFFF2C46D : 0xFF8FD6A8;
            text(day.optString("status"), 18, color, true);
            if (!day.optString("detail").isEmpty()) text(day.optString("detail"), 13, Color.WHITE, false);
        }

        JSONArray checks = state.optJSONArray("checks");
        boolean any = false;
        for (int i = 0; checks != null && i < checks.length(); i++) {
            JSONObject check = checks.optJSONObject(i);
            if (check != null && sameDay(check.optLong("start"), System.currentTimeMillis())) {
                row(check, discreet);
                any = true;
            }
        }
        if (any) text(t("רישום אחר — בטלפון", "Anything else: on the phone"), 11, 0xFF8D86A0, false);
    }

    // היום האחרון שכבר התחיל
    private JSONObject today() {
        JSONArray days = state == null ? null : state.optJSONArray("days");
        for (int i = days == null ? -1 : days.length() - 1; i >= 0; i--) {
            JSONObject day = days.optJSONObject(i);
            if (day != null && day.optLong("from") <= System.currentTimeMillis()) {
                return sameDay(day.optLong("from"), System.currentTimeMillis()) ? day : null;
            }
        }
        return null;
    }

    private void row(JSONObject check, boolean discreet) {
        String key = check.optString("cycleId") + "-" + check.optInt("dayNumber") + "-" + check.optString("type");
        boolean morning = "morning".equals(check.optString("type"));
        String name = morning ? t("בוקר", "Morning") : t("ערב", "Evening");
        String result = check.isNull("result") ? null : check.optString("result");
        long now = System.currentTimeMillis();
        Long sentAt = justSent.get(key);

        if ("clean".equals(result)) {
            text("✓ " + name, 15, 0xFF8FD6A8, true);
        } else if (result != null) {
            text(name + ": " + t("נרשם בטלפון", "recorded on phone"), 13, 0xFFB9AED0, false);
        } else if (waiting.contains(key) || (sentAt != null && now - sentAt < 120_000)) {
            text("✓ " + name + " · " + t("נשמר", "saved"), 15, 0xFF8FD6A8, true);
        } else if (now >= check.optLong("end")) {
            text(name + ": " + t("החלון נסגר", "window closed"), 13, 0xFFF2C46D, false);
        } else if (now < check.optLong("start")) {
            String time = android.text.format.DateFormat.getTimeFormat(this).format(new Date(check.optLong("start")));
            text(name + " " + t("מ־", "from ") + time, 13, 0xFFB9AED0, false);
        } else {
            Button button = new Button(this);
            boolean sure = key.equals(confirming);
            String label = discreet ? t("סימון", "Mark") : t("נקייה", "Clean");
            button.setText(sure ? t("לאשר: ", "Confirm: ") + label + "?" : name + " · " + label);
            button.setAllCaps(false);
            button.setTextColor(Color.WHITE);
            button.setBackgroundTintList(android.content.res.ColorStateList.valueOf(sure ? 0xFFA4334F : 0xFF5B4586));
            button.setOnClickListener(v -> {
                v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                if (sure) send(key, check);
                else {
                    confirming = key;
                    handler.postDelayed(() -> {
                        if (key.equals(confirming)) {
                            confirming = null;
                            render();
                        }
                    }, 5_000);
                }
                render();
            });
            add(button, 8);
        }
    }

    private void send(String key, JSONObject check) {
        try {
            JSONObject out = new JSONObject();
            for (String field : new String[] {"cycleId", "dayNumber", "hebrewDate", "type", "start", "end"}) {
                out.put(field, check.get(field));
            }
            out.put("at", System.currentTimeMillis());
            PutDataMapRequest request = PutDataMapRequest.create("/mikva/check/" + key);
            request.getDataMap().putString("json", out.toString());
            Wearable.getDataClient(this).putDataItem(request.asPutDataRequest().setUrgent());
            justSent.put(key, System.currentTimeMillis());
        } catch (JSONException e) {
            android.util.Log.w("mikva", e);
        }
        confirming = null;
    }

    private static boolean sameDay(long a, long b) {
        Calendar first = Calendar.getInstance();
        Calendar second = Calendar.getInstance();
        first.setTimeInMillis(a);
        second.setTimeInMillis(b);
        return first.get(Calendar.YEAR) == second.get(Calendar.YEAR)
            && first.get(Calendar.DAY_OF_YEAR) == second.get(Calendar.DAY_OF_YEAR);
    }

    private void text(String value, int size, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        if (bold) view.setTypeface(view.getTypeface(), Typeface.BOLD);
        add(view, 4);
    }

    private void add(View view, int gap) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = Math.round(gap * getResources().getDisplayMetrics().density);
        column.addView(view, params);
    }
}
