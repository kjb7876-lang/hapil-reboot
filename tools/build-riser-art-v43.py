#!/usr/bin/env python3
"""솟는 먹 그림(src/arcade-v43.js 의 MOTIFS)을 원화 시트에서 오려 굽고, 판정 원을 그 그림에서 다시 뽑는다.

예전 그림은 코드로 그린 단순한 도형(src/ink-motifs-v43.js)이라 판화 같은 보스 그림 옆에서 아이콘처럼 보였다.
원화는 흰 바탕의 먹 그림 시트(사용자 AI 생성, 저장소 밖 작업 폴더)이고 게임에는 구운 결과만 넣는다.

  python3 tools/build-riser-art-v43.py <원화 폴더>            # 그림을 굽고 판정·폭 표를 고친다
  python3 tools/build-riser-art-v43.py <원화 폴더> --only 이름,이름
  python3 tools/build-riser-art-v43.py --check                # 구운 그림과 판정이 맞는지만 본다(원화 없이)

한 장 = 왼쪽 칸은 먹(알파가 먹의 진하기라 흰 데는 바탕이 비친다), 오른쪽 칸은 바깥 윤곽만 따라가는 한지 테.
칸 한 변은 그림 크기(size)의 2*SPAN 배이고 그림은 가운데 놓인다. 판정 원은 바깥 윤곽 안에만 놓는다.
"""
import os
import re
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media/arcade-v43-ink/risers')
ENGINE = os.path.join(ROOT, 'src/arcade-v43.js')
TABLE = os.path.join(ROOT, 'src/ink-risers-v43.js')
CELL, SPAN = 384, 1.15
INK, PAPER = (30, 26, 24), (246, 239, 222)
GRID = {'keep1': (3, 3)}  # 나머지 시트는 4x3

# 종류: (시트, 행, 열, 옵션). size=게임 크기, turn=세울 각도, hollow=속이 빈 그림(구멍을 판정에 넣지 않는다), reach=가장 긴 쪽의 반지름
KINDS = {
    'whirl': ('keep1', 2, 0, dict(size=62)),
    'web': ('keep1', 0, 1, dict(size=66)),
    'orchid': ('keep1', 0, 2, dict(size=58)),
    'chain': ('keep1', 1, 0, dict(size=62, hollow=True)),
    'flame': ('keep1', 1, 2, dict(size=56)),
    'vial': ('keep1', 2, 2, dict(size=58)),
    'heel': ('keep2', 1, 1, dict(size=68, hollow=True)),
    'coin': ('keep2', 1, 2, dict(size=46)),
    'castle': ('keep3', 0, 0, dict(size=78)),
    'candle': ('keep3', 0, 2, dict(size=74)),
    'book': ('keep3', 1, 0, dict(size=62)),
    'rose': ('keep3', 1, 1, dict(size=50)),
    'eye': ('keep3', 1, 3, dict(size=52)),
    'hourglass': ('keep3', 2, 2, dict(size=66)),
    'tower': ('keep3', 2, 3, dict(size=74, hollow=True)),
    'gear': ('keep4', 2, 3, dict(size=54)),
    'mirror': ('keep5', 0, 0, dict(size=72)),
    'sword': ('keep5', 0, 3, dict(size=82, turn=39)),
    'hexagram': ('keep5', 1, 0, dict(size=64)),
}


def label(mask):
    """이어진 덩어리에 번호를 매긴다(8방향, 작은 그림용)."""
    h, w = mask.shape
    out = np.zeros((h, w), np.int32)
    n = 0
    for y, x in zip(*np.nonzero(mask)):
        if out[y, x]:
            continue
        n += 1
        out[y, x] = n
        stack = [(y, x)]
        while stack:
            cy, cx = stack.pop()
            for ny in range(max(0, cy - 1), min(h, cy + 2)):
                for nx in range(max(0, cx - 1), min(w, cx + 2)):
                    if mask[ny, nx] and not out[ny, nx]:
                        out[ny, nx] = n
                        stack.append((ny, nx))
    return out, n


def cut(sheet, row, col, grid):
    """시트에서 한 칸의 물건만 남긴다. 이웃 칸에서 넘어온 조각은 무게중심으로 가른다."""
    gray = sheet.convert('L')
    q = 4
    small = np.asarray(gray.resize((gray.width // q, gray.height // q), Image.BOX))
    near = Image.fromarray(((small < 238) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
    lab, n = label(np.asarray(near) > 0)
    cols, rows = grid
    keep = np.zeros(lab.shape, bool)
    gy, gx = np.mgrid[0:lab.shape[0], 0:lab.shape[1]]
    here = (gy * rows // lab.shape[0] == row) & (gx * cols // lab.shape[1] == col)
    for k in range(1, n + 1):
        ys, xs = np.nonzero(lab == k)
        if np.ptp(ys) > 1.15 * lab.shape[0] / rows or np.ptp(xs) > 1.15 * lab.shape[1] / cols:
            part, m = label((lab == k) & here)  # 이웃 물건과 먹 점으로 이어진 덩어리는 칸 경계에서 자르고 큰 몸만 남긴다
            sizes = np.bincount(part.ravel())
            keep |= part == 1 + int(sizes[1:].argmax()) if m else keep
        elif int(ys.mean() * rows / lab.shape[0]) == row and int(xs.mean() * cols / lab.shape[1]) == col:
            keep |= lab == k
    mask = Image.fromarray((keep * 255).astype(np.uint8)).resize(gray.size, Image.NEAREST).filter(ImageFilter.MaxFilter(5))
    white = Image.new('L', gray.size, 255)
    gray = Image.composite(gray, white, mask)
    box = gray.point(lambda v: 255 if v < 236 else 0).getbbox()
    return gray.crop(box)


def ink(gray):
    """밝기를 먹의 진하기로 바꾼다. 종이의 옅은 얼룩은 버리고 중간 먹은 조금 눌러 준다."""
    a = np.clip((247.0 - np.asarray(gray, np.float32)) / 215.0, 0, 1)
    a = np.clip((a - .03) / .97, 0, 1) ** .92
    return Image.fromarray((a * 255).round().astype(np.uint8))


def place(alpha, opt):
    if opt.get('turn'):
        alpha = alpha.rotate(opt['turn'], resample=Image.BICUBIC, expand=True)
        alpha = alpha.crop(alpha.point(lambda v: 255 if v > 26 else 0).getbbox())
    unit = CELL / (2 * SPAN)
    k = 2 * unit * opt.get('reach', 1) / max(alpha.size)
    alpha = alpha.resize((max(1, round(alpha.width * k)), max(1, round(alpha.height * k))), Image.LANCZOS)
    if k > 1:
        alpha = alpha.filter(ImageFilter.UnsharpMask(1.6, 90, 2))
    out = Image.new('L', (CELL, CELL), 0)
    out.paste(alpha, ((CELL - alpha.width) // 2, (CELL - alpha.height) // 2))
    return out


def solid(alpha, hollow):
    """바깥에서 닿을 수 없는 자리까지 메운 몸. hollow 면 큰 구멍은 비워 둔다."""
    m = alpha.point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(5))
    pad = Image.new('L', (m.width + 2, m.height + 2), 0)
    pad.paste(m, (1, 1))
    if hollow:
        return Image.fromarray((np.asarray(m) > 0).astype(np.uint8) * 255).filter(ImageFilter.MinFilter(3))
    ImageDraw.floodfill(pad, (0, 0), 128)
    body = pad.crop((1, 1, m.width + 1, m.height + 1)).point(lambda v: 0 if v == 128 else 255)
    return body.filter(ImageFilter.MinFilter(5))


def rim(body):
    """바깥 윤곽만 따라가는 한지 테. 안쪽은 비워 바탕이 비치게 둔다."""
    wide = body.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.6))
    return ImageChops.multiply(wide, ImageChops.invert(body.filter(ImageFilter.GaussianBlur(.8))))


def circles(body, limit=11, spill=.045):
    """몸을 채우는 원들. 새로 덮는 넓이가 가장 큰 원부터 고르고, 몸 밖으로는 거의 나가지 않는다."""
    n = 128
    inside = np.asarray(body.resize((n, n), Image.BOX), np.float64) / 255
    outside, left, total = 1 - inside, inside.copy(), inside.sum()
    unit = n / (2 * SPAN)
    yy, xx = np.mgrid[0:n, 0:n]
    yy, xx = np.minimum(yy, n - yy), np.minimum(xx, n - xx)
    discs = []
    for r in np.linspace(.9, .07, 34):
        d = (np.hypot(yy, xx) <= r * unit).astype(np.float64)
        f = np.fft.rfft2(d)
        over = np.fft.irfft2(np.fft.rfft2(outside) * f, (n, n)) / d.sum()
        discs.append((r, f, over <= spill))
    gy, gx = np.mgrid[0:n, 0:n]
    out = []
    while len(out) < limit:
        best = None
        spec = np.fft.rfft2(left)
        for r, f, fits in discs:
            gain = np.where(fits, np.fft.irfft2(spec * f, (n, n)), 0)
            k = int(gain.argmax())
            if best is None or gain.flat[k] > best[0]:
                best = (gain.flat[k], r, k // n, k % n)
        if best[0] < total * .022:
            break
        _, r, cy, cx = best
        left[np.hypot(gy - cy, gx - cx) <= r * unit] = 0
        out.append([round((cx + .5) / unit - SPAN, 2), round((cy + .5) / unit - SPAN, 2), round(r * .95, 2)])
    return out, 1 - left.sum() / total


def covered(hit, size):
    """판정 원들이 덮는 넓이(px^2, 겹침은 한 번만)."""
    n = 220
    yy, xx = np.mgrid[0:n, 0:n] / n * 3 - 1.5
    m = np.zeros((n, n), bool)
    for x, y, r in hit:
        m |= np.hypot(xx - x, yy - y) <= r
    return m.mean() * 9 * size * size


def motif_line(text, kind):
    return re.search(r'\n    ' + kind + r':\{size:(\d+),hit:(\[\[.*?\]\])\}', text)


def fmt(v):
    s = ('%.2f' % v).rstrip('0').rstrip('.')
    return re.sub(r'^(-?)0\.', r'\1.', s) if s not in ('-0', '') else '0'


def bake(kind, folder):
    name, row, col, opt = KINDS[kind]
    sheet = Image.open(os.path.join(folder, name + '.png')).convert('RGB')
    alpha = place(ink(cut(sheet, row, col, GRID.get(name, (4, 3)))), opt)
    body = solid(alpha, opt.get('hollow'))
    pic = Image.new('RGBA', (CELL * 2, CELL), PAPER + (0,))
    left = Image.new('RGBA', (CELL, CELL), INK + (0,))
    left.putalpha(alpha)
    right = Image.new('RGBA', (CELL, CELL), PAPER + (0,))
    right.putalpha(rim(body))
    pic.paste(left, (0, 0))
    pic.paste(right, (CELL, 0))
    os.makedirs(OUT, exist_ok=True)
    pic.save(os.path.join(OUT, kind + '.webp'), quality=82, alpha_quality=88, method=6)
    return body, opt


def main(argv):
    only = None
    if '--only' in argv:
        k = argv.index('--only')
        only = argv[k + 1].split(',')
        del argv[k:k + 2]
    check = '--check' in argv
    args = [a for a in argv if not a.startswith('--')]
    text = open(ENGINE, encoding='utf8').read()
    if check:
        bad = 0
        for kind in KINDS:
            f = os.path.join(OUT, kind + '.webp')
            alpha = Image.open(f).convert('RGBA').crop((0, 0, CELL, CELL)).getchannel('A')
            body = np.asarray(solid(alpha, KINDS[kind][3].get('hollow'))) > 0
            m = motif_line(text, kind)
            yy, xx = np.mgrid[0:CELL, 0:CELL] * (2 * SPAN / CELL) - SPAN
            on = np.zeros((CELL, CELL), bool)
            for x, y, r in eval(m.group(2)):
                on |= np.hypot(xx - x, yy - y) <= r
            air = (on & ~body).sum() / on.sum()
            cover = (on & body).sum() / body.sum()
            flag = air > .1 or cover < .7
            bad += flag
            print('%-10s 허공 %4.1f%%  덮음 %4.1f%%%s' % (kind, air * 100, cover * 100, '  <-- 어긋남' if flag else ''))
        return 1 if bad else 0
    folder = args[0]
    sizes = {}
    for kind in only or KINDS:
        body, opt = bake(kind, folder)
        hit, cover = circles(body)
        m = motif_line(text, kind)
        old = eval(m.group(2))
        size = opt['size']
        a, b = covered(old, int(m.group(1))), covered(hit, size)
        box = body.getbbox()
        unit = CELL / (2 * SPAN)
        ext = [box[0] / unit - SPAN, box[1] / unit - SPAN, box[2] / unit - SPAN, box[3] / unit - SPAN]
        sizes[kind] = ext
        line = '\n    %s:{size:%d,hit:[%s]}' % (kind, size, ','.join('[%s]' % ','.join(fmt(v) for v in c) for c in hit))
        text = text[:m.start()] + line + text[m.end():]
        print('%-10s 원 %2d개 덮음 %3d%%  판정 넓이 %5d -> %5d (%+.0f%%)  파일 %d KB' % (
            kind, len(hit), cover * 100, a, b, (b / a - 1) * 100, os.path.getsize(os.path.join(OUT, kind + '.webp')) // 1024))
    open(ENGINE, 'w', encoding='utf8').write(text)
    if os.path.exists(TABLE):
        t = open(TABLE, encoding='utf8').read()
        m = re.search(r'/\* boxes \*/\{(.*?)\}/\* end \*/', t, re.S)
        now = dict(re.findall(r'(\w+):(\[[^\]]*\])', m.group(1)))
        for kind, e in sizes.items():
            now[kind] = '[%s]' % ','.join(fmt(v) for v in e)
        body = ','.join('%s:%s' % (k, now[k]) for k in KINDS if k in now)
        open(TABLE, 'w', encoding='utf8').write(t[:m.start()] + '/* boxes */{' + body + '}/* end */' + t[m.end():])
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
