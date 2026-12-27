package com.mikva.app.wear;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.view.View;

/** הרקע: שמיים, כוכבים ומים כמו באפליקציה, וטבעת הימים סביב המסך העגול. ציור קבוע, בלי אנימציה. */
public class SkyView extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path wave = new Path();
    private int done;
    private int total;
    private int ringColor = 0xFF9FD9E2;

    // מיקום הכוכבים כחלק מגודל המסך
    private static final float[][] STARS = {
        {.22f, .22f, 1.6f}, {.76f, .18f, 2.2f}, {.84f, .38f, 1.2f}, {.14f, .46f, 1.1f}, {.66f, .09f, 1.3f}, {.33f, .1f, 1f}
    };

    public SkyView(Context context) {
        super(context);
    }

    public void ring(int done, int total, int color) {
        this.done = done;
        this.total = total;
        this.ringColor = color;
        invalidate();
    }

    @Override
    protected void onDraw(Canvas canvas) {
        float w = getWidth();
        float h = getHeight();
        float unit = w / 225f;

        paint.setStyle(Paint.Style.FILL);
        paint.setShader(new LinearGradient(0, 0, 0, h, 0xFF120A22, 0xFF35235C, Shader.TileMode.CLAMP));
        canvas.drawRect(0, 0, w, h, paint);
        paint.setShader(null);

        paint.setColor(0xB3F6E7B4);
        for (float[] star : STARS) canvas.drawCircle(star[0] * w, star[1] * h, star[2] * unit, paint);

        drawWave(canvas, h * .86f, 4 * unit, 0x66197F91, 0);
        drawWave(canvas, h * .91f, 3 * unit, 0xAA136777, w * .12f);

        if (total <= 0) return;
        float stroke = 6 * unit;
        float inset = stroke / 2 + 3 * unit;
        RectF circle = new RectF(inset, inset, w - inset, h - inset);
        float gap = 5f;
        float sweep = 360f / total;
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeWidth(stroke);
        for (int i = 0; i < total; i++) {
            paint.setColor(i < done ? ringColor : 0x2EFFFFFF);
            canvas.drawArc(circle, -90 + i * sweep + gap, sweep - gap * 2, false, paint);
        }
    }

    private void drawWave(Canvas canvas, float top, float height, int color, float shift) {
        float w = getWidth();
        float length = w / 2.2f;
        wave.reset();
        wave.moveTo(-length + shift, top);
        for (float x = -length + shift; x < w + length; x += length) {
            wave.quadTo(x + length / 4, top - height, x + length / 2, top);
            wave.quadTo(x + length * 3 / 4, top + height, x + length, top);
        }
        wave.lineTo(w + length, getHeight());
        wave.lineTo(-length, getHeight());
        wave.close();
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(color);
        canvas.drawPath(wave, paint);
    }
}
