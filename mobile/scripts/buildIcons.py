"""סמל האפליקציה ומסכי הפתיחה: ירח מלא מעל מי המקווה, באותה שפה כמו המסכים.

מריצים מתוך mobile/:  python scripts/buildIcons.py
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

RES = Path(__file__).resolve().parent.parent / 'android' / 'app' / 'src' / 'main' / 'res'
SS = 4  # ציור בהגדלה והקטנה — קצוות חלקים

TOP, BOTTOM = (59, 44, 95), (131, 91, 145)
MOON, SEA = (255, 243, 214), (236, 217, 168)
WATER_LIGHT, WATER_DEEP, FOAM = (143, 221, 226), (25, 127, 145), (255, 255, 255)


def sky(w, h):
    strip = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        strip.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)))
    return strip.resize((w, h)).convert('RGBA')


def wave(draw, width, height, base, amp, length, shift, fill, foam=0):
    pts = [(x, base - amp * math.sin(2 * math.pi * (x + shift) / length)) for x in range(-4, width + 5, 2)]
    draw.polygon(pts + [(width + 4, height + 4), (-4, height + 4)], fill=fill)
    if foam:
        draw.line(pts, fill=FOAM, width=foam, joint='curve')


def scene(w, h, cx, cy, u, background=True, subject=True):
    """u = יחידה אחת מתוך 108 של הסמל; (cx, cy) = מרכז הסמל."""
    img = sky(w, h) if background else Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def p(x, y):
        return cx + (x - 54) * u, cy + (y - 54) * u

    def circle(x, y, r, fill):
        px, py = p(x, y)
        d.ellipse((px - r * u, py - r * u, px + r * u, py + r * u), fill=fill)

    def pill(x, y, half, thick, fill):
        (x0, y0), (x1, y1) = p(x - half, y - thick / 2), p(x + half, y + thick / 2)
        d.rounded_rectangle((x0, y0, x1, y1), radius=thick * u / 2, fill=fill)

    if background:
        for x, y, r in ((24, 30, 1.1), (83, 26, 1.4), (30, 50, .8), (80, 49, .9), (68, 17, .8), (40, 19, .7)):
            circle(x, y, r, MOON)
        wave(d, w, h, p(0, 66)[1], 3.2 * u, 30 * u, -cx, WATER_LIGHT, foam=max(1, round(1.8 * u)))
        wave(d, w, h, p(0, 73)[1], 2.8 * u, 30 * u, -cx + 7.5 * u, WATER_DEEP, foam=max(1, round(1.2 * u)))
    if subject:
        circle(54, 42, 17, MOON)
        for x, y, r in ((48.5, 36, 4.4), (60.5, 44, 5.6), (50, 51, 2.6), (62, 32.5, 1.8)):
            circle(x, y, r, SEA)
        # השתקפות הירח במים
        pill(54, 78.5, 12, 3, MOON)
        pill(54, 85, 7, 2.6, MOON)
    return img


def down(img, w, h):
    return img.resize((w, h), Image.LANCZOS)


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path)


def launcher():
    densities = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for name, k in densities.items():
        folder = RES / f'mipmap-{name}'
        # אייקון אדפטיבי (108dp): רקע ונושא בשכבות נפרדות
        size = round(108 * k)
        big = size * SS
        u = big / 108
        save(down(scene(big, big, big / 2, big / 2, u, subject=False), size, size), folder / 'ic_launcher_background_art.png')
        save(down(scene(big, big, big / 2, big / 2, u, background=False), size, size), folder / 'ic_launcher_foreground.png')

        # אנדרואיד ישן (48dp): 72 היחידות האמצעיות, במסכה מעוגלת ובמסכה עגולה
        full = scene(108 * 16, 108 * 16, 54 * 16, 54 * 16, 16)
        crop = full.crop((18 * 16, 18 * 16, 90 * 16, 90 * 16))
        legacy = round(48 * k)
        for file, radius in (('ic_launcher.png', .22), ('ic_launcher_round.png', .5)):
            mask = Image.new('L', crop.size, 0)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, crop.width - 1, crop.height - 1), radius=crop.width * radius, fill=255)
            out = crop.copy()
            out.putalpha(mask)
            save(down(out, legacy, legacy), folder / file)


def splashes():
    for path in RES.glob('drawable*/splash.png'):
        with Image.open(path) as old:
            w, h = old.size
        bw, bh = w * 2, h * 2
        u = min(bw, bh) / 135
        save(down(scene(bw, bh, bw / 2, bh * .52, u).convert('RGB'), w, h), path)


if __name__ == '__main__':
    launcher()
    splashes()
    print('icons and splash screens written to', RES)
