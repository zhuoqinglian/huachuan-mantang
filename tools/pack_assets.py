#!/usr/bin/env python3
"""ArtCraft -> WebP Base64 Asset Packer for 《花串满堂》
Place ArtCraft exports in raw_assets/ (bg_courtyard.jpg, charms_grid.jpg, charm_mystery.jpg, ui_pavilion_beam.jpg)
and run `python3 tools/pack_assets.py` to regenerate src/assets.js with flood-fill alpha & WebP Base64.
"""
import os, io, base64, json
from collections import deque
from PIL import Image
import numpy as np

RAW_DIR = "raw_assets"
OUT_JS = "src/assets.js"

def remove_white_bg_floodfill(img, thresh=236):
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.uint8)
    h, w, _ = arr.shape
    r, g, b = arr[:,:,0].astype(int), arr[:,:,1].astype(int), arr[:,:,2].astype(int)
    is_white = (r >= thresh) & (g >= thresh) & (b >= thresh) & (np.abs(r-g) < 18) & (np.abs(g-b) < 18)
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_white[0, x]: visited[0, x] = True; q.append((0, x))
        if is_white[h-1, x]: visited[h-1, x] = True; q.append((h-1, x))
    for y in range(h):
        if is_white[y, 0]: visited[y, 0] = True; q.append((y, 0))
        if is_white[y, w-1]: visited[y, w-1] = True; q.append((y, w-1))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy-1,cx),(cy+1,cx),(cy,cx-1),(cy,cx+1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_white[ny, nx]:
                visited[ny, nx] = True; q.append((ny, nx))
    arr[visited, 3] = 0
    return Image.fromarray(arr, "RGBA")

def tight_crop_square(img, target_size=96, pad_ratio=0.05):
    bbox = img.getbbox()
    if bbox: img = img.crop(bbox)
    w, h = img.size
    side = int(max(w, h) * (1 + pad_ratio * 2))
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(img, ((side - w) // 2, (side - h) // 2), img)
    return canvas.resize((target_size, target_size), Image.LANCZOS)

def to_webp_data_uri(img, quality=68):
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=6)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode("ascii")

def main():
    assets = {}
    bg = Image.open(os.path.join(RAW_DIR, "bg_courtyard.jpg")).convert("RGB").resize((360, 640), Image.LANCZOS)
    assets["bg_courtyard"] = to_webp_data_uri(bg, quality=55)

    grid = Image.open(os.path.join(RAW_DIR, "charms_grid.jpg"))
    gw, gh = grid.size
    for idx, name in enumerate(["peony", "sunflower", "hydrangea", "lotus", "orchid", "persimmon"]):
        row, col = idx // 3, idx % 3
        cell = grid.crop((int(col*gw/3), int(row*gh/2), int((col+1)*gw/3), int((row+1)*gh/2)))
        assets[f"charm_{name}"] = to_webp_data_uri(tight_crop_square(remove_white_bg_floodfill(cell), 120), quality=75)

    mys = Image.open(os.path.join(RAW_DIR, "charm_mystery.jpg"))
    assets["charm_mystery"] = to_webp_data_uri(tight_crop_square(remove_white_bg_floodfill(mys), 120), quality=75)

    beam = remove_white_bg_floodfill(Image.open(os.path.join(RAW_DIR, "ui_pavilion_beam.jpg")))
    if beam.getbbox(): beam = beam.crop(beam.getbbox())
    bw, bh = beam.size
    assets["ui_pavilion_beam"] = to_webp_data_uri(beam.resize((540, int(bh * 540 / bw)), Image.LANCZOS), quality=70)

    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("export const ASSETS_DATA = " + json.dumps(assets, separators=(",", ":")) + ";\n")
        f.write("export const loadedImages = {};\n")
        f.write("export function preloadAssets() {\n  return Promise.all(Object.entries(ASSETS_DATA).map(([k, s]) => new Promise((r) => {\n    const i = new Image(); i.onload = () => { loadedImages[k] = i; r(); }; i.onerror = () => r(); i.src = s;\n  })));\n}\n")
    print("Packed ArtCraft WebP Base64 assets into", OUT_JS)

if __name__ == "__main__":
    main()
