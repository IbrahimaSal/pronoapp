#!/usr/bin/env python3
"""MatchFlair brand assets: Android launcher icons (adaptive + legacy PNG) and Play Store images.

Usage (from the repo root): python3 scripts/brand/generate-brand-assets.py
Geometry is shared with mobile/src/components/atoms/Logo.tsx: change both together.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
RES = ROOT / 'mobile/android/app/src/main/res'
STORE = ROOT / 'docs/store'

CYAN, SURFACE, BACKGROUND = (0, 229, 255), (15, 21, 32), (8, 12, 18)
GOLD, WHITE, GREY = (251, 191, 36), (241, 245, 249), (148, 163, 184)
SS = 4  # supersampling for smooth edges

LETTER_M = [(16, 74), (16, 40), (26, 40), (35, 56), (44, 40), (54, 40), (54, 74), (45, 74), (45, 55), (37, 69), (33, 69), (25, 55), (25, 74)]
LETTER_F = [(61, 40), (84, 40), (84, 48), (70, 48), (70, 54), (80, 54), (80, 62), (70, 62), (70, 74), (61, 74)]
SPARK = [(79, 9), (82.64, 18.36), (92, 22), (82.64, 25.64), (79, 35), (75.36, 25.64), (66, 22), (75.36, 18.36)]
SHAPES = ((LETTER_M, CYAN), (LETTER_F, CYAN), (SPARK, GOLD))

DENSITIES = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}


def _scaled(poly, k):
    return [(x * k, y * k) for x, y in poly]


def mark(px, bordered):
    """The logo on a transparent 100x100 canvas scaled to px; bordered adds the rounded square."""
    size = px * SS
    k = size / 100
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if bordered:
        d.rounded_rectangle([3 * k, 3 * k, 97 * k, 97 * k], radius=22 * k, fill=SURFACE, outline=CYAN, width=round(3 * k))
    for poly, color in SHAPES:
        d.polygon(_scaled(poly, k), fill=color)
    return img.resize((px, px), Image.LANCZOS)


def full_bleed(px, art_scale):
    """Square surface background with the artwork centered (Play icon, round launcher)."""
    img = Image.new('RGBA', (px, px), SURFACE + (255,))
    art_px = round(px * art_scale)
    img.alpha_composite(mark(art_px, bordered=False), ((px - art_px) // 2, (px - art_px) // 2))
    return img


def round_icon(px):
    img = full_bleed(px, 0.72)
    mask = Image.new('L', (px * SS, px * SS), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, px * SS - 1, px * SS - 1], fill=255)
    img.putalpha(mask.resize((px, px), Image.LANCZOS))
    ring = Image.new('RGBA', (px * SS, px * SS), (0, 0, 0, 0))
    w = max(2, round(px * 0.03)) * SS
    ImageDraw.Draw(ring).ellipse([w / 2, w / 2, px * SS - w / 2, px * SS - w / 2], outline=CYAN, width=w)
    img.alpha_composite(ring.resize((px, px), Image.LANCZOS))
    return img


def write_android():
    for name, px in DENSITIES.items():
        folder = RES / f'mipmap-{name}'
        mark(px, bordered=True).save(folder / 'ic_launcher.png')
        round_icon(px).save(folder / 'ic_launcher_round.png')

    path = lambda poly: 'M' + ' L'.join(f'{x:g},{y:g}' for x, y in poly) + ' Z'
    hexa = lambda c: '#%02X%02X%02X' % c
    paths = '\n'.join(
        f'        <path android:fillColor="{hexa(color)}" android:pathData="{path(poly)}" />' for poly, color in SHAPES
    )
    (RES / 'drawable/ic_launcher_foreground.xml').write_text(
        '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
        '    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
        '    <group android:scaleX="0.66" android:scaleY="0.66" android:translateX="21" android:translateY="21">\n'
        f'{paths}\n'
        '    </group>\n'
        '</vector>\n'
    )
    (RES / 'values/ic_launcher_background.xml').write_text(
        f'<resources>\n    <color name="ic_launcher_background">{hexa(SURFACE)}</color>\n</resources>\n'
    )
    adaptive = (
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background" />\n'
        '    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n'
        '</adaptive-icon>\n'
    )
    folder = RES / 'mipmap-anydpi-v26'
    folder.mkdir(exist_ok=True)
    (folder / 'ic_launcher.xml').write_text(adaptive)
    (folder / 'ic_launcher_round.xml').write_text(adaptive)


def _font(bold, size):
    name = 'Arial Bold.ttf' if bold else 'Arial.ttf'
    return ImageFont.truetype(f'/System/Library/Fonts/Supplemental/{name}', size)


def _spaced(draw, x, y, parts, font, spacing):
    for text, color in parts:
        for ch in text:
            draw.text((x, y), ch, font=font, fill=color)
            x += font.getlength(ch) + spacing
    return x


def write_store():
    STORE.mkdir(parents=True, exist_ok=True)
    full_bleed(512, 0.78).convert('RGB').save(STORE / 'icon-512.png')

    w, h = 1024, 500
    img = Image.new('RGBA', (w, h), BACKGROUND + (255,))
    glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([-20, 20, 520, 480], fill=CYAN + (70,))
    img.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))
    img.alpha_composite(mark(250, bordered=True), (90, 125))

    d = ImageDraw.Draw(img)
    _spaced(d, 400, 180, [('MATCH ', WHITE), ('FLAIR', CYAN)], _font(True, 62), 10)
    d.text((402, 270), 'Fais confiance à ton flair.', font=_font(False, 34), fill=GREY)
    d.text((402, 330), 'Pronos entre amis, en ligues privées', font=_font(False, 26), fill=(75, 94, 120))
    img.convert('RGB').save(STORE / 'feature-graphic-1024x500.png')


if __name__ == '__main__':
    write_android()
    write_store()
    print('Android icons and Play Store images generated.')
