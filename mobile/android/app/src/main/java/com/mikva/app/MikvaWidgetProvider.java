package com.mikva.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Build;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * לוח המצב במסך הבית. כל הנתונים מחושבים מראש באפליקציה (reminderPlan.js)
 * ונשמרים ב-SharedPreferences; כאן רק בוחרים מה להציג לפי השעה.
 */
public class MikvaWidgetProvider extends AppWidgetProvider {
    private static final String STORE = "CapacitorStorage";
    private static final String KEY = "mikva.widget.v1";
    private static final int[] DROPS = {R.id.widget_drop1, R.id.widget_drop2, R.id.widget_drop3,
            R.id.widget_drop4, R.id.widget_drop5, R.id.widget_drop6, R.id.widget_drop7};

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        long now = System.currentTimeMillis();
        long nextChange = Long.MAX_VALUE;
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.mikva_widget);

        Intent open = new Intent(context, MainActivity.class);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));

        JSONObject today = null;
        JSONObject[] tasks = new JSONObject[2];
        boolean discreet = false;
        boolean en = false;
        try {
            String raw = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(KEY, null);
            if (raw != null) {
                JSONObject data = new JSONObject(raw);
                discreet = data.optBoolean("discreet");
                en = "en".equals(data.optString("lang"));
                JSONArray days = data.getJSONArray("days");
                for (int i = 0; i < days.length(); i++) {
                    JSONObject day = days.getJSONObject(i);
                    long from = day.getLong("from");
                    if (from <= now) today = day;
                    else { nextChange = Math.min(nextChange, from); break; }
                }
                // הנתונים ישנים מדי: עדיף לבקש לפתוח את האפליקציה מאשר להציג מצב שגוי
                if (today != null && now - today.getLong("from") > 2 * 86400000L) today = null;
                JSONArray list = data.getJSONArray("tasks");
                int found = 0;
                for (int i = 0; i < list.length() && found < tasks.length && today != null; i++) {
                    JSONObject task = list.getJSONObject(i);
                    if (task.getLong("until") <= now) continue;
                    nextChange = Math.min(nextChange, task.getLong("until"));
                    tasks[found++] = task;
                }
            }
        } catch (Exception ignored) {
            today = null;
        }

        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        views.setInt(R.id.widget_sky, "setBackgroundResource",
                hour >= 6 && hour < 17 ? R.drawable.widget_sky_day : R.drawable.widget_sky_night);

        if (today == null) {
            views.setTextViewText(R.id.widget_date, "");
            views.setViewVisibility(R.id.widget_badge, View.GONE);
            headline(context, views, en ? "Open the app to update" : "פתחי את האפליקציה לעדכון");
            views.setViewVisibility(R.id.widget_detail, View.GONE);
            views.setViewVisibility(R.id.widget_drops, View.GONE);
        } else {
            views.setTextViewText(R.id.widget_date, today.optString("date"));
            String level = today.optString("level");
            views.setInt(R.id.widget_badge, "setBackgroundResource",
                    "red".equals(level) ? R.drawable.widget_badge_red
                            : "amber".equals(level) ? R.drawable.widget_badge_amber : R.drawable.widget_badge_green);
            views.setViewVisibility(R.id.widget_badge, discreet ? View.GONE : View.VISIBLE);
            headline(context, views, discreet ? (en ? "My reminders" : "התזכורות שלי") : today.optString("status"));
            String detail = today.optString("detail");
            views.setTextViewText(R.id.widget_detail, detail);
            views.setViewVisibility(R.id.widget_detail, discreet || detail.isEmpty() ? View.GONE : View.VISIBLE);

            // שבע טיפות: כמה ימים מהספירה כבר הגיעו
            int clean = today.optInt("clean", 0);
            views.setViewVisibility(R.id.widget_drops, discreet || clean < 1 ? View.GONE : View.VISIBLE);
            for (int i = 0; i < DROPS.length; i++) {
                views.setImageViewResource(DROPS[i], i < clean ? R.drawable.widget_drop_on : R.drawable.widget_drop_off);
            }
        }

        int[] rows = {R.id.widget_row1, R.id.widget_row2};
        int[] titles = {R.id.widget_task1, R.id.widget_task2};
        int[] times = {R.id.widget_time1, R.id.widget_time2};
        for (int i = 0; i < rows.length; i++) {
            if (tasks[i] == null) {
                boolean showEmpty = i == 0 && today != null;
                views.setViewVisibility(rows[i], showEmpty ? View.VISIBLE : View.INVISIBLE);
                if (showEmpty) views.setTextViewText(titles[i], en ? "No upcoming reminders" : "אין תזכורות קרובות");
                views.setViewVisibility(times[i], View.GONE);
                continue;
            }
            views.setViewVisibility(rows[i], View.VISIBLE);
            views.setTextViewText(titles[i], discreet ? (en ? "Reminder" : "תזכורת") : tasks[i].optString("title"));
            views.setTextViewText(times[i], when(tasks[i], now, en) + " " + tasks[i].optString("time"));
            views.setViewVisibility(times[i], View.VISIBLE);
        }

        for (int id : ids) manager.updateAppWidget(id, views);

        if (nextChange != Long.MAX_VALUE) {
            // לא מעיר את המכשיר: מתעדכן כשהמסך נדלק
            AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            alarms.set(AlarmManager.RTC, nextChange + 1000, updateIntent(context, ids));
        }
    }

    // כותרת בגופן של האפליקציה: RemoteViews לא טוען גופנים מהמשאבים, לכן מציירים תמונה
    private static void headline(Context context, RemoteViews views, String text) {
        views.setTextViewText(R.id.widget_status, text);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || text.isEmpty()) return;
        float size = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 20,
                context.getResources().getDisplayMetrics());
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        Typeface face = context.getResources().getFont(R.font.bona_nova_bold);
        paint.setTypeface(face);
        paint.setTextSize(size);
        paint.setColor(Color.WHITE);
        Paint.FontMetricsInt metrics = paint.getFontMetricsInt();
        Bitmap bitmap = Bitmap.createBitmap((int) Math.ceil(paint.measureText(text)) + 2,
                metrics.descent - metrics.ascent, Bitmap.Config.ARGB_8888);
        new Canvas(bitmap).drawText(text, 1, -metrics.ascent, paint);
        views.setImageViewBitmap(R.id.widget_status_image, bitmap);
        views.setContentDescription(R.id.widget_status_image, text);
        views.setViewVisibility(R.id.widget_status_image, View.VISIBLE);
        views.setViewVisibility(R.id.widget_status, View.GONE);
    }

    private static String when(JSONObject task, long now, boolean en) {
        Calendar day = Calendar.getInstance();
        day.setTimeInMillis(now);
        day.set(Calendar.HOUR_OF_DAY, 0);
        day.set(Calendar.MINUTE, 0);
        day.set(Calendar.SECOND, 0);
        day.set(Calendar.MILLISECOND, 0);
        long days = Math.round((task.optLong("date") - day.getTimeInMillis()) / 86400000.0);
        return days <= 0 ? (en ? "Today" : "היום") : days == 1 ? (en ? "Tomorrow" : "מחר") : task.optString("day");
    }

    private static PendingIntent updateIntent(Context context, int[] ids) {
        Intent intent = new Intent(context, MikvaWidgetProvider.class);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        return PendingIntent.getBroadcast(
                context, 1, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void updateAll(Context context) {
        int[] ids = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, MikvaWidgetProvider.class));
        if (ids.length > 0) new MikvaWidgetProvider().onUpdate(context, AppWidgetManager.getInstance(context), ids);
    }
}
