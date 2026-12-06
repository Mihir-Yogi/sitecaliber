"""Cut the two hands out of the reference image for the dot-matrix hero.

Input:  reference/hands-reference.jpg  (pixel-art human hand + neon circuit hand)
Output: client/src/dotHands/human.png  (human hand, transparent background)
        client/src/dotHands/tech.png   (neon hand lines only)
        client/src/dotHands/source.json (size and fingertip positions)

The text labels and the spark particles in the reference are left out: the site
draws its own spark between the fingertips.

Run from the project root:
    python scripts/prepare_dot_source.py
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "reference" / "hands-reference.jpg"
OUT = ROOT / "client" / "src" / "dotHands"

SPLIT_X = 356                 # columns left of this are the human hand, right the tech hand
LABELS = [(96, 98, 172, 126),  # "#E8B796" above the human hand
          (528, 96, 608, 120),  # "#4AA5D4"
          (308, 208, 390, 232),  # "#F9E2D2"
          (38, 325, 112, 350)]  # "#E8B796" bottom-left
SPARK = (290, 115, 410, 275)  # spark cloud between the fingertips
TIP_ROWS = (172, 204)         # rows that hold the two index fingertips


def main():
    rgb = np.asarray(Image.open(SRC).convert("RGB"))
    h, w, _ = rgb.shape
    r, g, b = [rgb[..., i].astype(int) for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = mx - mn
    xs = np.arange(w)[None, :]
    ys = np.arange(h)[:, None]

    # pale, colourless pixels: label text and spark particles
    pale = (sat < 70) & (mx > 150)
    junk = np.zeros((h, w), bool)
    for x0, y0, x1, y1 in LABELS:
        junk[y0:y1, x0:x1] = True
    sx0, sy0, sx1, sy1 = SPARK
    in_spark = (xs >= sx0) & (xs < sx1) & (ys >= sy0) & (ys < sy1)
    junk |= pale & in_spark
    junk |= pale & ((xs > 330) & (xs < 380) & (ys > 176) & (ys < 200))  # spark core

    # --- human hand: GrabCut seeded with skin-coloured pixels
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    mask[95:335, 0:SPLIT_X] = cv2.GC_PR_BGD
    skin = (r > 170) & (r > g + 25) & (g > b) & (g > 100) & (xs < SPLIT_X)
    mask[skin & (mask == cv2.GC_PR_BGD)] = cv2.GC_PR_FGD
    mask[junk] = cv2.GC_BGD
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), mask, None, bgd, fgd, 10, cv2.GC_INIT_WITH_MASK)
    human = np.isin(mask, [cv2.GC_FGD, cv2.GC_PR_FGD]).astype(np.uint8)
    # keep only the largest piece (drops stray background patches)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(human, 8)
    if n > 1:
        big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        human = (lab == big).astype(np.uint8)
    human = human.astype(bool)

    # --- tech hand: bright cyan neon lines; the grid behind is much dimmer
    tech = (b > 160) & (g > 130) & (r < g) & (sat > 70) & (xs >= SPLIT_X - 6) & ~junk
    tech_u8 = tech.astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(tech_u8, 8)
    keep = np.zeros(n, bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 6  # drop specks
    tech = keep[lab] & tech

    # soft glow around the neon lines (alpha only), as in the reference
    glow = cv2.GaussianBlur(tech.astype(np.float32), (0, 0), 1.2)
    tech_alpha = np.clip(np.maximum(tech.astype(np.float32), glow * 0.9), 0, 1)

    OUT.mkdir(parents=True, exist_ok=True)

    def save(name, sel_alpha):
        clean = rgb.copy()
        clean[sel_alpha <= 0] = 0  # blank hidden pixels so the PNG stays small
        rgba = np.dstack([clean, (sel_alpha * 255).round().astype(np.uint8)])
        Image.fromarray(rgba, "RGBA").save(OUT / name)

    save("human.png", human.astype(np.float32))
    neon = np.array([74, 165, 212], np.uint8)
    tech_rgb = rgb.copy()
    tech_rgb[~tech] = neon  # glow pixels take the neon colour
    tech_rgb[tech_alpha <= 0] = 0
    Image.fromarray(np.dstack([tech_rgb, (tech_alpha * 255).round().astype(np.uint8)]), "RGBA").save(OUT / "tech.png")

    r0, r1 = TIP_ROWS
    hum_cols = np.nonzero(human[r0:r1].any(axis=0))[0]
    tech_cols = np.nonzero(tech[r0:r1].any(axis=0))[0]
    human_tip_x = int(hum_cols.max())
    tech_tip_x = int(tech_cols.min())
    hrows = np.nonzero(human[:, human_tip_x - 2])[0]
    trows = np.nonzero(tech[:, tech_tip_x + 2])[0]
    meta = {
        "width": w,
        "height": h,
        "humanTip": [human_tip_x, int(hrows.mean())],
        "techTip": [tech_tip_x, int(trows.mean())],
        "bounds": [int(np.nonzero((human | tech).any(axis=1))[0].min()),
                   int(np.nonzero((human | tech).any(axis=1))[0].max())],
    }
    (OUT / "source.json").write_text(json.dumps(meta))
    print(meta, "human px", int(human.sum()), "tech px", int(tech.sum()))


if __name__ == "__main__":
    main()
