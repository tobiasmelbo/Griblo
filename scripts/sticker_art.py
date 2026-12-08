"""Turn the Gemini-generated Griblo pictures into pixel-art stickers.

    pip install "rembg[cpu]" scipy
    python scripts/sticker_art.py

Reads claude_context/griblos/*.jpg and writes public/assets/griblo-<name>.png:
background removed, flipped to face left (he lives in the bottom-right
corner), cropped to Griblo and scaled down with no filtering so it looks like
crisp old pixel art. The alpha is all-or-nothing for the same reason.

The background cut combines two masks:
- rembg finds Griblo himself, even his dark, shadowed side - but it thinks
  the staff is background.
- The staff is brought back by colour: the backdrop and the crystal's glow
  are bluish black, while the wood and crystal have plenty of red.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from rembg import new_session, remove
from scipy import ndimage

SRC = Path("claude_context/griblos")
OUT = Path("public/assets")
SIZE = 128  # longest side, in pixels. The game draws each pixel 2x2 (see .sticker-face)
MODEL = "isnet-general-use"
RED = 22  # more red than this is not the bluish-black backdrop or glow


def mask(rgb: Image.Image, session: object) -> np.ndarray:
    body = np.asarray(remove(rgb, session=session, only_mask=True)) >= 128
    reddish = np.asarray(rgb)[:, :, 0] >= RED
    reddish = ndimage.binary_opening(reddish, iterations=2)  # drop specks and thin glow
    keep = body | reddish
    # Keep only what is attached to Griblo (the biggest blob).
    blobs, n = ndimage.label(keep)
    if n > 1:
        sizes = ndimage.sum(keep, blobs, range(1, n + 1))
        keep = blobs == 1 + int(np.argmax(sizes))
    return keep


def convert(path: Path, session: object) -> None:
    rgb = Image.open(path).convert("RGB")
    alpha = Image.fromarray(np.where(mask(rgb, session), 255, 0).astype(np.uint8), "L")
    image = rgb.convert("RGBA")
    image.putalpha(alpha)
    image = image.crop(alpha.getbbox())
    image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    scale = SIZE / max(image.size)
    image = image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.NEAREST)
    out = OUT / f"griblo-{path.stem}.png"
    image.save(out, optimize=True)
    print(f"{path} -> {out} {image.size}")


if __name__ == "__main__":
    session = new_session(MODEL)
    for jpg in sorted(SRC.glob("*.jpg")):
        convert(jpg, session)
