#!/usr/bin/env python3
"""Compare a device screenshot against a Figma node export.

    python ui_compare.py --design design.png --shot shot.png --out out_dir

Writes into out_dir:
  overlay.png  side-by-side design | app | diff
  diff.png     red heatmap of per-pixel difference
  compare.json similarity score, worst regions, palette comparison

The score is a POINTER, not a verdict. Open overlay.png and judge visually.
Needs pillow:  python -m pip install pillow
"""
import argparse
import json
import time
from pathlib import Path

try:
    from PIL import Image, ImageChops, ImageDraw, ImageFilter
except ImportError:
    raise SystemExit("pillow is required:  python -m pip install pillow")

GRID = 16          # regions per axis for the worst-region report
CROP_STATUS = 0    # px to crop off the top of the screenshot (status bar), set via --crop-top


def load(p, crop_top=0):
    im = Image.open(p).convert("RGB")
    if crop_top:
        im = im.crop((0, crop_top, im.width, im.height))
    return im


def fit(design, shot):
    """Scale both to the same width (the smaller one), align at the top-left."""
    w = min(design.width, shot.width)

    def rs(im):
        h = max(1, round(im.height * w / im.width))
        return im.resize((w, h), Image.LANCZOS)

    d, s = rs(design), rs(shot)
    h = min(d.height, s.height)
    return d.crop((0, 0, w, h)), s.crop((0, 0, w, h))


def diff_map(a, b):
    d = ImageChops.difference(a, b).convert("L")
    return d.filter(ImageFilter.GaussianBlur(1))


def _stats(im):
    """(mean, fraction of pixels with delta > 24) from the histogram - fast, no deprecation."""
    h = im.histogram()[:256]
    n = sum(h) or 1
    mean = sum(i * c for i, c in enumerate(h)) / n
    changed = sum(h[25:]) / n
    return mean, changed


def score(dmap):
    mean, changed = _stats(dmap)
    return {
        "similarity": round(1.0 - mean / 255.0, 4),
        "pixels_changed_pct": round(changed * 100, 2),
        "mean_delta": round(mean, 2),
    }


def worst_regions(dmap, top=8):
    w, h = dmap.size
    cw, ch = max(1, w // GRID), max(1, h // GRID)
    cells = []
    for gy in range(GRID):
        for gx in range(GRID):
            box = (gx * cw, gy * ch, min(w, (gx + 1) * cw), min(h, (gy + 1) * ch))
            if box[2] <= box[0] or box[3] <= box[1]:
                continue
            mean, _ = _stats(dmap.crop(box))
            cells.append({"box": list(box), "mean": round(mean, 2)})
    cells.sort(key=lambda c: -c["mean"])
    return [c for c in cells[:top] if c["mean"] > 8]


def palette(im, n=6):
    small = im.resize((80, 80), Image.LANCZOS).quantize(colors=n, method=Image.MEDIANCUT)
    pal = small.getpalette()[: n * 3]
    counts = sorted(small.getcolors(), key=lambda c: -c[0])
    out = []
    total = sum(c[0] for c in counts) or 1
    for cnt, idx in counts:
        r, g, b = pal[idx * 3:idx * 3 + 3]
        out.append({"hex": "#%02X%02X%02X" % (r, g, b), "pct": round(cnt / total * 100, 1)})
    return out


def build_overlay(d, s, dmap, regions, out):
    heat = Image.merge("RGB", (dmap, Image.new("L", dmap.size, 0), Image.new("L", dmap.size, 0)))
    heat = Image.blend(s, heat, 0.55)
    dr = ImageDraw.Draw(heat)
    for c in regions:
        dr.rectangle(c["box"], outline=(255, 255, 0), width=2)
    heat.save(out / "diff.png")

    gap, label = 12, 22
    W = d.width * 3 + gap * 4
    H = d.height + label + gap * 2
    canvas = Image.new("RGB", (W, H), (24, 24, 27))
    dr = ImageDraw.Draw(canvas)
    for i, (im, name) in enumerate(((d, "FIGMA"), (s, "APP"), (heat, "DIFF"))):
        x = gap + i * (d.width + gap)
        dr.text((x, 6), name, fill=(230, 230, 235))
        canvas.paste(im, (x, label + gap // 2))
    canvas.save(out / "overlay.png")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--design", required=True)
    ap.add_argument("--shot", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--crop-top", type=int, default=CROP_STATUS,
                    help="px of status bar to crop from the screenshot")
    a = ap.parse_args()

    out = Path(a.out) / time.strftime("%d-%m-%Y_%H-%M-%S")  # one folder per run
    out.mkdir(parents=True, exist_ok=True)

    design = load(a.design)
    shot = load(a.shot, a.crop_top)
    d, s = fit(design, shot)
    dmap = diff_map(d, s)

    res = score(dmap)
    regions = worst_regions(dmap)
    build_overlay(d, s, dmap, regions, out)

    report = {
        "design": str(a.design),
        "shot": str(a.shot),
        "design_size": list(design.size),
        "shot_size": list(shot.size),
        "compared_size": list(d.size),
        "score": res,
        "worst_regions": regions,
        "palette_design": palette(d),
        "palette_app": palette(s),
        "note": "score is a pointer; open overlay.png and judge the diff visually",
    }
    (out / "compare.json").write_text(json.dumps(report, indent=2), encoding="utf-8")

    print("similarity      : %.2f%%" % (res["similarity"] * 100))
    print("pixels changed  : %.2f%%" % res["pixels_changed_pct"])
    print("worst regions   : %d" % len(regions))
    for c in regions[:5]:
        print("   box=%s  delta=%.1f" % (c["box"], c["mean"]))
    print("design palette  : %s" % ", ".join("%s %s%%" % (p["hex"], p["pct"])
                                             for p in report["palette_design"]))
    print("app palette     : %s" % ", ".join("%s %s%%" % (p["hex"], p["pct"])
                                             for p in report["palette_app"]))
    print("wrote %s / overlay.png, diff.png, compare.json" % out)


if __name__ == "__main__":
    main()
