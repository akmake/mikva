package com.mikva.app.wear;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.net.Uri;
import android.view.View;
import androidx.annotation.NonNull;
import androidx.wear.protolayout.ActionBuilders;
import androidx.wear.protolayout.ColorBuilders;
import androidx.wear.protolayout.DimensionBuilders;
import androidx.wear.protolayout.LayoutElementBuilders;
import androidx.wear.protolayout.ModifiersBuilders;
import androidx.wear.protolayout.ResourceBuilders;
import androidx.wear.protolayout.TimelineBuilders;
import androidx.wear.tiles.RequestBuilders;
import androidx.wear.tiles.TileBuilders;
import androidx.wear.tiles.TileService;
import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.Wearable;
import com.google.common.util.concurrent.Futures;
import com.google.common.util.concurrent.ListenableFuture;
import com.google.common.util.concurrent.SettableFuture;
import java.io.ByteArrayOutputStream;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * הווידג׳ט שמחליקים אליו ממסך השעון: מצב היום, הנתון הקרוב, וכפתורי רישום שפותחים את
 * האפליקציה. כמו הווידג׳ט של הלוח העברי: כותרת בגופן האפליקציה מגיעה כתמונה.
 */
public class MikvaTile extends TileService {
    private static final String SKY = "sky";
    private static final String TITLE = "title|";

    private static final int WHITE = 0xFFFFFFFF;
    private static final int LILAC = 0xFFC9BFE0;
    private static final int WATER = 0xFF1D8CA0;
    private static final int POMEGRANATE = 0xFFB12847;

    @NonNull
    @Override
    protected ListenableFuture<TileBuilders.Tile> onTileRequest(@NonNull RequestBuilders.TileRequest request) {
        SettableFuture<TileBuilders.Tile> result = SettableFuture.create();
        Wearable.getDataClient(this).getDataItems(Uri.parse("wear://*/mikva/state"), DataClient.FILTER_LITERAL)
            .addOnCompleteListener(task -> {
                JSONObject state = null;
                if (task.isSuccessful()) {
                    for (DataItem item : task.getResult()) {
                        try {
                            state = new JSONObject(DataMapItem.fromDataItem(item).getDataMap().getString("json", ""));
                        } catch (Exception e) {
                            android.util.Log.w("mikva", e);
                        }
                    }
                    task.getResult().release();
                }
                result.set(tile(state));
            });
        return result;
    }

    private TileBuilders.Tile tile(JSONObject state) {
        boolean english = state != null ? "en".equals(state.optString("lang"))
            : !getResources().getConfiguration().getLocales().get(0).getLanguage().equals("iw");
        boolean discreet = state != null && state.optBoolean("discreet");
        JSONObject day = today(state);

        LayoutElementBuilders.Column.Builder column = new LayoutElementBuilders.Column.Builder()
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER);
        String version;
        if (day == null) {
            String id = titleId(english ? "Tahara" : "טהרה", 26, WHITE);
            version = id;
            column.addContent(title(id));
            column.addContent(space(4));
            column.addContent(text(english ? "Open the app on your phone" : "כדאי לפתוח את האפליקציה בטלפון", 12, LILAC, false, 2));
        } else {
            String level = day.optString("level");
            int color = discreet ? WHITE : level.equals("red") ? 0xFFFF9C9C : level.equals("amber") ? 0xFFF6CB76 : 0xFF8FE0B4;
            String id = titleId(discreet ? (english ? "Tahara" : "טהרה") : day.optString("status"), 23, color);
            version = id;
            column.addContent(text(day.optString("date"), 11, LILAC, false, 1));
            column.addContent(space(2));
            column.addContent(title(id));
            if (!discreet) {
                if (!day.optString("detail").isEmpty()) column.addContent(text(day.optString("detail"), 12, WHITE, false, 1));
                JSONArray facts = day.optJSONArray("facts");
                JSONArray first = facts == null ? null : facts.optJSONArray(0);
                if (first != null) {
                    column.addContent(space(5));
                    column.addContent(fact(first.optString(0), first.optString(1), english));
                }
                column.addContent(space(7));
                column.addContent(row(english,
                    button(english ? "Check" : "בדיקה", WATER, "checks"),
                    new LayoutElementBuilders.Spacer.Builder().setWidth(DimensionBuilders.dp(6)).build(),
                    button(english ? "Sighting" : "ראייה", POMEGRANATE, "sightings")));
            }
        }

        LayoutElementBuilders.Box root = new LayoutElementBuilders.Box.Builder()
            .setWidth(DimensionBuilders.expand())
            .setHeight(DimensionBuilders.expand())
            .setModifiers(new ModifiersBuilders.Modifiers.Builder().setClickable(open("open", null)).build())
            .addContent(new LayoutElementBuilders.Image.Builder()
                .setResourceId(SKY)
                .setWidth(DimensionBuilders.expand())
                .setHeight(DimensionBuilders.expand())
                .setContentScaleMode(LayoutElementBuilders.CONTENT_SCALE_MODE_CROP)
                .build())
            .addContent(column.build())
            .build();

        return new TileBuilders.Tile.Builder()
            .setResourcesVersion(version)
            .setFreshnessIntervalMillis(20 * 60_000L)
            .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(root))
            .build();
    }

    // היום של עכשיו, מתוך הרשימה שהטלפון שלח
    private static JSONObject today(JSONObject state) {
        JSONArray days = state == null ? null : state.optJSONArray("days");
        Calendar now = Calendar.getInstance();
        for (int i = days == null ? -1 : days.length() - 1; i >= 0; i--) {
            JSONObject day = days.optJSONObject(i);
            if (day == null || day.optLong("from") > now.getTimeInMillis()) continue;
            Calendar from = Calendar.getInstance();
            from.setTimeInMillis(day.optLong("from"));
            boolean same = from.get(Calendar.YEAR) == now.get(Calendar.YEAR)
                && from.get(Calendar.DAY_OF_YEAR) == now.get(Calendar.DAY_OF_YEAR);
            return same ? day : null;
        }
        return null;
    }

    private static LayoutElementBuilders.Text text(String value, int size, int color, boolean bold, int lines) {
        return new LayoutElementBuilders.Text.Builder()
            .setText(value)
            .setMaxLines(lines)
            .setMultilineAlignment(LayoutElementBuilders.TEXT_ALIGN_CENTER)
            .setFontStyle(new LayoutElementBuilders.FontStyle.Builder()
                .setSize(DimensionBuilders.sp(size))
                .setColor(ColorBuilders.argb(color))
                .setWeight(bold ? LayoutElementBuilders.FONT_WEIGHT_BOLD : LayoutElementBuilders.FONT_WEIGHT_NORMAL)
                .build())
            .build();
    }

    private static LayoutElementBuilders.Spacer space(int height) {
        return new LayoutElementBuilders.Spacer.Builder().setHeight(DimensionBuilders.dp(height)).build();
    }

    private static ModifiersBuilders.Background background(int color) {
        return new ModifiersBuilders.Background.Builder()
            .setColor(ColorBuilders.argb(color))
            .setCorner(new ModifiersBuilders.Corner.Builder().setRadius(DimensionBuilders.dp(19)).build())
            .build();
    }

    // בשעון שמוגדר בעברית השורה מתהפכת מעצמה; בכל מקרה הפריט הראשון מתחיל בצד של שפת האפליקציה
    private LayoutElementBuilders.Row row(boolean english, LayoutElementBuilders.LayoutElement... items) {
        boolean mirrored = getResources().getConfiguration().getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
        LayoutElementBuilders.Row.Builder row = new LayoutElementBuilders.Row.Builder()
            .setVerticalAlignment(LayoutElementBuilders.VERTICAL_ALIGN_CENTER);
        boolean asIs = english != mirrored;
        for (int i = 0; i < items.length; i++) row.addContent(items[asIs ? i : items.length - 1 - i]);
        return row.build();
    }

    // שורה מודגשת: מה הדבר הקרוב
    private LayoutElementBuilders.Box fact(String title, String value, boolean english) {
        return new LayoutElementBuilders.Box.Builder()
            .setModifiers(new ModifiersBuilders.Modifiers.Builder()
                .setBackground(background(0x33FFFFFF))
                .setPadding(new ModifiersBuilders.Padding.Builder()
                    .setStart(DimensionBuilders.dp(12)).setEnd(DimensionBuilders.dp(12))
                    .setTop(DimensionBuilders.dp(4)).setBottom(DimensionBuilders.dp(4)).build())
                .build())
            .addContent(row(english,
                text(title, 11, LILAC, false, 1),
                new LayoutElementBuilders.Spacer.Builder().setWidth(DimensionBuilders.dp(8)).build(),
                text(value, 13, 0xFF9FD9E2, true, 1)))
            .build();
    }

    private LayoutElementBuilders.Box button(String label, int color, String target) {
        return new LayoutElementBuilders.Box.Builder()
            .setWidth(DimensionBuilders.dp(72))
            .setHeight(DimensionBuilders.dp(38))
            .setModifiers(new ModifiersBuilders.Modifiers.Builder()
                .setBackground(background(color))
                .setClickable(open(target, target))
                .build())
            .addContent(text(label, 13, WHITE, true, 1))
            .build();
    }

    private ModifiersBuilders.Clickable open(String id, String target) {
        ActionBuilders.AndroidActivity.Builder activity = new ActionBuilders.AndroidActivity.Builder()
            .setPackageName(getPackageName())
            .setClassName(MainActivity.class.getName());
        if (target != null) activity.addKeyToExtraMapping("open", ActionBuilders.stringExtra(target));
        return new ModifiersBuilders.Clickable.Builder()
            .setId(id)
            .setOnClick(new ActionBuilders.LaunchAction.Builder().setAndroidActivity(activity.build()).build())
            .build();
    }

    // ── הכותרת: תמונה בגופן של האפליקציה ──
    private static String titleId(String value, int size, int color) {
        return TITLE + size + "|" + color + "|" + value;
    }

    private Bitmap titleBitmap(String id) {
        String[] parts = id.split("\\|", 4);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setTypeface(getResources().getFont(R.font.bona_nova_bold));
        paint.setTextSize(Integer.parseInt(parts[1]) * getResources().getDisplayMetrics().density);
        paint.setColor(Integer.parseInt(parts[2]));
        Paint.FontMetricsInt metrics = paint.getFontMetricsInt();
        int width = Math.max(1, (int) Math.ceil(paint.measureText(parts[3])));
        Bitmap bitmap = Bitmap.createBitmap(width, metrics.descent - metrics.ascent, Bitmap.Config.ARGB_8888);
        new Canvas(bitmap).drawText(parts[3], 0, -metrics.ascent, paint);
        return bitmap;
    }

    private LayoutElementBuilders.Image title(String id) {
        Bitmap bitmap = titleBitmap(id);
        float density = getResources().getDisplayMetrics().density;
        return new LayoutElementBuilders.Image.Builder()
            .setResourceId(id)
            .setWidth(DimensionBuilders.dp(bitmap.getWidth() / density))
            .setHeight(DimensionBuilders.dp(bitmap.getHeight() / density))
            .build();
    }

    @NonNull
    @Override
    protected ListenableFuture<ResourceBuilders.Resources> onTileResourcesRequest(@NonNull RequestBuilders.ResourcesRequest request) {
        // מספר הגרסה הוא מזהה הכותרת, כך שאפשר לצייר אותה גם כשלא מבקשים לפי שם
        String id = request.getVersion();
        ResourceBuilders.Resources.Builder resources = new ResourceBuilders.Resources.Builder()
            .setVersion(id)
            .addIdToImageMapping(SKY, new ResourceBuilders.ImageResource.Builder()
                .setAndroidResourceByResId(new ResourceBuilders.AndroidImageResourceByResId.Builder()
                    .setResourceId(R.drawable.tile_sky).build())
                .build());
        if (id.startsWith(TITLE)) {
            Bitmap bitmap = titleBitmap(id);
            ByteArrayOutputStream png = new ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, png);
            resources.addIdToImageMapping(id, new ResourceBuilders.ImageResource.Builder()
                .setInlineResource(new ResourceBuilders.InlineImageResource.Builder()
                    .setData(png.toByteArray())
                    .setFormat(ResourceBuilders.IMAGE_FORMAT_UNDEFINED)
                    .setWidthPx(bitmap.getWidth())
                    .setHeightPx(bitmap.getHeight())
                    .build())
                .build());
        }
        return Futures.immediateFuture(resources.build());
    }
}
