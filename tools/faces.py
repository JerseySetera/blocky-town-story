"""Cuts the face sheet (assets/faces/_sheet.webp) into coloured layers the engine can animate.

    python faces.py        writes assets/faces/<name>_{top,eyes,mouth}.png and faces.json

Layers: top (brows, wrinkles, tears), eyes, mouth. Numbers below are positions on the sheet, read by eye.
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "faces")
ROWS = [0, 201, 386, 598, 808]
COLS = [[0, 281, 552, 820, 1109, 1367, 1644, 1946], [0, 297, 549, 836, 1098, 1379, 1647, 1946], [0, 303, 566, 857, 1105, 1389, 1647, 1946], [0, 308, 591, 846, 1139, 1391, 1649, 1946]]
NAMES = [["laugh", "grit", "sly", "smirk", "happy", "shock", "uneasy"], ["chill", "upset", "glare", "suspicious", "bruh", "smug", "pain"], ["scream", "rage", "sparkle", "think", "panic", "content", "nervous"], ["joy", "sideeye", "angry", "sob", "flat", "scared", "awkward"]]
SPLIT = [[130, 150, 180, 155, 150, 172, 180], [185, 180, 185, 180, 135, 185, 155], [120, 138, 150, 155, 152, 170, 205], [150, 150, 170, 157, 140, 180, 150]]
EYES = [[(70, 92, 215, 78), (65, 90, 255, 92), (70, 115, 245, 115), (80, 85, 285, 80), (60, 95, 194, 95), (60, 108, 187, 108), (75, 118, 232, 118)],
        [(80, 127, 272, 122), (75, 105, 290, 100), (95, 92, 285, 90), (72, 137, 232, 115), (85, 65, 278, 65), (75, 157, 270, 137), (70, 98, 265, 90)],
        [(60, 88, 230, 82), (75, 90, 270, 90), (110, 95, 255, 90), (55, 110, 195, 88), (97, 105, 210, 105), (80, 118, 290, 110), (87, 137, 232, 132)],
        [(80, 112, 275, 108), (82, 83, 282, 78), (90, 102, 280, 105), (110, 90, 250, 90), (70, 75, 262, 75), (68, 112, 218, 112), (68, 95, 232, 95)]]
LEAKY = {(0, 6): [(57, 130)], (1, 2): [(74, 97), (264, 97)], (1, 3): [(61, 137)], (1, 5): [(70, 162), (260, 142)], (3, 2): [(284, 116)]}   # outlines with a gap
OVAL = {(0, 4): [(60, 95, 43, 42), (194, 95, 42, 42)], (2, 2): [(106, 94, 48, 50), (250, 92, 46, 51)]}                      # gap too wide to close: the eye's oval (x, y, half width, half height)
TONGUE = {(0, 0): [4], (0, 4): [3], (0, 5): [5], (1, 3): [4], (2, 0): [3], (2, 2): [7], (2, 4): [7], (3, 3): [10], (3, 5): [8]}
SKIN = {(0, 2): [2]}; BLUE = {(2, 6): [2], (3, 3): [2, 3, 4, 5, 6, 7, 8], (3, 6): [2]}; GOLD = {(2, 2): [6]}
COL = {"w": (255, 255, 255), "t": (255, 122, 138), "b": (126, 208, 255), "g": (255, 213, 74)}
OUT = 768


def label(m):
    h, w = m.shape; L = np.zeros((h, w), int); n = 0; M = m.tolist()
    for y in range(h):
        for x in range(w):
            if M[y][x] and not L[y, x]:
                n += 1; st = [(y, x)]; L[y, x] = n
                while st:
                    a, b = st.pop()
                    for c, d in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                        if 0 <= c < h and 0 <= d < w and M[c][d] and not L[c, d]: L[c, d] = n; st.append((c, d))
    return L, n


def grow(m, r): return np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * r + 1))) > 0


sheet = Image.open(os.path.join(D, "_sheet.webp")).convert("L"); A = np.array(sheet); meta = {}
for r in range(4):
    for c in range(7):
        name = NAMES[r][c]; cell = A[ROWS[r]:ROWS[r + 1], COLS[r][c]:COLS[r][c + 1]]; ys, xs = np.where(cell < 128); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
        g = np.pad(cell[y0:y1 + 1, x0:x1 + 1], 3, constant_values=255); ink = g < 128; h, w = ink.shape; s = min(410 / w, 320 / h)
        px = lambda v: v * 2940 / 2576 / s                                      # preview position -> pixel in this face
        split = px(SPLIT[r][c]); e = [px(v) for v in EYES[r][c]]
        free, n = label(~ink); bg = free[0, 0]; fills = []                       # (mask, colour)
        for i in range(1, n + 1):
            if i == bg or i in SKIN.get((r, c), []): continue
            k = "t" if i in TONGUE.get((r, c), []) else "b" if i in BLUE.get((r, c), []) else "g" if i in GOLD.get((r, c), []) else "w"; fills.append((free == i, k))
        for x, y in LEAKY.get((r, c), []):
            for q in (1, 2, 3, 4, 5):                                             # thicken the lines until the gap closes
                L, _ = label(~grow(ink, q)); i = L[int(px(y)), int(px(x))]
                if i and i != L[0, 0]: fills.append((grow(L == i, q) & ~ink, "w")); break
            else: print("gap not closed:", name, x, y)
        for x, y, rx, ry in OVAL.get((r, c), []): Y, X = np.mgrid[0:h, 0:w]; fills.append((((X - px(x)) / px(rx)) ** 2 + ((Y - px(y)) / px(ry)) ** 2 < 1, "w"))
        parts = {"top": np.zeros((h, w), bool), "eyes": np.zeros((h, w), bool), "mouth": np.zeros((h, w), bool)}; colour = {k: np.zeros((h, w, 4), np.uint8) for k in parts}
        def where(m):
            yy, xx = np.where(m); cy = yy.mean()
            if cy > split: return "mouth"
            for ex, ey in (e[:2], e[2:]):
                if xx.min() - 1 <= ex <= xx.max() + 1 and yy.min() - 1 <= ey <= yy.max() + 1 and yy.max() - yy.min() < h * .5: return "eyes"
                if abs(xx.mean() - ex) < w * .1 and abs(cy - ey) < h * .1: return "eyes"
            return "top"
        C, n = label(ink)
        for i in range(1, n + 1): parts[where(C == i)] |= C == i
        for m, k in fills: colour["mouth" if name == "sob" and k != "b" else where(m)][grow(m, 1)] = COL[k] + (255,)
        z = min(680 / w, 560 / h); W, H = round(w * z), round(h * z); ox = min(max(OUT / 2 - (e[0] + e[2]) / 2 * z, 14), OUT - 14 - W); oy = 424 - H / 2
        soft = np.array(Image.fromarray(g).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)), float); line = np.clip((150 - soft) / 60 + .5, 0, 1)    # smooth, sharp lines from the small drawing
        for k, m in parts.items():
            near = np.array(Image.fromarray((grow(m, 2) * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)) > 110; other = np.zeros((h, w), bool)
            for q, v in parts.items():
                if q != k: other |= v
            al = line * near * ~((np.array(Image.fromarray((other * 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)) > 128))
            base = np.array(Image.fromarray(colour[k]).resize((W, H), Image.BICUBIC), float); out = np.zeros((H, W, 4)); ca = np.clip((base[..., 3] - 90) / 90, 0, 1); a = al + ca * (1 - al)
            rgb = np.where(ca[..., None] > 0, np.clip(base[..., :3] / np.maximum(base[..., 3:] / 255, .05), 0, 255), 0); out[..., :3] = (np.array([22, 14, 18]) * al[..., None] + rgb * (ca * (1 - al))[..., None]) / np.maximum(a, 1e-3)[..., None]; out[..., 3] = a * 255
            im = Image.new("RGBA", (OUT, OUT)); im.paste(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), (round(ox), round(oy))); im.save(os.path.join(D, f"{name}_{k}.png"))
        yy, xx = np.where(parts["mouth"]); f = lambda x, y: [round(ox + x * z), round(oy + y * z)]
        meta[name] = {"eyes": f(*e[:2]) + f(*e[2:]), "mouth": f(xx.min(), yy.min()) + f(xx.max(), yy.max()), "has": [k for k in parts if parts[k].any()]}
json.dump(meta, open(os.path.join(D, "faces.json"), "w"), indent=0); print(len(meta), "faces")
