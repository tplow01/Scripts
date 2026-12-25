#!/usr/bin/env python3
"""
Builds public/email/welcome-hero.gif: the welcome email's header.

It is the title screen: the loading-screen city at sunset sliding past while
Scribbs and Heath walk on the spot, with an "ITEM OBTAINED / 10% OFF" card
hanging in the sky. Email clients ignore web
fonts and CSS animation, so this has to be a real animated GIF with the text
baked in as pixels. The lettering comes from a 5x7 bitmap font defined below,
so nothing has to be downloaded and the result is reproducible.

Looping: the art does not tile with itself, so (like the title screen) each
scrolling band is a strip of its art followed by a mirror image of it, which
repeats seamlessly. Every band moves a whole number of repeats per loop, so the
last frame flows straight into the first. The road dashes are redrawn at an
exact 24px beat so they repeat cleanly too.

The whole scene is drawn on a native 320x117 pixel grid and enlarged 2x with
nearest-neighbour, so every pixel stays hard-edged.

The real code is not in the image (one image serves every subscriber); it sits
in the email as live text underneath.

Run from the repo root:  python3 scripts/make-welcome-hero.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets"
OUT = ROOT / "public" / "email" / "welcome-hero.gif"

NW, NH = 320, 117   # native grid
SCALE = 2
FRAMES = 48
FRAME_MS = 75
SRC_STEP = 16       # layer art is authored at 16x; nearest-neighbour back down
SRC_X = 40          # native column the (static) sky and clouds start from

# Scrolling bands. `x0`/`win` pick the slice of the art that gets mirrored into
# a repeating strip; `speed` is native px per frame and must make
# speed * FRAMES a multiple of the strip's period (2 * win).
BUILDINGS = dict(x0=50, win=96, speed=4)    # period 192, one repeat per loop
ROAD = dict(x0=29, win=72, speed=6)         # period 144, two repeats per loop
DASH_PERIOD, DASH_LEN, DASH_ROW = 24, 13, 107
GROUND = (42, 34, 30, 255)
GROUND_TOP = 70

INK = (13, 13, 13, 255)
PAPER = (247, 247, 245, 255)
PINK = (255, 138, 199, 255)
PINK_DEEP = (255, 79, 163, 255)
PINK_PALE = (255, 214, 234, 255)

# 5x7 bitmap glyphs, one string per row.
GLYPHS = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
    " ": ["00000"] * 7,
}


def text_width(text: str, scale: int) -> int:
    return (len(text) * 6 - 1) * scale


def draw_text(draw: ImageDraw.ImageDraw, x: int, y: int, text: str, fill, scale: int = 1) -> None:
    for ch in text:
        for ry, row in enumerate(GLYPHS[ch]):
            for rx, bit in enumerate(row):
                if bit == "1":
                    px, py = x + rx * scale, y + ry * scale
                    draw.rectangle([px, py, px + scale - 1, py + scale - 1], fill=fill)
        x += 6 * scale


def centred(draw, cx: int, y: int, text: str, fill, scale: int = 1, shadow=None) -> None:
    x = cx - text_width(text, scale) // 2
    if shadow:
        draw_text(draw, x + scale, y + scale, text, shadow, scale)
    draw_text(draw, x, y, text, fill, scale)


def load(path: Path) -> Image.Image:
    return Image.open(path).convert("RGBA")


def native_layer(name: str, size=None) -> Image.Image:
    """A scene layer brought down to the native grid."""
    img = load(ASSETS / "loading" / f"layer-{name}.png")
    if name == "sky":
        img = img.resize((6400, img.height))
    return img.resize((img.width // SRC_STEP, img.height // SRC_STEP), Image.NEAREST)


def sprite(folder: str, name: str) -> Image.Image:
    """Sprites are authored at 2x; halve to share the scene's pixel size."""
    img = load(ASSETS / folder / f"{name}.png")
    img = img.crop(img.getbbox())
    return img.resize((max(1, img.width // 2), max(1, img.height // 2)), Image.NEAREST)


def sparkle(draw, cx: int, cy: int, on: bool) -> None:
    if not on:
        draw.point((cx, cy), fill=PAPER)
        return
    for dx, dy in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]:
        draw.point((cx + dx, cy + dy), fill=PAPER)
    for dx, dy in [(2, 0), (-2, 0), (0, 2), (0, -2)]:
        draw.point((cx + dx, cy + dy), fill=PINK_PALE)


def card(frame: Image.Image, cx: int, top: int) -> None:
    d = ImageDraw.Draw(frame)
    w, h = 148, 58
    x0, y0 = cx - w // 2, top
    x1, y1 = x0 + w - 1, y0 + h - 1
    d.rectangle([x0 + 2, y0 + 3, x1 + 2, y1 + 3], fill=INK)            # drop shadow
    d.rectangle([x0, y0, x1, y1], fill=INK)                              # outline
    d.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=PAPER)            # paper rim
    d.rectangle([x0 + 3, y0 + 3, x1 - 3, y1 - 3], fill=PINK)             # pink face
    d.rectangle([x0 + 3, y0 + 3, x1 - 3, y0 + 14], fill=INK)             # title bar
    centred(d, cx, y0 + 6, "ITEM OBTAINED", PINK, 1)
    centred(d, cx, y0 + 20, "10% OFF", INK, 3, shadow=PINK_DEEP)
    centred(d, cx, y0 + 46, "FIRST ORDER", INK, 1)


def mirrored(band: Image.Image, x0: int, win: int) -> Image.Image:
    """`win` columns of a band, then the same columns flipped: one seamless period."""
    piece = band.crop((x0, 0, x0 + win, band.height))
    strip = Image.new("RGBA", (win * 2, band.height))
    strip.paste(piece, (0, 0))
    strip.paste(piece.transpose(Image.FLIP_LEFT_RIGHT), (win, 0))
    return strip


def scrolled(strip: Image.Image, offset: int) -> Image.Image:
    """The NW-wide window of a repeating strip, `offset` px along."""
    period = strip.width
    out = Image.new("RGBA", (NW, strip.height))
    x = -(offset % period)
    while x < NW:
        out.paste(strip, (x, 0))
        x += period
    return out


def without_dashes(road: Image.Image) -> Image.Image:
    """The road band with its painted dashes erased (they are redrawn per frame)."""
    road = road.copy()
    row = [road.getpixel((x, DASH_ROW)) for x in range(road.width)]
    tarmac = max((p for p in row if p[:3] != (255, 255, 255)), key=row.count)
    for x, p in enumerate(row):
        if p[:3] == (255, 255, 255) and p[3] > 200:
            road.putpixel((x, DASH_ROW), tarmac)
    return road


def draw_dashes(frame: Image.Image, offset: int) -> None:
    d = ImageDraw.Draw(frame)
    x = -(offset % DASH_PERIOD)
    while x < NW:
        d.rectangle([x, DASH_ROW, x + DASH_LEN - 1, DASH_ROW], fill=(255, 255, 255, 255))
        x += DASH_PERIOD


def build_frame(sky_scene, stars, buildings, road, walkers, i: int) -> Image.Image:
    frame = sky_scene.copy()

    # Stars twinkle by swapping the layer in and out.
    if (i // 6) % 2 == 0:
        frame.alpha_composite(stars)

    ImageDraw.Draw(frame).rectangle([0, GROUND_TOP, NW, NH], fill=GROUND)
    frame.alpha_composite(scrolled(buildings, i * BUILDINGS["speed"]))
    frame.alpha_composite(scrolled(road, i * ROAD["speed"]))
    draw_dashes(frame, i * ROAD["speed"])

    # Card bobs 1px up and down.
    bob = 1 if (i // 6) % 2 else 0
    card(frame, NW // 2, 5 + bob)

    d = ImageDraw.Draw(frame)
    for k, (sx, sy) in enumerate([(52, 22), (268, 18), (36, 48), (286, 46)]):
        sparkle(d, sx, sy, ((i // 3) + k) % 2 == 0)

    # Walkers: both / left / both / right, three frames each. Heath is half a
    # cycle behind Scribbs, as on the title screen.
    def pose(offset: int) -> str:
        return ["both", "left", "both", "right"][((i // 3) + offset) % 4]

    scribbs = walkers[pose(0)][0]
    heath = walkers[pose(2)][1]
    foot_y = 103
    frame.alpha_composite(scribbs, (NW // 2 - scribbs.width - 3, foot_y - scribbs.height - (pose(0) != "both")))
    frame.alpha_composite(heath, (NW // 2 + 3, foot_y - heath.height - (pose(2) != "both")))
    return frame


def main() -> None:
    sky = native_layer("sky")
    clouds = native_layer("clouds")
    box = (SRC_X, 0, SRC_X + NW, NH)

    sky_scene = Image.new("RGBA", sky.size)
    sky_scene.alpha_composite(sky)
    sky_scene.alpha_composite(clouds)
    sky_scene = sky_scene.crop(box)
    stars = native_layer("stars").crop(box)

    buildings = mirrored(native_layer("buildings"), BUILDINGS["x0"], BUILDINGS["win"])
    road = mirrored(without_dashes(native_layer("road")), ROAD["x0"], ROAD["win"])

    walkers = {
        p: (sprite("scribbs", f"scribbs-right-{p}"), sprite("heath", f"heath-right-{p}"))
        for p in ("both", "left", "right")
    }

    frames = []
    for i in range(FRAMES):
        f = build_frame(sky_scene, stars, buildings, road, walkers, i)
        f = f.resize((NW * SCALE, NH * SCALE), Image.NEAREST).convert("RGB")
        frames.append(f.quantize(colors=96, dither=Image.Dither.NONE))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    frames[0].save(OUT, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, optimize=True, disposal=1)
    print(f"wrote {OUT} ({OUT.stat().st_size / 1024:.0f} KB, {FRAMES} frames, {NW*SCALE}x{NH*SCALE})")


if __name__ == "__main__":
    main()
