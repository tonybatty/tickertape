"""Rasterises the display face (UnifrakturCook Bold, SIL OFL 1.1) to 1-bit PNGs at print size.

Run: python3 display-face.py <path to UnifrakturCook-Bold.ttf>
Needs Pillow. Each string is set at the largest size that fits its width (and stays under a cap),
drawn with no anti-aliasing, and cropped to its ink. The PNGs are the "real dots" the mockups composite.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFont

font_path = sys.argv[1]
out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
os.makedirs(out_dir, exist_ok=True)

# key, text, max width in dots, size cap in px. 528 and 336 are the content widths at 80 mm and 58 mm.
JOBS = [
    ("masthead-80", "The Morning Paper", 528, 72),
    ("masthead-58", "The Morning Paper", 336, 72),
    ("title-80", "Jiu-Roku-Zakura", 528, 64),
    ("title-58", "Jiu-Roku-Zakura", 336, 64),
    ("tickertape-80", "Tickertape", 528, 44),
    ("tickertape-58", "Tickertape", 336, 44),
]

def render(text, size):
    font = ImageFont.truetype(font_path, size)
    im = Image.new("1", (size * len(text), size * 2), 1)
    d = ImageDraw.Draw(im)
    d.fontmode = "1"
    d.text((size // 2, size // 2), text, font=font, fill=0)
    box = Image.eval(im.convert("L"), lambda v: 255 - v).getbbox()
    return im.crop(box)

for key, text, max_w, cap in JOBS:
    best = None
    for size in range(12, cap + 1):
        im = render(text, size)
        if im.width <= max_w:
            best = (size, im)
    size, im = best
    im.save(os.path.join(out_dir, f"display-{key}.png"))
    print(key, size, im.size)
