"""
Generates the PWA icons.

The manifest referenced icon-192.png and icon-512.png that were never created,
so installing to a home screen produced no icon at all. Drawing them here
rather than committing binaries by hand keeps the mark in step with the
palette: change the colours below and re-run `npm run icons`.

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


def draw_icon(size: int, maskable: bool) -> Image.Image:
    s = size * SS
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # A maskable icon is cropped to whatever shape the launcher uses, so it
    # fills the square and keeps the artwork inside the safe zone.
    radius = 0 if maskable else int(s * 0.22)
    pad = int(s * (0.24 if maskable else 0.17))

    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=FIELD)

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


TARGETS = [
    ("icon-192.png", 192, False),
    ("icon-512.png", 512, False),
    ("icon-maskable-512.png", 512, True),
    ("apple-touch-icon.png", 180, False),
]

for name, size, maskable in TARGETS:
    draw_icon(size, maskable).save(f"public/{name}")

# The scalable mark for the browser tab, hand-written to match.
SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Series 3">
  <rect width="64" height="64" rx="14" fill="#6B3AE8"/>
  <rect x="11" y="37" width="9" height="16" rx="3" fill="#FFFFFF" opacity=".88"/>
  <rect x="24.5" y="27" width="9" height="26" rx="3" fill="#FFFFFF" opacity=".88"/>
  <rect x="38" y="11" width="9" height="42" rx="3" fill="#FFC531"/>
  <circle cx="49" cy="15" r="7" fill="#17C77C" stroke="#1B1033" stroke-width="2.4"/>
</svg>
"""
with open("public/icon.svg", "w") as f:
    f.write(SVG)

print(f"Wrote {len(TARGETS) + 1} icons to public/")
