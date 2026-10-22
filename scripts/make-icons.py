"""
Generates the source images for the app icon and splash screen.

Drawing them here rather than committing binaries by hand keeps the mark in
step with the palette: change the colours below and run `npm run icons`, which
writes assets/ and then has @capacitor/assets cut every size iOS and Android
need into ios/ and android/.

The mark is a rising step chart on the app's violet, the last bar gold, with a
green tick sitting on the corner. It has to read at 48px on a home screen,
which is the only size that really matters, so there is no fine detail in it.
"""
from PIL import Image, ImageDraw

FIELD = (107, 58, 232)
GOLD = (255, 197, 49)
WIN = (23, 199, 124)
INK = (27, 16, 51)
WHITE = (255, 255, 255)

SS = 4  # supersample factor, for clean edges without antialiasing artefacts


GROUND = (11, 9, 21)  # the app's background, #0B0915


def draw_icon(size: int, maskable: bool, field: bool = True) -> Image.Image:
    """
    The mark on a square. The stores and launchers round the corners
    themselves, so the square is full-bleed. A maskable (adaptive) icon is
    cropped to whatever shape the launcher uses, so it keeps the artwork inside
    the safe zone; `field=False` leaves its background transparent, for the
    Android foreground layer.
    """
    s = size * SS
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    pad = int(s * (0.30 if maskable else 0.20))

    if field:
        d.rectangle([0, 0, s - 1, s - 1], fill=FIELD)

    inner = s - pad * 2
    bar_w = int(inner * 0.20)
    gap = int(inner * 0.10)
    for i, (h, colour) in enumerate([(0.38, WHITE), (0.62, WHITE), (1.0, GOLD)]):
        x = pad + i * (bar_w + gap)
        bar_h = int(inner * h)
        y = pad + inner - bar_h
        fill = colour if i == 2 else (255, 255, 255, 225)
        d.rounded_rectangle([x, y, x + bar_w, pad + inner],
                            radius=int(bar_w * 0.32), fill=fill)

    r = int(inner * 0.14)
    cx = pad + inner - int(r * 0.5)
    cy = pad + int(r * 0.5)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=WIN,
              outline=INK, width=max(1, int(s * 0.022)))

    return img.resize((size, size), Image.LANCZOS)


import os

os.makedirs("assets", exist_ok=True)

# iOS takes one opaque 1024 square; an alpha channel gets the binary rejected.
draw_icon(1024, False).convert("RGB").save("assets/icon-only.png")
# Android adaptive icon: the mark on a transparent layer over a flat field.
draw_icon(1024, True, field=False).save("assets/icon-foreground.png")
Image.new("RGB", (1024, 1024), FIELD).save("assets/icon-background.png")
# The Play listing's own 512 icon.
draw_icon(512, False).convert("RGB").save("assets/play-icon-512.png")

# Splash: the mark small and centred on the app's ground, light and dark alike,
# so launch reads as the app opening rather than as a flash.
for name in ("splash.png", "splash-dark.png"):
    splash = Image.new("RGB", (2732, 2732), GROUND)
    mark = draw_icon(420, False)
    rounded = Image.new("L", (420, 420), 0)
    ImageDraw.Draw(rounded).rounded_rectangle([0, 0, 419, 419], radius=92, fill=255)
    splash.paste(mark, ((2732 - 420) // 2, (2732 - 420) // 2), rounded)
    splash.save(f"assets/{name}")

print("Wrote assets/: icon-only, icon-foreground, icon-background, play-icon-512, splash, splash-dark")
