#!/usr/bin/env python3
"""사용자의 스토리월드(m0 저장소) 원화를 농묵·담묵으로 바꾸고 붓결을 얹어 이야기 장면의 먹 그림으로 굽는다.

memorial-chair.webp  14스테이지를 깬 뒤 남는 빈 의자(r523/chair-w)와 졸업사진(여기서 직접 그린다, 학사모를 쓴 넷).
                     칸 크기는 src/arcade-cues-v43.js 의 MEMORIAL_CELLS 와 같아야 한다.
swamp-hands.webp     3스테이지 뿔악마의 늪에서 솟는 손 셋(r1674/water-hands). 칸은 src/ink-hazards-v43.js 의 HANDS 와 같아야 한다.
쓰기: python3 tools/build-story-ink-v43.py <m0 저장소 경로> [chair|hands]
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'media/arcade-v43-ink'
INK, PAPER = np.array([29, 26, 32], float), np.array([255, 246, 226], float)
CHAIR, PHOTO = (190, 316), (172, 132)          # 두 칸의 크기(px)
PAD = 7                                        # 손 둘레의 한지 테가 들어갈 여백
rng = np.random.default_rng(1224)


def grain(w, h, along, seed):
    """붓결: 결 방향으로 길게 이어진 고른 잡음 0..1"""
    r = np.random.default_rng(seed)
    n = Image.fromarray((r.random((h if along == 'x' else max(2, h // 26), max(2, w // 26) if along == 'x' else w)) * 255).astype('uint8'))
    return np.asarray(n.resize((w, h), Image.BICUBIC), float) / 255


def rim(rgba, grow, soft):
    """몸을 따라가는 한지 테"""
    a = Image.fromarray(rgba[..., 3].astype('uint8'))
    wide = np.asarray(a.filter(ImageFilter.MaxFilter(grow * 2 + 1)).filter(ImageFilter.GaussianBlur(soft)), float) / 255
    body = rgba[..., 3:] / 255
    out = np.zeros_like(rgba)
    alpha = body[..., 0] + wide * .92 * (1 - body[..., 0])
    out[..., :3] = (rgba[..., :3] * body + PAPER * (wide * .92 * (1 - body[..., 0]))[..., None]) / np.maximum(alpha, 1e-6)[..., None]
    out[..., 3] = alpha * 255
    return out


def chair(src):
    im = Image.open(src).convert('RGBA')
    box = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(box)
    pad = 12
    k = min((CHAIR[0] - pad * 2) / im.width, (CHAIR[1] - pad * 2) / im.height)
    w, h = round(im.width * k), round(im.height * k)
    # 투명한 둘레의 검은 물이 섞이지 않게 미리 곱해 키운다
    a = np.asarray(im, float)
    pre = np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]]).clip(0, 255).astype('uint8')
    big = np.dstack([np.asarray(Image.fromarray(pre[..., c]).resize((w, h), Image.LANCZOS), float) for c in range(4)])
    alpha = big[..., 3] / 255
    lum = (big[..., :3] @ [.299, .587, .114]) / np.maximum(big[..., 3], 1) * 255 / 255
    body = lum[alpha > .8]
    lo, hi = np.percentile(body, 4), np.percentile(body, 97)
    t = ((lum - lo) / max(1, hi - lo)).clip(0, 1)
    soft = np.asarray(Image.fromarray((t * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5)), float) / 255
    t = (t + (t - soft) * 1.3).clip(0, 1)               # 널빤지 사이 홈과 모서리를 또렷하게
    g = grain(w, h, 'y', 3) * .55 + grain(w, h, 'x', 4) * .45
    dry = np.clip((g - .5) / .22, 0, 1)                                 # 0 = 먹이 밴 결, 1 = 붓이 비껴간 결
    wet = (t ** 1.25) * (.34 + .5 * dry)                                # 빛 받는 면일수록 마른 붓결이 드러난다
    wet = wet.clip(0, .8)
    rgb = INK + (PAPER - INK) * wet[..., None]
    out = np.zeros((CHAIR[1], CHAIR[0], 4))
    x, y = (CHAIR[0] - w) // 2, (CHAIR[1] - h) // 2
    out[y:y + h, x:x + w, :3] = rgb
    out[y:y + h, x:x + w, 3] = np.clip((alpha - .3) / .45, 0, 1) * 255
    return rim(out, 4, 1.6)


def photo():
    S, (W, H) = 4, PHOTO
    pad = 11
    base = Image.new('L', (W * S, H * S), 0)
    d = ImageDraw.Draw(base)
    x0, y0, x1, y1 = pad * S, pad * S, (W - pad) * S, (H - pad) * S
    ink = Image.new('L', base.size, 0)                  # 0 = 종이, 255 = 가장 짙은 먹
    g = ImageDraw.Draw(ink)
    cx = [W * f * S for f in (.26, .42, .58, .74)]
    for n in (1, 2, 0, 3):                              # 뒷줄 둘을 먼저, 앞줄 둘을 나중에
        x, y = cx[n], (H * (.44 if n in (1, 2) else .5)) * S
        tone = 205 if n in (0, 3) else 165
        g.polygon([(x - 17 * S, y1), (x - 14 * S, y + 17 * S), (x - 5 * S, y + 9 * S), (x + 5 * S, y + 9 * S), (x + 14 * S, y + 17 * S), (x + 17 * S, y1)], fill=tone)   # 가운
        g.polygon([(x - 4 * S, y + 10 * S), (x, y + 23 * S), (x + 4 * S, y + 10 * S)], fill=30)                                                                      # 깃 사이
        g.ellipse((x - 7 * S, y - 8 * S, x + 7 * S, y + 9 * S), fill=78)                                                                                            # 얼굴
        g.pieslice((x - 7.6 * S, y - 9.5 * S, x + 7.6 * S, y + 6 * S), 180, 360, fill=235)                                                                          # 머리칼
        g.polygon([(x - 14 * S, y - 9 * S), (x, y - 15 * S), (x + 14 * S, y - 9 * S), (x, y - 4 * S)], fill=250)                                                    # 학사모
        g.line([(x + 10 * S, y - 9 * S), (x + 11 * S, y + 2 * S)], fill=240, width=int(1.3 * S))                                                                     # 술
    # 붓으로 그린 듯: 윤곽을 잘게 흔들고, 가장자리에는 물이 말라 고인 먹
    flat = np.asarray(ink.filter(ImageFilter.GaussianBlur(S * .5)), float)
    yy, xx = np.mgrid[0:H * S, 0:W * S]
    wob = lambda seed: np.asarray(Image.fromarray((np.random.default_rng(seed).random((H // 5, W // 5)) * 255).astype('uint8')).resize((W * S, H * S), Image.BICUBIC), float) / 255 - .5
    flat = flat[np.clip(yy + wob(5) * 5 * S, 0, H * S - 1).astype(int), np.clip(xx + wob(6) * 5 * S, 0, W * S - 1).astype(int)]
    wide = np.asarray(Image.fromarray(flat.astype('uint8')).filter(ImageFilter.GaussianBlur(S * 2.2)), float)
    pic = np.clip(flat * (.8 + .32 * wob(7)) + np.clip(flat - wide, 0, 255) * .7, 0, 255) / 255
    u, v = (xx / S - W / 2) / (W / 2 - pad), (yy / S - H / 2) / (H / 2 - pad)
    fade = np.clip((np.maximum(np.abs(u), np.abs(v)) - .62) / .38, 0, 1)
    wash = .12 + .2 * fade ** 2 + .1 * grain(W * S, H * S, 'x', 9)          # 바랜 종이의 담묵
    pic = np.maximum(pic * .93, wash)
    inside = Image.new('L', base.size, 0)
    ImageDraw.Draw(inside).rectangle((x0, y0, x1, y1), fill=255)
    # 테두리: 굵기가 고르지 않은 붓 획 넷
    frame = Image.new('L', base.size, 0)
    f = ImageDraw.Draw(frame)
    for k, (ax, ay, bx, by) in enumerate([(x0 - 9, y0, x1 + 14, y0 + 5), (x1, y0 - 12, x1 - 4, y1 + 9), (x1 + 11, y1, x0 - 14, y1 - 4), (x0 + 3, y1 + 11, x0, y0 - 8)]):
        n = 60
        for i in range(n + 1):
            q = i / n
            r = S * (3.3 + 1.1 * np.sin(q * 3.1 + k) + .5 * np.sin(q * 23 + k * 2)) * (1 - .28 * q)
            x, y = ax + (bx - ax) * q, ay + (by - ay) * q
            f.ellipse((x - r, y - r, x + r, y + r), fill=255)
    fr = np.asarray(frame.filter(ImageFilter.GaussianBlur(1.6)), float) / 255
    dry = grain(W * S, H * S, 'x', 21) * grain(W * S, H * S, 'y', 22)
    fr = fr * (1 - .55 * (dry > .42))
    dark = np.maximum(pic * (np.asarray(inside, float) / 255), fr * .97)
    alpha = np.maximum(np.asarray(inside, float) / 255, fr)
    rgb = INK + (np.array([239, 226, 198]) - INK) * (1 - dark)[..., None]
    big = np.dstack([rgb, alpha * 255]).clip(0, 255)
    pre = np.dstack([big[..., :3] * big[..., 3:] / 255, big[..., 3]]).astype('uint8')
    small = np.dstack([np.asarray(Image.fromarray(pre[..., c]).resize(PHOTO, Image.LANCZOS), float) for c in range(4)])
    small[..., :3] = small[..., :3] / np.maximum(small[..., 3:], 1) * 255
    return rim(small.clip(0, 255), 3, 1.3)


# 손마다 (오려 낼 다각형, 원화 좌표). 물결 타원은 반투명이라 짙기로 걸러 낸다.
THUMB = [(150, 286), (190, 292), (203, 300), (214, 316), (223, 331), (219, 341), (204, 341), (186, 332)]
GRASP = [
    [(0, 180), (110, 180), (130, 258), (168, 270), (182, 290), *THUMB[1:], (180, 330), (184, 380), (206, 418), (0, 418)],
    [(148, 0), (400, 0), (400, 130), (332, 170), (332, 214), (318, 226), (322, 376), (196, 380), (190, 342), *THUMB[:1:-1], (188, 288), (184, 268), (150, 200)],
    [(322, 206), (512, 206), (512, 420), (314, 420), (320, 388), (330, 372), (326, 330)],
]


def hands(src):
    im = Image.open(src).convert('RGBA')
    cells = []
    for poly in GRASP:
        K = 4                                           # 오린 선이 계단지지 않게 네 배로 그려 줄인다
        mask = Image.new('L', (im.width * K, im.height * K), 0)
        ImageDraw.Draw(mask).polygon([(x * K, y * K) for x, y in poly], fill=255)
        a = np.asarray(im, float)
        body = np.clip((a[..., 3] - 150) / 70, 0, 1) * np.asarray(mask.resize(im.size, Image.LANCZOS), float) / 255
        ys, xs = np.nonzero(body > .3)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        lum, alpha = (a[..., :3] @ [.299, .587, .114])[y0:y1, x0:x1], body[y0:y1, x0:x1]
        h, w = lum.shape
        flat = np.where(alpha > .3, lum, 128)
        near = np.asarray(Image.fromarray(flat.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(9)), float)
        fine = np.asarray(Image.fromarray(flat.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7)), float)
        t = ((fine - 24) / 172).clip(0, 1) + (fine - near) / 255 * 1.1        # 살은 밝은 한지, 물풀과 그늘은 먹
        t = (t + (grain(w, h, 'y', 31) - .5) * .26).clip(0, 1)
        t = np.interp(t, [0, .2, .42, .6, 1], [0, .04, .34, .78, 1])            # 농묵·중묵·담묵·종이로 갈라 붓으로 그린 듯
        out = np.zeros((h + PAD * 2, w + PAD * 2, 4))
        out[PAD:PAD + h, PAD:PAD + w, :3] = INK + (np.array([240, 228, 203]) - INK) * t[..., None]
        out[PAD:PAD + h, PAD:PAD + w, 3] = alpha * 255
        out = rim(out, 3, 1.4)
        out[..., 3] *= np.clip((out.shape[0] - 4 - np.arange(out.shape[0])) / 34, 0, 1)[:, None]   # 손목 밑동은 늪에 잠긴다
        cells.append(out)
    sheet = np.zeros((max(c.shape[0] for c in cells), sum(c.shape[1] for c in cells), 4))
    x, table = 0, []
    for c in cells:
        sheet[:c.shape[0], x:x + c.shape[1]] = c
        table.append([x, 0, c.shape[1], c.shape[0]])
        x += c.shape[1]
    print('HANDS =', table)
    return sheet


def save(name, sheet):
    path = OUT / name
    Image.fromarray(sheet.clip(0, 255).astype('uint8'), 'RGBA').save(path, quality=88, alpha_quality=92, method=6)
    print(path.relative_to(ROOT), sheet.shape[1], sheet.shape[0], path.stat().st_size)


def main():
    assets = Path(sys.argv[1] if len(sys.argv) > 1 else '/home/user/m0') / 'r96/runtime-text/assets'
    only = sys.argv[2] if len(sys.argv) > 2 else ''
    if only in ('', 'chair'):
        sheet = np.zeros((CHAIR[1], CHAIR[0] + PHOTO[0], 4))
        sheet[:, :CHAIR[0]] = chair(assets / 'r523/chair-w.webp')
        sheet[:PHOTO[1], CHAIR[0]:] = photo()
        save('memorial-chair.webp', sheet)
    if only in ('', 'hands'):
        save('swamp-hands.webp', hands(assets / 'r1674/water-hands.webp'))


if __name__ == '__main__':
    main()
