#!/usr/bin/env python3
"""규칙 화면의 그림 열두 칸을 굽는다(media/arcade-v43-ink/rule-cards.webp, 4×3 칸, 한 칸 360×232).

게임에 이미 있는 먹 그림(영웅·탄·붓 자국·하트·솟는 그림)만 모아 그린다. 순서는 src/arcade-rule-cards-v43.js 의 CARDS 와 같다.

  PYTHONDONTWRITEBYTECODE=1 python3 tools/build-rule-cards-v43.py [--preview 미리보기.jpg]
"""
import argparse, math, os, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INK = os.path.join(ROOT, 'media', 'arcade-v43-ink')
W, H, K = 360, 232, 1
DARK, RED, PALE = (28, 23, 20), (178, 48, 34), (247, 240, 225)


def load(name): return Image.open(os.path.join(INK, name)).convert('RGBA')


def trim(im):
    box = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    return im.crop(box)


HERO, BRUSH, SHOTS, FX = load('hero-memory-sheet.webp'), load('brush-kit.webp'), load('shot-art.webp'), load('fx-kit.webp')
SHOT = 'yarn needle rocket spike comet horn claw eye bell coin crown hourglass key lips mask rose sabre arrow sickle ticket fang fan tusk fly egg web leaf feather moon chain clock gem hexagon star kunai gear skull ghost pen'.split()


def shot(name):
    i = SHOT.index(name)
    return trim(SHOTS.crop((i % 8 * 192, i // 8 * 192, i % 8 * 192 + 192, i // 8 * 192 + 192)))


def hero(frame=0): return trim(HERO.crop((frame * HERO.height, 0, frame * HERO.height + HERO.height, HERO.height)).resize((128, 128), Image.LANCZOS))


def fade(im, k):
    im = im.copy(); im.putalpha(im.getchannel('A').point(lambda v: int(v * k))); return im


def tint(im, color):
    out = Image.new('RGBA', im.size, color + (0,)); out.putalpha(im.getchannel('A')); return out


def rim(im, r=3, color=PALE):
    """한지 테: 모양을 따라 r 픽셀"""
    big = Image.new('RGBA', (im.width + r * 4, im.height + r * 4)); big.paste(im, (r * 2, r * 2))
    a = big.getchannel('A').filter(ImageFilter.MaxFilter(r * 2 + 1)).filter(ImageFilter.GaussianBlur(.8))
    out = Image.new('RGBA', big.size, color + (0,)); out.putalpha(a); out.alpha_composite(big); return out


class Card:
    def __init__(self, seed):
        self.im = Image.new('RGBA', (W, H)); self.r = random.Random(seed)

    def put(self, im, x, y, tall=None, wide=None, turn=0, alpha=1.0, edge=0):
        if tall or wide:
            k = tall / im.height if tall else wide / im.width
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        if edge: im = rim(im, edge)
        if turn: im = im.rotate(turn, Image.BICUBIC, expand=True)
        if alpha < 1: im = fade(im, alpha)
        self.im.alpha_composite(im, (0, 0)) if False else self._paste(im, round(x - im.width / 2), round(y - im.height / 2))

    def _paste(self, im, x, y):
        layer = Image.new('RGBA', (W, H)); layer.paste(im, (x, y)); self.im.alpha_composite(layer)

    def stroke(self, pts, width, color=DARK, alpha=1.0, dry=0.0, taper=True):
        """붓 한 획: 처음은 둥글고 끝은 뾰족하게. dry 는 갈필"""
        S = 3; m = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(m); n = 160
        for i in range(n + 1):
            t = i / n; x, y = bez(pts, t); q = width * S / 2 * ((math.sin(min(1, t * 6 + .25) * math.pi / 2)) * (1 - t ** 2.4 * .92) if taper else 1) * (1 + .1 * math.sin(t * 23 + width))
            d.ellipse((x * S - q, y * S - q, x * S + q, y * S + q), fill=255)
        m = m.resize((W, H), Image.LANCZOS); a = np.asarray(m, dtype=np.float32) / 255
        if dry:
            rng = np.random.default_rng(int(width * 10) + len(pts)); g = np.asarray(Image.fromarray((rng.random((H, W // 14 + 2)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC), dtype=np.float32) / 255
            a = a * np.clip((g - dry * .55) * 4, 0, 1)
        out = Image.new('RGBA', (W, H), color + (0,)); out.putalpha(Image.fromarray((a * alpha * 255).astype('uint8'))); self.im.alpha_composite(out)

    def wash(self, poly, color=RED, alpha=.42, soft=5, rough=4):
        S = 2; m = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(m); pts = []
        for i in range(len(poly)):
            (x0, y0), (x1, y1) = poly[i], poly[(i + 1) % len(poly)]; n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 9))
            for j in range(n): t = j / n; pts.append(((x0 + (x1 - x0) * t + self.r.uniform(-rough, rough) * .6) * S, (y0 + (y1 - y0) * t + self.r.uniform(-rough, rough) * .6) * S))
        d.polygon(pts, fill=255); m = m.filter(ImageFilter.GaussianBlur(2)).resize((W, H), Image.LANCZOS); a = np.asarray(m, dtype=np.float32) / 255
        edge = a - np.asarray(m.filter(ImageFilter.GaussianBlur(soft)), dtype=np.float32) / 255
        rng = np.random.default_rng(self.r.randint(0, 9999)); g = np.asarray(Image.fromarray((rng.random((9, 13)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC), dtype=np.float32) / 255
        a = np.clip(a * (.74 + .4 * g) + np.clip(edge, 0, 1) * .6, 0, 1.25) * alpha  # 물기가 마르며 가장자리가 짙어진다
        out = Image.new('RGBA', (W, H), color + (0,)); out.putalpha(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))); self.im.alpha_composite(out)

    def dot(self, x, y, r=7):
        """피격점: 게임과 같은 붉은 점과 한지 테"""
        S = 4; m = Image.new('RGBA', (W * S, H * S)); d = ImageDraw.Draw(m)
        for q, c in ((r + 3.2, PALE + (255,)), (r, RED + (255,)), (r * .42, (246, 214, 196, 255))): d.ellipse(((x - q) * S, (y - q) * S, (x + q) * S, (y + q) * S), fill=c)
        self.im.alpha_composite(m.resize((W, H), Image.LANCZOS))

    def bullet(self, x, y, r=11, alpha=1.0, seed=0):
        S = 4; m = Image.new('RGBA', (int(r * 2.8) * S,) * 2); d = ImageDraw.Draw(m); c = m.width / 2; rr = random.Random(seed or int(x * 7 + y))
        def blob(q, color):
            pts = []
            n = 28 if r < 20 else 72; wob = [rr.uniform(0, math.tau) for _ in range(4)]
            for i in range(n): t = i / n * math.tau; k = q * S * (1 + sum(math.sin(t * f + w) for f, w in zip((3, 5, 8, 13), wob)) * .011); pts.append((c + math.cos(t) * k, c + math.sin(t) * k))
            d.polygon(pts, fill=color)
        blob(r + 2.6, PALE + (255,)); blob(r, DARK + (255,)); d.ellipse((c - r * .5 * S, c - r * .62 * S, c + r * .02 * S, c - r * .18 * S), fill=(150, 140, 126, 150))
        m = m.resize((m.width // S,) * 2, Image.LANCZOS); self.put(m, x, y, alpha=alpha)


def bez(p, t):
    p = [tuple(q) for q in p]
    while len(p) > 1: p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(p, p[1:])]
    return p[0]


def heart(size, color=RED):
    im = trim(load('hud/heart.webp')); px = np.asarray(im, dtype=np.float32); lum = px[..., :3].mean(-1, keepdims=True) / 255
    rgb = np.array(color, np.float32) * (1 - lum) + np.array((255, 226, 210), np.float32) * lum
    im = Image.fromarray(np.concatenate([rgb, px[..., 3:]], -1).astype('uint8'), 'RGBA'); return im.resize((size, round(size * im.height / im.width)), Image.LANCZOS)


def stamp(ch, size, color=RED, filled=True):
    """낙관: 새긴 네모 도장"""
    S = 4; n = size * S; m = Image.new('L', (n, n)); d = ImageDraw.Draw(m); r = random.Random(size + ord(ch[0]))
    edge = lambda a, b, k: a + (b - a) * k
    pts = [(edge(3, n - 3, i / 12) , 3 + r.uniform(0, 5)) for i in range(13)] + [(n - 3 - r.uniform(0, 5), edge(3, n - 3, i / 12)) for i in range(13)] + [(edge(n - 3, 3, i / 12), n - 3 - r.uniform(0, 5)) for i in range(13)] + [(3 + r.uniform(0, 5), edge(n - 3, 3, i / 12)) for i in range(13)]
    d.polygon(pts, fill=255)
    from PIL import ImageFont
    f = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', round(n * .74)); b = d.textbbox((0, 0), ch, font=f)
    d.text(((n - b[2] - b[0]) / 2, (n - b[3] - b[1]) / 2), ch, font=f, fill=0, stroke_width=round(n * .018), stroke_fill=0)
    if not filled: inv = Image.new('L', (n, n)); inv.paste(m); m = inv
    out = Image.new('RGBA', (n, n), color + (0,)); out.putalpha(m); return out.resize((size, size), Image.LANCZOS)


CLOUD = load('hero-cloud-sheet.webp')


def hero_on(c, x, y, tall=132, frame=0, alpha=1.0, cloud=True, dot=True):
    """구름을 탄 영웅과 붉은 피격점. (x, y) = 피격점"""
    im = hero(frame); k = tall / 110
    if cloud: c.put(trim(CLOUD.crop((0, 0, 128, 64))), x, y + 34 * k, wide=70 * k, alpha=alpha, edge=2)
    c.put(im, x, y - 9 * k, tall=tall, alpha=alpha, edge=2)
    if dot: c.dot(x, y, 5.6 * min(1.25, k))


def needles(c, x, top, bottom, step=34, alpha=.95):
    """영웅의 사격: 위로 나가는 붉은 바늘"""
    y = bottom
    while y > top:
        c.stroke([(x, y), (x, y - 21)], 4.6, RED, alpha); y -= step


def arrow(c, pts, width=8, color=DARK, alpha=.92, head=22):
    """붓 화살표: 가늘게 들어가 굵어지는 획과 한 번에 찍은 촉"""
    S = 4; m = Image.new('L', (W * S, H * S)); d = ImageDraw.Draw(m); n = 140; stop = .9
    for i in range(n + 1):
        t = i / n; x, y = bez(pts, t * stop); q = width * S / 2 * (.28 + .72 * t ** .8) * (1 + .08 * math.sin(t * 19))
        d.ellipse((x * S - q, y * S - q, x * S + q, y * S + q), fill=255)
    (x1, y1), (x0, y0) = bez(pts, stop), bez(pts, stop - .06); a = math.atan2(y1 - y0, x1 - x0); u, v = math.cos(a), math.sin(a)
    at = lambda f, k: ((x1 + u * f - v * k) * S, (y1 + v * f + u * k) * S)
    d.polygon([at(head, 0), at(head * .3, head * .3), at(-head * .42, head * .56), at(-head * .1, head * .12), at(-head * .12, -head * .14), at(-head * .36, -head * .5), at(head * .34, -head * .26)], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(3)).point(lambda k: max(0, min(255, (k - 96) * 4))).resize((W, H), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), color + (0,)); out.putalpha(m.point(lambda k: int(k * alpha))); c.im.alpha_composite(out)


def crack(c, x, y, r):
    for pts in ([(x - r * .1, y - r * .95), (x + r * .22, y - r * .45), (x - r * .16, y - r * .1), (x + r * .18, y + r * .35), (x - r * .05, y + r * .9)], [(x + r * .1, y - r * .2), (x + r * .5, y - r * .1), (x + r * .85, y - r * .3)], [(x - r * .02, y + r * .1), (x - r * .45, y + r * .3), (x - r * .8, y + r * .2)]):
        for a, b in zip(pts, pts[1:]): c.stroke([a, b], 4.2, PALE, 1, taper=False)


def move(c):
    hero_on(c, 78, 146, 104, 4, .3, dot=False)
    arrow(c, [(112, 188), (150, 222), (206, 214)], 9)
    needles(c, 262, 6, 74); hero_on(c, 262, 146, 132, 0)


def point(c):
    hero_on(c, 180, 128, 214, 0, cloud=False)
    for x, y, r in ((116, 60, 14), (244, 88, 14), (110, 160, 14), (250, 182, 14), (302, 44, 11), (58, 112, 11), (306, 132, 11), (52, 196, 11)): c.bullet(x, y, r)


def warn(c):
    lane = lambda x: [(x, 14), (x + 84, 12), (x + 86, 218), (x - 2, 219)]
    c.wash(lane(40), alpha=.52); c.wash(lane(236), alpha=.6)
    spear = trim(load('risers/spear.webp').crop((0, 0, 384, 384))); c.put(spear, 278, 116, tall=206, edge=3)
    arrow(c, [(146, 118), (176, 112), (214, 118)], 10)


def depth(c):
    """옅은 그림자는 지나가도 괜찮고, 붉은 물은 짙은 쪽부터(획 하나, 둘, 셋의 차례로) 맞는다"""
    spear = trim(load('risers/spear.webp').crop((0, 0, 384, 384))); c.put(spear, 82, 116, tall=214, alpha=.32)
    hero_on(c, 82, 142, 112, 0)
    for i, (x, a) in enumerate(((172, .92), (236, .5), (300, .24))):
        c.wash([(x, 16), (x + 50, 14), (x + 52, 217), (x - 2, 218)], alpha=a)
        for j in range(i + 1): c.stroke([(x + 9, 46 + j * 17), (x + 26, 44 + j * 17), (x + 43, 46 + j * 17)], 7, DARK, .95)


def graze(c):
    needles(c, 126, 4, 60)
    hero_on(c, 126, 138, 138, 0)
    for x, y in ((82, 92), (86, 168), (172, 110), (168, 186), (36, 46), (216, 38), (34, 132)): c.bullet(x, y, 12)
    for a, b in (((98, 106), (111, 118)), ((101, 158), (112, 149)), ((157, 120), (143, 127)), ((154, 174), (141, 160))): c.stroke([a, b], 5, RED, .95)
    arrow(c, [(206, 150), (232, 140), (262, 146)], 8, head=19); c.put(stamp('爆', 64), 312, 146)


def collect(c):
    for i in range(9): c.stroke([(14 + i * 38, 94 + math.sin(i) * 1.5), (42 + i * 38, 93 + math.cos(i * 2) * 1.5)], 5, RED, .85)
    for x, y, bx, by, s in ((52, 196, 60, 120, 38), (118, 156, 124, 108, 32), (180, 206, 180, 150, 40), (244, 158, 236, 108, 32), (310, 198, 296, 118, 38)):
        c.stroke([(x, y - 14), (bx, by), (180 + (x - 180) * .24, 100)], 8, RED, .3); c.put(heart(s), x, y, edge=2)
    hero_on(c, 180, 56, 92, 0)


def seal(c):
    boss = Image.open(os.path.join(INK, 'bosses', '07.webp')).convert('RGBA'); c.put(boss, 68, 116, tall=170, alpha=.55)
    for i, x in enumerate((134, 184, 234)): c.put(stamp('封', 48), x, 118 + (-3, 4, -2)[i], turn=(-5, 3, -2)[i])
    arrow(c, [(264, 120), (276, 116), (290, 119)], 8, head=17); c.put(heart(56), 328, 120, edge=3)


def focus(c):
    dial = FX.crop((4, 364, 259, 614)); c.put(trim(dial), 180, 118, tall=218, alpha=.36)
    for x, y in ((116, 40), (120, 90), (116, 140), (120, 192), (242, 48), (238, 98), (244, 148), (238, 196), (66, 66), (62, 168), (298, 70), (300, 172)):
        c.bullet(x, y, 11)
    hero_on(c, 180, 146, 118, 0)


def bomb(c):
    ink = load('finish-ink.webp'); c.put(trim(ink.crop((0, 1000, 512, 1512))), 180, 116, tall=226, alpha=.42); c.put(trim(ink.crop((512, 1000, 1024, 1512))), 180, 116, tall=232, alpha=.8, turn=24)
    for x, y, a in ((36, 46, .22), (70, 180, .16), (322, 58, .2), (300, 184, .15), (18, 116, .5), (342, 122, .5)): c.bullet(x, y, 12, a)
    hero_on(c, 180, 128, 128, 0)


def cracked(c):
    needles(c, 163, 106, 152, 28); needles(c, 197, 102, 148, 28)
    c.bullet(180, 54, 43); crack(c, 180, 54, 41)
    for x, y in ((84, 112), (276, 112), (62, 46)): c.bullet(x, y, 10)
    for a, b in (((134, 82), (102, 102)), ((226, 82), (258, 102)), ((128, 51), (82, 47))): c.stroke([a, b], 4, DARK, .4)
    hero_on(c, 180, 168, 92, 0)


def riser(c):
    c.wash([(198, 8), (310, 10), (312, 224), (196, 224)], alpha=.42)
    bamboo = trim(load('risers/bamboo.webp').crop((0, 0, 384, 384))); c.put(bamboo, 254, 140, tall=180, edge=3)
    hero_on(c, 84, 124, 122, 6); arrow(c, [(168, 188), (142, 202), (108, 200)], 9, head=20)


def heal(c):
    gate = Image.open(os.path.join(INK, 'chapters', 'ch-3.webp')).convert('RGBA'); gate = gate.crop((170, 0, 610, 168)); g = np.asarray(gate).astype(np.float32)
    ease = lambda n, k: np.clip(np.minimum(np.linspace(0, k, n), np.linspace(k, 0, n)), 0, 1)
    g[..., 3] *= ease(g.shape[1], 3.2) * ease(g.shape[0], 5)[:, None] * .62  # 네 가장자리가 모두 종이로 스민다(오른쪽이 잘린 그림으로 보였다)
    c.put(Image.fromarray(g.astype('uint8'), 'RGBA'), 180, 116, tall=134)
    for i, x in enumerate((124, 180, 236)): c.put(heart(44) if not i else tint(heart(44), (120, 106, 90)), x, 42, alpha=.45 if i else 1, edge=2)
    arrow(c, [(180, 80), (185, 104), (180, 128)], 10, head=20)
    for x in (124, 180, 236): c.put(heart(48), x, 184, edge=2)


CARDS = (move, point, warn, depth, graze, collect, seal, focus, bomb, cracked, riser, heal)  # 순서 = src/arcade-rule-cards-v43.js


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--preview', default=''); o = ap.parse_args()
    sheet = Image.new('RGBA', (W * 4, H * 3))
    for i, draw in enumerate(CARDS):
        c = Card(i + 1); draw(c); sheet.paste(c.im, (i % 4 * W, i // 4 * H))
    path = os.path.join(INK, 'rule-cards.webp'); sheet.save(path, quality=82, alpha_quality=88, method=6)
    if o.preview:
        bg = Image.new('RGB', sheet.size, (243, 234, 216)); bg.paste(sheet, (0, 0), sheet); d = ImageDraw.Draw(bg)
        for i in range(12): d.rectangle((i % 4 * W, i // 4 * H, i % 4 * W + W - 1, i // 4 * H + H - 1), outline=(120, 104, 86))
        bg.save(o.preview, quality=90)
    print(sheet.size, os.path.getsize(path), 'bytes')


if __name__ == '__main__':
    main()
