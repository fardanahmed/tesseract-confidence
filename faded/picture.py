"""The picture for the article: the page, the page in black and white, and blurred first. After fix.py: python picture.py"""

from PIL import Image

parts = ["nothing", "black and white", "Gaussian blur, black and white"]
out = Image.new("L", (640, 3 * 150 + 2 * 24), 255)
for i, fix in enumerate(parts):
    strip = Image.open(f"pages/faded print story 0, {fix}.png").convert("L").crop((112, 150, 752, 300))
    out.paste(strip, (0, i * 174))
out.save("before-and-after.png", optimize=True)
