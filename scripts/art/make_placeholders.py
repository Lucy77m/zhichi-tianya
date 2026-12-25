"""生成占位用的背景和剪影（水墨感，不是正式美术）。

全部由本脚本用噪声和曲线画出来，没有用到外部图片。
用法：python scripts/art/make_placeholders.py [名字...]，不写名字就全部重画。
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BG = ROOT / "game" / "background"
FIG = ROOT / "game" / "figure"
SERIF = next((ROOT / "engine" / "assets").glob("SourceHanSerifCN-Regular-*.ttf"), None)
W, H = 1920, 1080
MUD = (134, 56, 40)  # 红泥：师姐裙摆和孟铎靴子用同一个颜色
LAMP_ROW, LAMP_COL = 2, 6  # 第三层，左数第七盏


# ---------- 通用 ----------
def noise(w, h, cell, seed, octaves=4):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, total = 1.0, 0.0
    for _ in range(octaves):
        gw, gh = max(2, int(w / cell) + 2), max(2, int(h / cell) + 2)
        g = Image.fromarray((rng.random((gh, gw)) * 255).astype(np.uint8))
        out += amp * np.asarray(g.resize((w, h), Image.BICUBIC), np.float32) / 255
        total += amp
        amp *= 0.5
        cell = max(1.5, cell / 2)
    return out / total


def rough(mask, seed, amount=5, cell=26):
    """让边缘像毛笔画出来的一样不齐。"""
    a = np.asarray(mask)
    h, w = a.shape
    dx = (noise(w, h, cell, seed, 3) - 0.5) * 2 * amount
    dy = (noise(w, h, cell, seed + 1, 3) - 0.5) * 2 * amount
    yy, xx = np.mgrid[0:h, 0:w]
    return Image.fromarray(a[np.clip(yy + dy, 0, h - 1).astype(int), np.clip(xx + dx, 0, w - 1).astype(int)])


def paper(top, bottom, seed, grain=10):
    t = np.linspace(0, 1, H)[:, None, None]
    base = np.array(top, np.float32) * (1 - t) + np.array(bottom, np.float32) * t
    base = np.repeat(base, W, axis=1)
    n = noise(W, H, 420, seed)[..., None] - 0.5
    f = noise(W, H, 5, seed + 9, 2)[..., None] - 0.5
    return base + n * 34 + f * grain


def lay(img, color, alpha):
    """把一层墨色按透明度叠上去。img 是 float 数组。"""
    a = alpha[..., None]
    return img * (1 - a) + np.array(color, np.float32) * a


def save_bg(img, name):
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    out.save(BG / f"{name}.webp", quality=86, method=6)


def ridge(seed, base, height, cell):
    n = noise(W, 8, cell, seed, 5)[4]
    n = (n - n.min()) / (np.ptp(n) + 1e-6)
    return base - n * height


def mountains(img, layers):
    yy = np.arange(H)[:, None]
    for seed, base, height, cell, color, alpha, fade in layers:
        top = ridge(seed, base, height, cell)[None, :]
        d = yy - top
        a = np.clip(d / 3, 0, 1) * np.clip(1 - d / fade, 0, 1) * alpha
        a = a * (0.75 + 0.5 * (noise(W, H, 160, seed + 3) - 0.25))
        img = lay(img, color, np.clip(a, 0, 1))
    return img


def glow(cx, cy, r, power=2.0, w=W, h=H):
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - cx, yy - cy) / r
    return np.clip(1 - d, 0, 1) ** power


def mask_draw(fn, w=W, h=H, ss=2, blur=0.6, seed=None, amount=3):
    m = Image.new("L", (w * ss, h * ss))
    fn(ImageDraw.Draw(m), ss)
    if seed is not None:
        m = rough(m, seed, amount * ss)
    m = m.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(m, np.float32) / 255


def snow(img, seed, count, size=(1, 3), alpha=0.8):
    rng = np.random.default_rng(seed)
    m = Image.new("L", (W, H))
    d = ImageDraw.Draw(m)
    for _ in range(count):
        x, y, r = rng.random() * W, rng.random() * H, rng.uniform(*size)
        d.ellipse([x - r, y - r, x + r, y + r], fill=int(rng.uniform(90, 255)))
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255 * alpha
    return lay(img, (238, 240, 242), a)


# ---------- 灯墙 ----------
COLS, ROWS = 40, 8
X0, DX, Y0, DY = 58, 46.2, 92, 96


def lamp_pos(r, c):
    return X0 + c * DX, Y0 + r * DY


def lamp_wall(name, state):
    """state: lit 全亮；out 灭了一盏；fake 用灶间油灯顶着。"""
    img = paper((34, 25, 20), (16, 12, 11), 5, 7)
    img *= (0.78 + 0.5 * noise(W, H, 300, 77)[..., None])

    def shelves(d, s):
        for r in range(ROWS):
            y = Y0 + r * DY + 25
            d.rectangle([0, y * s, W * s, (y + 7) * s], fill=235)
        for x in range(0, W + 1, 384):
            d.rectangle([(x - 6) * s, 0, (x + 6) * s, H * s], fill=200)

    img = lay(img, (9, 6, 6), mask_draw(shelves, seed=31, amount=2) * 0.9)
    lights = np.zeros((H, W), np.float32)
    rng = np.random.default_rng(3)
    cores = Image.new("RGBA", (W * 2, H * 2))
    d = ImageDraw.Draw(cores)
    halo = glow(75, 75, 74, 2.4, 150, 150)
    big = glow(130, 130, 128, 2.6, 260, 260)
    for r in range(ROWS):
        for c in range(COLS):
            x, y = lamp_pos(r, c)
            target = (r, c) == (LAMP_ROW, LAMP_COL)
            on = not (target and state == "out")
            fake = target and state == "fake"
            # 名牌和灯碗
            d.rectangle([(x - 7) * 2, (y + 34) * 2, (x + 7) * 2, (y + 60) * 2], fill=(74, 52, 34, 255) if on else (52, 44, 40, 255))
            d.pieslice([(x - 11) * 2, (y + 4) * 2, (x + 11) * 2, (y + 26) * 2], 0, 180, fill=(120, 74, 38, 255) if on else (44, 38, 36, 255))
            if not on:
                continue
            k = rng.uniform(0.75, 1.0)
            h = 15 * (1.25 if fake else 1)
            lean = 4 if fake else 0
            col = (255, 176, 92, 255) if fake else (255, 224, 160, 255)
            d.polygon([((x + lean) * 2, (y + 12 - h * 1.5) * 2), ((x + 5) * 2, (y + 8) * 2), (x * 2, (y + 14) * 2), ((x - 5) * 2, (y + 8) * 2)], fill=col)
            for g, size, amt in ((halo, 75, 0.62), (big, 130, 0.2)):
                x1, y1 = int(x) - size, int(y) - size
                ya, yb, xa, xb = max(0, y1), min(H, y1 + size * 2), max(0, x1), min(W, x1 + size * 2)
                lights[ya:yb, xa:xb] += g[ya - y1:yb - y1, xa - x1:xb - x1] * amt * k
    lights = 1 - np.exp(-lights * 1.05)
    img = img + lights[..., None] * np.array((226, 138, 62), np.float32) * 0.86
    core = np.asarray(cores.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.7)), np.float32)
    img = lay_rgba(img, core)
    if state == "out":  # 暗下去的那一格更沉一点
        x, y = lamp_pos(LAMP_ROW, LAMP_COL)
        img = lay(img, (10, 8, 9), glow(x, y + 14, 58, 1.1) * 0.82)
        off = np.asarray(cores.resize((W, H), Image.LANCZOS), np.float32).copy()
        box = np.zeros((H, W), np.float32)
        box[int(y) - 20:int(y) + 62, int(x) - 14:int(x) + 14] = 1
        off[..., 3] *= box * 0.95
        img = lay_rgba(img, off)
    # 四角压暗
    yy, xx = np.mgrid[0:H, 0:W]
    v = np.clip(np.hypot((xx - W / 2) / W, (yy - H * 0.42) / H) * 1.5 - 0.35, 0, 0.75)
    save_bg(lay(img, (8, 6, 6), v), name)


def lay_rgba(img, rgba):
    a = rgba[..., 3:4] / 255
    return img * (1 - a) + rgba[..., :3] * a


# ---------- 雪夜 ----------
def night_sky(seed=11):
    img = paper((62, 70, 84), (150, 156, 164), seed, 8)
    return mountains(img, [
        (21, 470, 260, 520, (74, 82, 96), 0.75, 420),
        (22, 600, 230, 380, (52, 59, 72), 0.8, 380),
        (23, 760, 200, 300, (34, 39, 49), 0.85, 420),
    ])


def path_night(name):
    img = night_sky()
    # 石阶：从右下往左上收窄
    def steps(d, s):
        for i in range(26):
            t = i / 25
            y = 1080 - 640 * (1 - (1 - t) ** 1.7)
            half = 330 * (1 - t) ** 1.35 + 26
            cx = 1130 - 210 * np.sin(t * 2.2)
            d.line([((cx - half) * s, y * s), ((cx + half) * s, (y - 3) * s)], fill=int(190 - 90 * t), width=max(2, int((11 * (1 - t) + 2) * s)))

    def bank(d, s):
        L, R = [], []
        for i in range(60):
            t = i / 59
            y = 1090 - 660 * (1 - (1 - t) ** 1.7)
            half = 350 * (1 - t) ** 1.35 + 30
            cx = 1130 - 210 * np.sin(t * 2.2)
            L.append(((cx - half) * s, y * s)); R.append(((cx + half) * s, y * s))
        d.polygon(L + R[::-1], fill=255)

    img = lay(img, (205, 210, 216), mask_draw(bank, seed=41, amount=7, blur=2) * 0.9)
    img = lay(img, (96, 103, 116), mask_draw(steps, seed=42, amount=3) * 0.75)
    pines(img_ref := [img], [(250, 980, 520), (520, 900, 330), (1690, 960, 560), (1500, 860, 300)])
    img = img_ref[0]
    # 提灯笼的人，很小，在石阶中段
    x, y = 985, 590
    img = img + glow(x + 26, y - 26, 190, 2.2)[..., None] * np.array((190, 112, 46), np.float32) * 0.95

    def person(d, s):
        d.ellipse([(x - 8) * s, (y - 78) * s, (x + 8) * s, (y - 59) * s], fill=255)
        d.ellipse([(x - 5) * s, (y - 87) * s, (x + 5) * s, (y - 76) * s], fill=255)
        d.polygon([(p[0] * s, p[1] * s) for p in [(x - 6, y - 62), (x + 6, y - 62), (x + 15, y - 50), (x + 12, y - 30), (x + 21, y), (x - 21, y), (x - 12, y - 30), (x - 15, y - 50)]], fill=255)
        d.line([((x + 10) * s, (y - 48) * s), ((x + 27) * s, (y - 42) * s)], fill=255, width=3 * s)
        d.line([((x + 27) * s, (y - 42) * s), ((x + 27) * s, (y - 32) * s)], fill=255, width=s)

    img = lay(img, (26, 26, 32), mask_draw(person, seed=43, amount=1) * 0.96)
    lamp = mask_draw(lambda d, s: d.ellipse([(x + 19) * s, (y - 34) * s, (x + 35) * s, (y - 13) * s], fill=255), blur=1)
    save_bg(snow(lay(img, (255, 206, 128), lamp), 44, 420), name)


def pines(ref, trees):
    """远近几棵松树。"""
    img = ref[0]
    for i, (x, y, h) in enumerate(trees):
        rng = np.random.default_rng(60 + i)

        def tree(d, s):
            d.line([(x * s, y * s), ((x + h * 0.04) * s, (y - h) * s)], fill=255, width=int(h * 0.028 * s))
            for k in range(9):
                t = 0.28 + k * 0.08
                w = h * (0.30 - 0.024 * k) * rng.uniform(0.8, 1.15)
                yy = y - h * t
                side = rng.uniform(-0.25, 0.25) * w
                d.ellipse([(x + side - w) * s, (yy - h * 0.026) * s, (x + side + w) * s, (yy + h * 0.022) * s], fill=int(rng.uniform(170, 245)))

        m = mask_draw(tree, seed=70 + i, amount=9, blur=1.2)
        img = lay(img, (22, 26, 33), m * 0.86)
        shifted = np.roll(m, -5, axis=0)
        img = lay(img, (214, 219, 226), np.clip(shifted - m, 0, 1) * 0.6)
    ref[0] = img


def tower_foot(name):
    """灯阁楼下：屋檐、门里透出的灯光、雪地。"""
    img = night_sky(12)
    ref = [img]
    pines(ref, [(1720, 800, 420), (1520, 760, 260)])
    img = ref[0]
    yy = np.arange(H)[:, None]
    ground = 735 + (noise(W, 8, 500, 51)[4] - 0.5)[None, :] * 70
    img = lay(img, (212, 216, 222), np.clip((yy - ground) / 26, 0, 1) * np.ones((1, W)) * 0.94)
    img -= (noise(W, H, 240, 52)[..., None] - 0.4) * 26 * np.clip((yy - 735) / 80, 0, 1)[..., None]

    def wall(d, s):
        d.rectangle([-20 * s, 250 * s, 560 * s, 800 * s], fill=255)

    def eave(d, s):
        pts = [(-20, 90), (300, 100), (560, 150), (760, 250), (735, 262), (560, 236), (-20, 236)]
        d.polygon([(a * s, b * s) for a, b in pts], fill=255)
        d.rectangle([520 * s, 236 * s, 552 * s, 800 * s], fill=255)
        d.rectangle([70 * s, 236 * s, 100 * s, 800 * s], fill=255)

    img = lay(img, (44, 38, 38), mask_draw(wall, seed=53, amount=4) * 0.93)
    door = mask_draw(lambda d, s: d.rectangle([190 * s, 360 * s, 430 * s, 790 * s], fill=255), blur=3)
    img = lay(img, (226, 148, 74), door * 0.86)
    bars = mask_draw(lambda d, s: [d.line([(k * s, 360 * s), (k * s, 790 * s)], fill=255, width=5 * s) for k in range(190, 431, 40)] + [d.line([(190 * s, k * s), (430 * s, k * s)], fill=255, width=5 * s) for k in range(360, 791, 72)], seed=54, amount=1)
    img = lay(img, (40, 30, 28), bars * 0.85)
    img = lay(img, (22, 21, 25), mask_draw(eave, seed=55, amount=4) * 0.96)
    img = img + glow(330, 800, 520, 2.2)[..., None] * np.array((150, 84, 32), np.float32) * 0.7
    save_bg(snow(img, 56, 520, (1, 3.4)), name)


# ---------- 大殿、回廊 ----------
def hall(name):
    img = paper((120, 122, 124), (176, 174, 168), 81, 8)
    img = img + glow(W / 2, 300, 760, 1.6)[..., None] * 58

    def back(d, s):
        for x in (200, 520, 1400, 1720):
            w = 34 if x in (520, 1400) else 52
            d.rectangle([(x - w / 2) * s, 0, (x + w / 2) * s, (690 if w == 34 else 800) * s], fill=255)
        d.rectangle([0, 0, W * s, 70 * s], fill=255)
        d.rectangle([0, 104 * s, W * s, 118 * s], fill=190)

    img = lay(img, (40, 38, 42), mask_draw(back, seed=82, amount=4) * 0.9)

    def dais(d, s):
        for i, (half, y) in enumerate([(330, 560), (400, 592), (480, 626)]):
            d.rectangle([(960 - half) * s, y * s, (960 + half) * s, (y + 34) * s], fill=235 - i * 40)

    img = lay(img, (62, 58, 60), mask_draw(dais, seed=83, amount=3) * 0.8)

    def mats(d, s):
        for r, y in enumerate((718, 778, 852, 944, 1052)):
            k = 1 + r * 0.36
            for c in range(-6, 7):
                if c == 0:
                    continue
                x = 960 + c * 118 * k
                d.ellipse([(x - 40 * k) * s, (y - 9 * k) * s, (x + 40 * k) * s, (y + 9 * k) * s], fill=210)

    def people(d, s):
        for r, y in enumerate((718, 778)):
            k = 1 + r * 0.36
            for c in range(-6, 7):
                if abs(c) < 2:
                    continue
                x = 960 + c * 118 * k
                d.polygon([(a * s, b * s) for a, b in [(x - 34 * k, y + 4), (x - 22 * k, y - 46 * k), (x, y - 58 * k), (x + 22 * k, y - 46 * k), (x + 34 * k, y + 4)]], fill=255)
                d.ellipse([(x - 11 * k) * s, (y - 84 * k) * s, (x + 11 * k) * s, (y - 54 * k) * s], fill=255)

    img = lay(img, (104, 92, 78), mask_draw(mats, seed=84, amount=3) * 0.72)
    img = lay(img, (56, 55, 62), mask_draw(people, seed=85, amount=3, blur=1.4) * 0.82)
    # 冷气
    fog = np.clip(noise(W, H, 380, 86) * 1.7 - 0.72, 0, 1) * np.clip(1 - np.abs(np.arange(H)[:, None] - 690) / 210, 0, 1)
    save_bg(lay(img, (222, 222, 220), fog * 0.6), name)


def corridor(name):
    img = paper((188, 192, 196), (222, 222, 220), 91, 8)
    img = mountains(img, [
        (92, 470, 230, 460, (128, 136, 146), 0.62, 380),
        (93, 610, 180, 320, (96, 104, 115), 0.62, 330),
    ])
    yy = np.arange(H)[:, None]
    img = lay(img, (236, 237, 238), np.clip((yy - 640) / 60, 0, 1) * np.ones((1, W)) * 0.85)

    def frame(d, s):
        d.polygon([(0, 0), (W * s, 0), (W * s, 118 * s), (0, 180 * s)], fill=255)
        for x, w, b in ((130, 66, 905), (640, 50, 850), (1080, 40, 812), (1450, 32, 784), (1760, 26, 762)):
            d.rectangle([(x - w / 2) * s, 90 * s, (x + w / 2) * s, b * s], fill=255)
        d.polygon([(0, 905 * s), (W * s, 758 * s), (W * s, 776 * s), (0, 945 * s)], fill=255)

    def rail(d, s):
        d.polygon([(0, 700 * s), (W * s, 648 * s), (W * s, 660 * s), (0, 726 * s)], fill=255)
        for x in range(30, W, 74):
            t = x / W
            d.rectangle([(x - 4) * s, (712 - 54 * t) * s, (x + 4) * s, (915 - 150 * t) * s], fill=230)

    img = lay(img, (70, 66, 68), mask_draw(rail, seed=95, amount=3) * 0.8)
    img = lay(img, (38, 36, 40), mask_draw(frame, seed=94, amount=4) * 0.93)
    floor = np.clip((yy - (925 - 165 * np.arange(W)[None, :] / W)) / 14, 0, 1)
    img = lay(img, (120, 112, 106), floor * 0.92)
    img -= (noise(W, H, 200, 96)[..., None] - 0.5) * 30 * floor[..., None]
    save_bg(snow(img, 97, 260, (1, 2.6), 0.9), name)


# ---------- 两个结尾的特写 ----------
def flame(img, x, y, h, color=(255, 214, 140), lean=0):
    """一朵火苗。lean 是尖端歪出去的距离，0 就是直直立着。"""
    img = img + glow(x, y - h * 0.35, h * 4.6, 2.3)[..., None] * np.array((214, 122, 50), np.float32) * 0.9
    img = img + glow(x, y - h * 0.35, h * 1.6, 2.0)[..., None] * np.array((90, 60, 26), np.float32)

    def body(d, s, k=1.0):
        t = np.linspace(0, 1, 60)
        half = h * 0.2 * k * np.sin(np.pi * t ** 0.62) ** 0.9
        ys = y - h * k * t + (1 - k) * -4
        xs = x + lean * k * t ** 1.8
        d.polygon([((c - a) * s, b * s) for c, a, b in zip(xs, half, ys)] + [((c + a) * s, b * s) for c, a, b in zip(xs[::-1], half[::-1], ys[::-1])], fill=255)

    img = lay(img, color, mask_draw(body, blur=2.2))
    return lay(img, (255, 247, 222), mask_draw(lambda d, s: body(d, s, 0.62), blur=3) * 0.95)


def vertical_text(img, text, x, y, size, color, alpha=0.9):
    if SERIF is None:
        raise SystemExit("找不到引擎自带的思源宋体，请先放好 engine/。")
    font = ImageFont.truetype(str(SERIF), size)
    m = Image.new("L", (W, H))
    d = ImageDraw.Draw(m)
    for i, ch in enumerate(text):
        d.text((x, y + i * size * 1.12), ch, font=font, fill=255, anchor="mt")
    return lay(img, color, np.asarray(rough(m, 7, 1.2, 9), np.float32) / 255 * alpha)


def close_lamp(name, lean=0):
    img = paper((26, 20, 18), (14, 11, 10), 101, 6)
    img = flame(img, 900, 500, 190 - abs(lean) * 0.25, (255, 190, 108), lean)

    def bowl(d, s):
        d.pieslice([760 * s, 370 * s, 1040 * s, 640 * s], 0, 180, fill=255)
        d.rectangle([860 * s, 630 * s, 940 * s, 668 * s], fill=255)

    img = lay(img, (70, 42, 26), mask_draw(bowl, seed=102, amount=3) * 0.97)
    tag = mask_draw(lambda d, s: d.rounded_rectangle([1130 * s, 300 * s, 1250 * s, 660 * s], 6 * s, fill=255), seed=103, amount=2)
    img = lay(img, (126, 86, 52), tag * 0.92)
    save_bg(vertical_text(img, "许照", 1190, 360, 92, (32, 20, 16)), name)


def close_candle(name):
    img = paper((26, 21, 20), (15, 12, 11), 111, 6)
    page = mask_draw(lambda d, s: d.polygon([(a * s, b * s) for a, b in [(980, 330), (1660, 300), (1720, 720), (960, 740)]], fill=255), seed=112, amount=3)
    img = flame(img, 720, 420, 170)
    lit = 0.35 + 0.65 * glow(720, 430, 1250, 1.0)
    img = lay(img, (198, 168, 124), page * lit)
    img = lay(img, (96, 68, 46), mask_draw(lambda d, s: [d.line([((1010 + k * 96) * s, 350 * s), ((1004 + k * 100) * s, 712 * s)], fill=255, width=2 * s) for k in range(8)], seed=113, amount=1) * 0.5 * page)
    body = mask_draw(lambda d, s: d.rectangle([688 * s, 418 * s, 752 * s, 760 * s], fill=255), seed=114, amount=2)
    img = lay(img, (196, 150, 108), body * 0.95)
    # 灯簿上的那一行，「照」字的四点洇开了
    img = vertical_text(img, "寅时三刻", 1530, 372, 60, (30, 20, 18))
    img = vertical_text(img, "许照灯灭", 1410, 372, 60, (30, 20, 18))
    img = lay(img, (30, 20, 18), mask_draw(lambda d, s: d.ellipse([1382 * s, 487 * s, 1440 * s, 507 * s], fill=255), seed=115, amount=8, blur=3) * 0.85)
    save_bg(img, name)


def title(name):
    img = paper((34, 30, 32), (18, 15, 16), 121, 7)
    img = mountains(img, [(122, 760, 300, 520, (12, 11, 14), 0.75, 460)])
    rng = np.random.default_rng(8)
    for i in range(9):  # 一排灯，灭了一盏
        x, y = 250 + i * 178, 660 + rng.uniform(-10, 10)
        if i == 6:
            img = lay(img, (70, 62, 58), mask_draw(lambda d, s: d.pieslice([(x - 26) * s, (y - 20) * s, (x + 26) * s, (y + 26) * s], 0, 180, fill=255), seed=130, amount=2) * 0.7)
            continue
        img = flame(img, x, y, 46)
        img = lay(img, (64, 40, 26), mask_draw(lambda d, s: d.pieslice([(x - 26) * s, (y - 20) * s, (x + 26) * s, (y + 26) * s], 0, 180, fill=255), seed=131 + i, amount=2) * 0.95)
    font = ImageFont.truetype(str(SERIF), 168)
    m = Image.new("L", (W, H))
    d = ImageDraw.Draw(m)
    for i, ch in enumerate("咫尺天涯"):
        d.text((585 + i * 250, 250), ch, font=font, fill=255, anchor="mt")
    img = lay(img, (240, 232, 218), np.asarray(rough(m, 9, 2.4, 14), np.float32) / 255 * 0.94)
    save_bg(img, name)


# ---------- 剪影 ----------
FW, FH = 1000, 1440  # 与舞台同高，脚底约在 y=985，给对话框让位置


def curve(points, n=14):
    """把控制点连成平滑的闭合曲线。"""
    p = np.array(points, np.float32)
    out = []
    for i in range(len(p)):
        a, b, c, e = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t ** 2 + (3 * b - a - 3 * c + e) * t ** 3))
    return out


def mud_stain(yy, top, seed):
    """越靠近脚底越密的泥渍，边缘带飞溅的点。"""
    depth = np.clip((yy - top) / 52, 0, 1)
    spots = noise(FW, FH, 22, seed, 3)
    return np.clip((spots + depth * 0.75 - 0.72) * 9, 0, 1)


class Figure:
    def __init__(self, seed):
        self.rgb = np.zeros((FH, FW, 3), np.float32)
        self.a = np.zeros((FH, FW), np.float32)
        self.seed = seed

    def shape(self, color, *polys, alpha=0.97, wash=0.35, clip=None, blur=0.7, amount=2.5, ellipses=(), lines=()):
        self.seed += 5

        def fn(d, s):
            for poly in polys:
                d.polygon([(x * s, y * s) for x, y in curve(poly)], fill=255)
            for x, y, rx, ry in ellipses:
                d.ellipse([(x - rx) * s, (y - ry) * s, (x + rx) * s, (y + ry) * s], fill=255)
            for x1, y1, x2, y2, w in lines:
                d.line([(x1 * s, y1 * s), (x2 * s, y2 * s)], fill=255, width=int(w * s))

        m = mask_draw(fn, FW, FH, 2, blur, self.seed, amount)
        if clip is not None:
            m = m * clip
        shade = 1 + (noise(FW, FH, 150, self.seed + 2) - 0.5)[..., None] * 2 * wash
        a = m * alpha
        col = np.array(color, np.float32) * shade
        na = a + self.a * (1 - a)
        self.rgb = np.where(na[..., None] > 1e-4, (col * a[..., None] + self.rgb * (self.a * (1 - a))[..., None]) / np.maximum(na, 1e-4)[..., None], 0)
        self.a = na
        return m

    def save(self, name, halo=(232, 230, 226), halo_alpha=0.34):
        # 身后留一圈淡淡的雾，暗背景里也看得清
        body = Image.fromarray((self.a * 255).astype(np.uint8))
        h = np.asarray(body.filter(ImageFilter.GaussianBlur(20)), np.float32) / 255
        h = np.clip(h * 1.25, 0, 1) * halo_alpha
        na = self.a + h * (1 - self.a)
        rgb = (self.rgb * self.a[..., None] + np.array(halo, np.float32) * (h * (1 - self.a))[..., None]) / np.maximum(na, 1e-4)[..., None]
        out = np.dstack([np.clip(rgb, 0, 255), na * 255]).astype(np.uint8)
        Image.fromarray(out, "RGBA").save(FIG / f"{name}.webp", quality=88, method=6)


def sister(name, bowl):
    f = Figure(200)
    hair, robe, dark, sleeve = (27, 26, 31), (92, 102, 118), (58, 65, 79), (112, 122, 137)
    # 垂到腰的长发
    f.shape(hair, [(462, 262), (500, 236), (540, 262), (556, 360), (566, 470), (556, 560), (520, 540), (478, 545), (446, 560), (436, 470), (448, 360)])
    # 裙
    skirt = f.shape(robe, [(456, 470), (500, 462), (546, 470), (572, 600), (604, 760), (640, 940), (652, 984), (580, 996), (500, 1000), (420, 996), (348, 984), (362, 940), (398, 760), (430, 600)])
    # 裙摆红泥
    yy = np.arange(FH)[:, None]
    ring = mud_stain(yy, 936, 9)
    f.shape(MUD, [(300, 930), (500, 936), (700, 930), (710, 1010), (500, 1016), (290, 1010)], clip=skirt * ring, alpha=0.86, wash=0.5)
    f.shape(dark, lines=[(470, 620, 436, 940, 5), (500, 600, 498, 950, 4), (532, 620, 566, 940, 5)], alpha=0.5, blur=2, amount=5)
    # 上身、腰带
    f.shape(robe, [(476, 330), (500, 322), (526, 330), (570, 352), (578, 400), (552, 480), (500, 492), (448, 480), (422, 400), (430, 352)])
    f.shape(dark, [(448, 468), (500, 476), (552, 468), (556, 500), (500, 510), (444, 500)])
    # 两只大袖在身前合拢
    f.shape(sleeve, [(430, 352), (408, 400), (392, 470), (384, 560), (396, 640), (436, 652), (468, 600), (492, 540), (490, 500), (462, 470), (452, 400)], alpha=0.98)
    f.shape(sleeve, [(570, 352), (592, 400), (608, 470), (616, 560), (604, 640), (564, 652), (532, 600), (508, 540), (510, 500), (538, 470), (548, 400)], alpha=0.98)
    f.shape(dark, lines=[(424, 420, 412, 620, 4), (576, 420, 588, 620, 4), (452, 430, 440, 610, 3), (548, 430, 560, 610, 3)], alpha=0.45, blur=2, amount=5)
    # 脖子、脸（不画五官）、头发、发髻、簪子
    f.shape((138, 128, 124), [(486, 306), (514, 306), (518, 340), (500, 352), (482, 340)])
    f.shape(dark, [(482, 326), (500, 360), (518, 326), (532, 338), (504, 396), (496, 396), (468, 338)], alpha=0.8)
    f.shape((158, 148, 143), ellipses=[(500, 276, 31, 40)], amount=1, wash=0.5)
    f.shape(hair, [(464, 286), (460, 252), (478, 226), (500, 219), (522, 226), (540, 252), (536, 286), (528, 262), (512, 246), (488, 248), (474, 264)], amount=1.5)
    f.shape(hair, ellipses=[(500, 206, 27, 21)], amount=2)
    f.shape((176, 150, 104), lines=[(464, 212, 540, 196, 4)], amount=0.6)
    f.shape((176, 150, 104), ellipses=[(541, 197, 5, 5), (543, 212, 2.5, 6)], amount=0.4)
    if bowl:
        for x, y, r, k in ((492, 462, 17, 0.22), (506, 430, 22, 0.16), (496, 396, 26, 0.1)):
            f.shape((240, 240, 238), ellipses=[(x, y, r, r * 1.3)], alpha=k, blur=9, amount=6)
        f.shape((120, 88, 62), [(458, 500), (500, 506), (542, 500), (532, 534), (516, 548), (484, 548), (468, 534)], amount=1.2)
        f.shape((206, 160, 92), ellipses=[(500, 501, 40, 6)], amount=0.6)
        f.shape((178, 92, 80), ellipses=[(463, 528, 13, 9), (537, 528, 13, 9)], amount=1)  # 通红的手指
    else:
        f.shape(sleeve, [(462, 508), (500, 514), (538, 508), (534, 548), (500, 560), (466, 548)], alpha=0.98)
        f.shape(dark, lines=[(500, 514, 500, 556, 4)], alpha=0.6, blur=1.2, amount=2)
    f.save(name)


def master(name):
    f = Figure(300)
    robe, dark, hair, beard = (50, 48, 56), (28, 27, 33), (132, 132, 135), (176, 176, 178)
    # 盘坐，袍子铺开
    f.shape(robe, [(456, 420), (500, 408), (544, 420), (600, 470), (640, 600), (700, 740), (790, 850), (800, 900), (660, 925), (500, 930), (340, 925), (200, 900), (210, 850), (300, 740), (360, 600), (400, 470)])
    f.shape((66, 63, 72), [(410, 470), (376, 580), (330, 720), (350, 800), (440, 816), (500, 790), (490, 720), (456, 620), (440, 520)], alpha=0.9)
    f.shape((66, 63, 72), [(590, 470), (624, 580), (670, 720), (650, 800), (560, 816), (500, 790), (510, 720), (544, 620), (560, 520)], alpha=0.9)
    f.shape(dark, lines=[(400, 560, 360, 780, 5), (600, 560, 640, 780, 5), (330, 860, 670, 862, 6), (440, 640, 470, 770, 4), (560, 640, 530, 770, 4)], alpha=0.55, blur=2, amount=6)
    f.shape((138, 130, 126), ellipses=[(500, 352, 36, 47)], amount=1, wash=0.5)
    f.shape(hair, [(458, 366), (452, 320), (474, 294), (500, 288), (526, 294), (548, 320), (542, 366), (534, 330), (512, 316), (488, 316), (466, 330)], amount=1.5)
    f.shape(beard, [(470, 372), (486, 384), (500, 378), (514, 384), (530, 372), (532, 430), (518, 500), (500, 545), (482, 500), (468, 430)], amount=3)
    # 高冠
    f.shape(dark, [(474, 300), (470, 250), (484, 222), (516, 222), (530, 250), (526, 300), (500, 306)])
    f.shape((176, 150, 104), lines=[(448, 268, 552, 268, 5)], amount=0.6)
    f.save(name)


def rival(name):
    f = Figure(400)
    robe, dark, hair = (74, 68, 66), (38, 35, 38), (25, 24, 28)
    # 背后的剑，剑柄在左肩（他改用左手）
    f.shape(dark, lines=[(600, 268, 408, 640, 11)], amount=1)
    f.shape((130, 104, 70), lines=[(588, 262, 622, 280, 7), (604, 262, 626, 220, 9)], amount=1)
    # 腿和靴
    f.shape(dark, [(452, 700), (500, 690), (498, 800), (490, 900), (446, 900), (444, 800)])
    f.shape(dark, [(548, 700), (500, 690), (502, 800), (516, 900), (560, 900), (558, 800)])
    boots = f.shape((30, 28, 31), [(442, 880), (494, 880), (494, 960), (488, 990), (420, 992), (418, 972), (440, 950)], [(512, 880), (564, 880), (566, 950), (590, 972), (588, 992), (518, 990), (510, 960)])
    yy = np.arange(FH)[:, None]
    mud = mud_stain(yy, 936, 19)
    f.shape(MUD, [(400, 920), (600, 920), (610, 1004), (390, 1004)], clip=boots * mud, alpha=0.88, wash=0.5)
    # 短打袍子
    f.shape(robe, [(470, 340), (500, 332), (530, 340), (588, 362), (596, 430), (566, 530), (578, 640), (600, 770), (540, 790), (500, 780), (460, 790), (400, 770), (422, 640), (434, 530), (404, 430), (412, 362)])
    f.shape(dark, [(434, 524), (500, 534), (566, 524), (568, 560), (500, 570), (432, 560)])
    f.shape(dark, lines=[(500, 575, 498, 775, 5), (456, 590, 438, 765, 4), (544, 590, 562, 765, 4)], alpha=0.5, blur=2, amount=5)
    # 画面左边是他的右手：缩在长袖里，看不见手
    f.shape((60, 55, 55), [(412, 362), (386, 420), (372, 520), (368, 620), (380, 668), (418, 668), (432, 610), (440, 510), (444, 420)])
    # 左手叉在腰带上
    f.shape((60, 55, 55), [(588, 362), (622, 420), (640, 490), (612, 548), (566, 556), (560, 526), (590, 484), (566, 420)])
    f.shape((142, 124, 112), ellipses=[(560, 541, 14, 11)], amount=1)
    f.shape((122, 108, 102), [(484, 316), (516, 316), (522, 348), (500, 362), (478, 348)])
    f.shape(dark, [(478, 334), (500, 372), (522, 334), (538, 346), (504, 420), (496, 420), (462, 346)], alpha=0.85)
    f.shape((142, 128, 120), ellipses=[(500, 284, 34, 43)], amount=1, wash=0.5)
    f.shape(hair, [(462, 298), (456, 258), (474, 232), (500, 224), (526, 232), (544, 258), (538, 298), (532, 268), (514, 262), (496, 252), (476, 268)], amount=3)
    f.shape(hair, [(488, 230), (480, 196), (500, 176), (524, 186), (514, 230)], amount=3)
    f.shape(hair, [(516, 196), (552, 200), (580, 236), (584, 280), (566, 250), (540, 222)], amount=3)
    f.save(name)


JOBS = {
    "title": lambda: title("title"),
    "lamps_lit": lambda: lamp_wall("lamps_lit", "lit"),
    "lamps_out": lambda: lamp_wall("lamps_out", "out"),
    "lamps_fake": lambda: lamp_wall("lamps_fake", "fake"),
    "path_night": lambda: path_night("path_night"),
    "tower_foot": lambda: tower_foot("tower_foot"),
    "hall": lambda: hall("hall"),
    "corridor": lambda: corridor("corridor"),
    "close_lamp": lambda: close_lamp("close_lamp"),
    "close_lamp_sway": lambda: close_lamp("close_lamp_sway", 74),
    "close_candle": lambda: close_candle("close_candle"),
    "xuzhao": lambda: sister("xuzhao", False),
    "xuzhao_bowl": lambda: sister("xuzhao_bowl", True),
    "shizun": lambda: master("shizun"),
    "mengduo": lambda: rival("mengduo"),
}

def run(key):
    JOBS[key]()
    return key


if __name__ == "__main__":
    BG.mkdir(parents=True, exist_ok=True)
    FIG.mkdir(parents=True, exist_ok=True)
    keys = sys.argv[1:] or list(JOBS)
    with ProcessPoolExecutor(max_workers=6) as pool:
        for key in pool.map(run, keys):
            print("画好", key)
