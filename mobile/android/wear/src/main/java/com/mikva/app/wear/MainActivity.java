package com.mikva.app.wear;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.format.DateFormat;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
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
import java.util.LinkedHashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * מצב היום, רישום בדיקה ורישום ראייה. השעון לא מחשב שום דבר הלכתי: הטלפון שולח ימים
 * וחלונות זמן, והשעון שולח בחזרה מה נלחץ ומתי. תאריך עברי ועונה נקבעים בטלפון.
 */
public class MainActivity extends Activity implements DataClient.OnDataChangedListener {
    private static final int HOME = 0;
    private static final int CHECKS = 1;
    private static final int RESULT = 2;
    private static final int SIGHTINGS = 3;
    private static final int CONFIRM = 4;
    private static final int SAVED = 5;

    private static final int LILAC = 0xFFC9BFE0;
    private static final int MUTE = 0xFF9C91B8;
    private static final int WATER = 0xFF1D8CA0;
    private static final int POMEGRANATE = 0xFFB12847;
    private static final int PLUM = 0xFF51397F;
    private static final int GOOD = 0xFF8FE0B4;

    /** רישום שנשמר בשעון והטלפון עוד לא קלט. */
    private static final class Pending {
        Uri uri;
        JSONObject data;
        long savedAt;
    }

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<String, Pending> waiting = new LinkedHashMap<>();
    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (screen == HOME || screen == CHECKS) render();
            handler.postDelayed(this, 30_000);
        }
    };
    private final Runnable goHome = () -> show(HOME);

    private SkyView sky;
    private ScrollView scroll;
    private LinearLayout column;
    private JSONObject state;
    private Typeface display;
    private Typeface body;
    private Typeface strong;
    private boolean english;
    private boolean demo;
    private int screen = HOME;
    private JSONObject check;       // הבדיקה שנבחרה
    private JSONObject draft;       // מה שיישמר אחרי אישור
    private String draftKey;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        display = getResources().getFont(R.font.bona_nova_bold);
        body = getResources().getFont(R.font.rubik_regular);
        strong = getResources().getFont(R.font.rubik_semibold);

        sky = new SkyView(this);
        column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER);
        // מסך עגול: שוליים רחבים, כדי ששום דבר לא ייחתך בפינות
        int width = getResources().getDisplayMetrics().widthPixels;
        column.setPadding(width * 13 / 100, width * 15 / 100, width * 13 / 100, width * 22 / 100);
        scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setVerticalScrollBarEnabled(false);
        scroll.addView(column, new ViewGroup.LayoutParams(-1, -2));
        FrameLayout root = new FrameLayout(this);
        root.addView(sky, new FrameLayout.LayoutParams(-1, -1));
        root.addView(scroll, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        scroll.setFocusableInTouchMode(true);
        scroll.requestFocus(); // גלילה בכתר המסתובב
        openFrom(getIntent());

        // לבדיקת העיצוב בלבד (בנייה לפיתוח): נתונים מדומים, ושום דבר לא נשלח
        boolean debuggable = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        demo = debuggable && getIntent().getBooleanExtra("demo", false);
        if (demo) {
            state = demoState();
            // על אמולטור של טלפון: להסתיר את פסי המערכת, כמו בשעון
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().getInsetsController().hide(android.view.WindowInsets.Type.systemBars());
            screen = getIntent().getIntExtra("screen", HOME);
            check = state.optJSONArray("checks").optJSONObject(1);
            if (screen == CONFIRM) {
                try {
                    draft = new JSONObject().put("type", "sighting").put("label", "כתם");
                } catch (JSONException e) {
                    screen = HOME;
                }
            }
        }
    }

    // כניסה מהווידג׳ט: ישר לבדיקה או לראייה
    private void openFrom(Intent intent) {
        String target = intent.getStringExtra("open");
        android.util.Log.i("mikva", "open=" + target);
        if ("checks".equals(target)) screen = CHECKS;
        else if ("sightings".equals(target)) screen = SIGHTINGS;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        column.removeAllViews();
        screen = HOME;
        openFrom(intent);
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (!demo) {
            Wearable.getDataClient(this).addListener(this);
            load();
        }
        if (demo) render();
        handler.post(tick);
    }

    @Override
    protected void onPause() {
        Wearable.getDataClient(this).removeListener(this);
        handler.removeCallbacks(tick);
        handler.removeCallbacks(goHome);
        super.onPause();
    }

    // איפוס רק כשהמסך באמת נעזב: בפתיחה מהווידג׳ט יש השהיה רגעית, ואסור שתחזיר למסך הבית
    @Override
    protected void onStop() {
        // רישום שלא אושר לא נשמר
        draft = null;
        screen = HOME;
        super.onStop();
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (screen == HOME) super.onBackPressed();
        else show(HOME);
    }

    @Override
    public void onDataChanged(DataEventBuffer events) {
        load();
    }

    private void load() {
        Wearable.getDataClient(this).getDataItems(Uri.parse("wear://*/mikva"), DataClient.FILTER_PREFIX)
            .addOnSuccessListener(buffer -> {
                // מה שנשמר ממש עכשיו עלול עוד לא להופיע ברשימה
                waiting.values().removeIf(p -> System.currentTimeMillis() - p.savedAt > 10_000);
                for (DataItem item : buffer) {
                    String path = item.getUri().getPath();
                    if (path == null) continue;
                    try {
                        JSONObject data = new JSONObject(DataMapItem.fromDataItem(item).getDataMap().getString("json", ""));
                        if (path.equals("/mikva/state")) state = data;
                        else if (path.startsWith("/mikva/check/")) {
                            Pending pending = new Pending();
                            pending.uri = item.getUri();
                            pending.data = data;
                            waiting.put(path.substring("/mikva/check/".length()), pending);
                        }
                    } catch (JSONException e) {
                        android.util.Log.w("mikva", e);
                    }
                }
                buffer.release();
                if (screen == HOME || screen == CHECKS || column.getChildCount() == 0) render();
            });
    }

    private void show(int next) {
        handler.removeCallbacks(goHome);
        screen = next;
        render();
        scroll.scrollTo(0, 0);
    }

    private String t(String he, String en) {
        return english ? en : he;
    }

    private String time(long at) {
        return DateFormat.getTimeFormat(this).format(new Date(at));
    }

    private void render() {
        column.removeAllViews();
        english = state != null ? "en".equals(state.optString("lang"))
            : !getResources().getConfiguration().getLocales().get(0).getLanguage().equals("iw");
        column.setLayoutDirection(english ? View.LAYOUT_DIRECTION_LTR : View.LAYOUT_DIRECTION_RTL);
        sky.ring(0, 0, 0);
        JSONObject day = today();
        if (day == null) {
            text(t("טהרה", "Tahara"), 24, 0xFFFFFFFF, display);
            text(t("כדאי לפתוח את האפליקציה בטלפון", "Open the app on your phone"), 13, LILAC, body);
            return;
        }
        if (screen == CHECKS) checksScreen();
        else if (screen == RESULT && check != null) resultScreen();
        else if (screen == SIGHTINGS) sightingsScreen();
        else if (screen == CONFIRM && draft != null) confirmScreen();
        else if (screen == SAVED) savedScreen();
        else home(day);
    }

    // ── מסך הבית ──
    private void home(JSONObject day) {
        boolean discreet = state.optBoolean("discreet");
        String level = day.optString("level");
        int color = level.equals("red") ? 0xFFFF9C9C : level.equals("amber") ? 0xFFF6CB76 : GOOD;
        JSONObject ring = day.optJSONObject("ring");
        if (!discreet) {
            boolean clean = ring != null && ring.optInt("total") == 7;
            if (ring != null) sky.ring(ring.optInt("done"), ring.optInt("total"), clean ? 0xFF9FD9E2 : 0xFFE8748C);
            else sky.ring(1, 1, color);
        }
        text(day.optString("date"), 11, LILAC, body);
        if (discreet) {
            text(t("טהרה", "Tahara"), 22, 0xFFFFFFFF, display);
        } else {
            text(day.optString("status"), 21, color, display);
            if (!day.optString("detail").isEmpty()) text(day.optString("detail"), 13, 0xFFFFFFFF, body);
        }
        // שני הכפתורים זה לצד זה, כדי שיישארו בתוך הטבעת
        text(t("רישום", "Record"), 10, MUTE, body);
        LinearLayout row = new LinearLayout(this);
        float density = getResources().getDisplayMetrics().density;
        for (int i = 0; i < 2; i++) {
            boolean first = i == 0;
            TextView button = button(first ? t("בדיקה", "Check") : discreet ? t("אחר", "Other") : t("ראייה", "Sighting"),
                first ? WATER : POMEGRANATE, () -> show(first ? CHECKS : SIGHTINGS));
            LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, Math.round(52 * density), 1);
            if (!first) params.setMarginStart(Math.round(6 * density));
            row.addView(button, params);
        }
        add(row, 2, -2);
        for (Map.Entry<String, Pending> entry : waiting.entrySet()) waitingRow(entry.getKey(), entry.getValue(), discreet);
        JSONArray facts = discreet ? null : day.optJSONArray("facts");
        for (int i = 0; facts != null && i < facts.length(); i++) {
            JSONArray fact = facts.optJSONArray(i);
            if (fact != null) card(fact.optString(0), fact.optString(1), fact.optString(2), i == 0 ? 14 : 5);
        }
    }

    // שורת נתון מהדשבורד
    private void card(String title, String value, String tone, int gap) {
        float density = getResources().getDisplayMetrics().density;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(0x1FFFFFFF);
        shape.setCornerRadius(18 * density);
        box.setBackground(shape);
        int pad = Math.round(7 * density);
        box.setPadding(pad, pad, pad, pad);
        box.addView(label(title, 10, LILAC, body));
        int color = tone.equals("hot") ? 0xFF9FD9E2 : tone.equals("warn") ? 0xFFF6CB76 : 0xFFFFFFFF;
        box.addView(label(value, 15, color, strong));
        add(box, gap, -2);
    }

    private void waitingRow(String key, Pending pending, boolean discreet) {
        String what = discreet ? t("רישום", "Entry")
            : "sighting".equals(pending.data.optString("type")) ? t("ראייה", "Sighting") : t("בדיקה", "Check");
        text("✓ " + what + " " + time(pending.data.optLong("at")) + " · " + t("ממתין לטלפון", "waiting for phone"), 11, GOOD, body);
        pill(t("ביטול הרישום", "Cancel entry"), 0x33FFFFFF, 4, () -> {
            if (pending.uri != null && !demo) Wearable.getDataClient(this).deleteDataItems(pending.uri);
            waiting.remove(key);
            render();
        });
    }

    // ── בדיקה: בוקר או ערב ──
    private void checksScreen() {
        text(t("בדיקה", "Check"), 20, 0xFFFFFFFF, display);
        JSONArray checks = state.optJSONArray("checks");
        boolean any = false;
        for (int i = 0; checks != null && i < checks.length(); i++) {
            JSONObject item = checks.optJSONObject(i);
            if (item != null && sameDay(item.optLong("start"), System.currentTimeMillis())) {
                checkRow(item);
                any = true;
            }
        }
        if (!any) text(t("אין היום בדיקה לרישום. מוסיפים הפסק טהרה בטלפון, והספירה תופיע כאן.",
            "No check to record today. Add the hefsek taharah on the phone and the count appears here."), 13, LILAC, body);
        pill(t("חזרה", "Back"), 0x26FFFFFF, 10, () -> show(HOME));
    }

    private void checkRow(JSONObject item) {
        boolean morning = "morning".equals(item.optString("type"));
        String name = morning ? t("בוקר", "Morning") : t("ערב", "Evening");
        String result = item.isNull("result") ? null : item.optString("result");
        long now = System.currentTimeMillis();
        Runnable open = () -> {
            check = item;
            show(RESULT);
        };
        if (waiting.containsKey(keyOf(item))) {
            text("✓ " + name + " · " + t("נשמר", "saved"), 14, GOOD, strong);
        } else if ("clean".equals(result)) {
            pill("✓ " + name + " · " + t("נקייה", "clean"), 0x3348B583, 8, open);
        } else if (result != null) {
            text(name + " · " + t("נרשם בטלפון", "recorded on phone"), 13, LILAC, body);
        } else if (now < item.optLong("start")) {
            text(name + " " + t("מ־", "from ") + time(item.optLong("start")), 13, MUTE, body);
        } else {
            pill(name, PLUM, 8, open);
            if (now >= item.optLong("end")) text(t("החלון נסגר ב־", "Window closed at ") + time(item.optLong("end")), 10, 0xFFF6CB76, body);
        }
    }

    private void resultScreen() {
        boolean morning = "morning".equals(check.optString("type"));
        text(morning ? t("בדיקת בוקר", "Morning check") : t("בדיקת ערב", "Evening check"), 17, 0xFFFFFFFF, display);
        boolean already = !check.isNull("result");
        if (System.currentTimeMillis() >= check.optLong("end")) {
            text(t("לסמן רק אם הבדיקה נעשתה בזמן", "Mark only if done in time"), 11, 0xFFF6CB76, body);
        }
        if (!already) pill(t("נקייה", "Clean"), WATER, 10, () -> ask("clean"));
        pill(t("נמצא דם", "Blood found"), POMEGRANATE, 8, () -> ask("stain"));
        pill(t("חזרה", "Back"), 0x26FFFFFF, 8, () -> show(CHECKS));
    }

    private void ask(String result) {
        try {
            JSONObject data = new JSONObject();
            for (String field : new String[] {"cycleId", "dayNumber", "hebrewDate", "type", "start", "end"}) {
                data.put(field, check.get(field));
            }
            data.put("result", result);
            draft = data;
            draftKey = keyOf(check);
            show(CONFIRM);
        } catch (JSONException e) {
            android.util.Log.w("mikva", e);
        }
    }

    // ── ראייה ──
    private void sightingsScreen() {
        text(t("רישום ראייה", "Record sighting"), 17, 0xFFFFFFFF, display);
        text(t("לפי השעה עכשיו", "At the current time"), 11, LILAC, body);
        for (String[] type : new String[][] {
            {"veset", "ראייה", "Flow"}, {"bedika", "דם בבדיקה", "Blood on a check"}, {"kesem", "כתם", "Stain"}, {"kinuach", "קינוח", "Wipe"},
        }) {
            pill(t(type[1], type[2]), "veset".equals(type[0]) ? POMEGRANATE : PLUM, 6, () -> {
                try {
                    draft = new JSONObject().put("type", "sighting").put("sourceType", type[0]).put("label", t(type[1], type[2]))
                        .put("loc", state.opt("loc"));
                    draftKey = "sighting-" + System.currentTimeMillis();
                    show(CONFIRM);
                } catch (JSONException e) {
                    android.util.Log.w("mikva", e);
                }
            });
        }
        text(t("שעה אחרת או סוג אחר — בטלפון", "Other time or type: on the phone"), 10, MUTE, body);
        pill(t("חזרה", "Back"), 0x26FFFFFF, 8, () -> show(HOME));
    }

    // ── אישור ──
    private void confirmScreen() {
        boolean sighting = "sighting".equals(draft.optString("type"));
        boolean blood = sighting || "stain".equals(draft.optString("result"));
        String what;
        if (sighting) what = draft.optString("label");
        else what = ("morning".equals(draft.optString("type")) ? t("בוקר", "Morning") : t("ערב", "Evening"))
            + " · " + ("stain".equals(draft.optString("result")) ? t("נמצא דם", "blood found") : t("נקייה", "clean"));
        text(t("לאשר?", "Confirm?"), 13, LILAC, body);
        text(what, 20, 0xFFFFFFFF, display);
        text(t("עכשיו, ", "Now, ") + time(System.currentTimeMillis()), 12, LILAC, body);
        JSONArray checks = state.optJSONArray("checks");
        if (blood && checks != null && checks.length() > 0) {
            text(t("ספירת שבעה נקיים תיעצר", "The seven clean days will stop"), 12, 0xFFFF9C9C, strong);
        }
        pill(t("אישור", "Confirm"), blood ? POMEGRANATE : WATER, 10, this::save);
        pill(t("ביטול", "Cancel"), 0x26FFFFFF, 6, () -> {
            draft = null;
            show(HOME);
        });
    }

    private void save() {
        if (draft == null) return;
        try {
            long now = System.currentTimeMillis();
            draft.put("at", now);
            draft.remove("label");
            Pending pending = new Pending();
            pending.data = draft;
            pending.savedAt = now;
            if (!demo) {
                PutDataMapRequest request = PutDataMapRequest.create("/mikva/check/" + draftKey);
                request.getDataMap().putString("json", draft.toString());
                pending.uri = request.getUri();
                Wearable.getDataClient(this).putDataItem(request.asPutDataRequest().setUrgent());
            }
            waiting.put(draftKey, pending);
        } catch (JSONException e) {
            android.util.Log.w("mikva", e);
        }
        draft = null;
        show(SAVED);
        handler.postDelayed(goHome, 2_500);
    }

    private void savedScreen() {
        sky.ring(1, 1, GOOD);
        text("✓", 40, GOOD, strong);
        text(t("נשמר", "Saved"), 22, 0xFFFFFFFF, display);
        text(t("יעבור לטלפון", "Will reach the phone"), 12, LILAC, body);
    }

    // ── עזרים ──
    private static String keyOf(JSONObject check) {
        return check.optString("cycleId") + "-" + check.optInt("dayNumber") + "-" + check.optString("type");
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

    private static boolean sameDay(long a, long b) {
        Calendar first = Calendar.getInstance();
        Calendar second = Calendar.getInstance();
        first.setTimeInMillis(a);
        second.setTimeInMillis(b);
        return first.get(Calendar.YEAR) == second.get(Calendar.YEAR)
            && first.get(Calendar.DAY_OF_YEAR) == second.get(Calendar.DAY_OF_YEAR);
    }

    private TextView label(String value, int size, int color, Typeface face) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setTypeface(face);
        view.setGravity(Gravity.CENTER);
        return view;
    }

    private void text(String value, int size, int color, Typeface face) {
        add(label(value, size, color, face), 3, -2);
    }

    private void pill(String value, int color, int gap, Runnable action) {
        add(button(value, color, action), gap, -2);
    }

    private TextView button(String value, int color, Runnable action) {
        TextView view = label(value, 15, 0xFFFFFFFF, strong);
        float density = getResources().getDisplayMetrics().density;
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(100 * density);
        view.setBackground(new RippleDrawable(ColorStateList.valueOf(0x40FFFFFF), shape, null));
        view.setPadding(Math.round(10 * density), Math.round(6 * density), Math.round(10 * density), Math.round(6 * density));
        view.setMinHeight(Math.round(44 * density));
        view.setClickable(true);
        view.setOnClickListener(v -> {
            v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
            action.run();
        });
        return view;
    }

    private void add(View view, int gap, int height) {
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, height);
        params.topMargin = Math.round(gap * getResources().getDisplayMetrics().density);
        column.addView(view, params);
    }

    private JSONObject demoState() {
        try {
            long now = System.currentTimeMillis();
            Calendar midnight = Calendar.getInstance();
            midnight.set(Calendar.HOUR_OF_DAY, 0);
            midnight.set(Calendar.MINUTE, 0);
            JSONObject day = new JSONObject().put("from", midnight.getTimeInMillis()).put("date", "יום א׳, י״ז טבת")
                .put("status", "שבעה נקיים").put("detail", "יום 3 מתוך 7").put("level", "red")
                .put("ring", new JSONObject().put("done", 3).put("total", 7))
                .put("facts", new JSONArray()
                    .put(new JSONArray().put("עד הטבילה").put("4 ימים").put("hot"))
                    .put(new JSONArray().put("בדיקת בוקר").put("05:15–06:40").put(""))
                    .put(new JSONArray().put("בדיקת ערב").put("14:20–16:45").put(""))
                    .put(new JSONArray().put("ליל הטבילה").put("יום חמישי בערב").put(""))
                    .put(new JSONArray().put("זריחה").put("06:40").put(""))
                    .put(new JSONArray().put("שקיעה").put("16:45").put("")));
            JSONArray checks = new JSONArray()
                .put(demoCheck("morning", now - 3_600_000, now - 60_000, "clean"))
                .put(demoCheck("evening", now - 1_800_000, now + 1_800_000, null));
            return new JSONObject().put("lang", "he").put("days", new JSONArray().put(day)).put("checks", checks)
                .put("loc", new JSONObject().put("lat", 31.77).put("lng", 35.23));
        } catch (JSONException e) {
            return null;
        }
    }

    private JSONObject demoCheck(String type, long start, long end, String result) throws JSONException {
        long from = sameDay(start, System.currentTimeMillis()) ? start : System.currentTimeMillis();
        return new JSONObject().put("cycleId", "demo").put("dayNumber", 3).put("hebrewDate", new JSONObject())
            .put("type", type).put("start", from).put("end", end).put("result", result == null ? JSONObject.NULL : result);
    }
}
