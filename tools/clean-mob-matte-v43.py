#!/usr/bin/env python3
"""28스테이지 잡몹 두 장(타락천사의 그림자·기사)의 바탕 구름을 걷는다.
원화는 회색 구름을 배경으로 그려져 있어, 먹으로 바꾸면 몸 둘레에 너덜너덜한 종이 조각이 붙어 얼룩처럼 보였다(12-31 심사).
짙은 몸·날개와 불붙은 칼(색이 있는 자리)만 남기고 밝고 색 없는 자리를 투명하게 한다. 크기와 칸 배치는 그대로다.
실행(저장소 루트): python3 tools/clean-mob-matte-v43.py   원본은 git 의 bd03bac 판에서 읽어, 여러 번 돌려도 같은 그림이 나온다."""
import io, subprocess
import numpy as np
from PIL import Image

BASE = 'bd03bac'
FILES = ['media/arcade-v43/p4_shade.webp', 'media/arcade-v43/knight.webp']


def step(a, b, v):
    v = np.clip((v - a) / (b - a), 0, 1)
    return v * v * (3 - 2 * v)


def blur(a, r):
    k = np.ones(2 * r + 1) / (2 * r + 1)
    a = np.apply_along_axis(lambda c: np.convolve(np.pad(c, r, 'edge'), k, 'valid'), 0, a)
    return np.apply_along_axis(lambda c: np.convolve(np.pad(c, r, 'edge'), k, 'valid'), 1, a)


def islands(mask):
    """이어진 덩어리마다 번호를 붙여 크기를 잰다."""
    h, w = mask.shape
    lab = np.zeros((h, w), int)
    sizes = [0]
    for y0 in range(h):
        for x0 in range(w):
            if not mask[y0, x0] or lab[y0, x0]:
                continue
            n = len(sizes)
            todo = [(y0, x0)]
            lab[y0, x0] = n
            size = 0
            while todo:
                y, x = todo.pop()
                size += 1
                for v, u in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if 0 <= v < h and 0 <= u < w and mask[v, u] and not lab[v, u]:
                        lab[v, u] = n
                        todo.append((v, u))
            sizes.append(size)
    return lab, np.array(sizes)


for name in FILES:
    raw = subprocess.run(['git', 'show', BASE + ':' + name], capture_output=True, check=True).stdout
    im = np.array(Image.open(io.BytesIO(raw)).convert('RGBA')).astype(float)
    rgb, al = im[..., :3], im[..., 3] / 255
    lum = rgb @ [.299, .587, .114]
    sat = rgb.max(2) - rgb.min(2)
    dark = 1 - step(50, 88, blur(lum * al + 140 * (1 - al), 1) * .6 + lum * .4)
    keep = np.maximum(dark, step(40, 75, sat)) * al
    if 'knight' in name:  # 몸과 농도가 같은 구름 세 자리는 색으로 못 가른다: 두 날개 안쪽 위와 발치
        yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]]
        cloud = (xx < 88) & (yy < (xx - 25) * 1.35 + 2) & (yy < 36) | (xx >= 88) & (yy < (156 - xx) * 1.25) & (yy < 36)
        cloud |= (yy > 203) & ((xx < 71) | (xx > 101)) | (yy > 230)
        keep = keep * (1 - blur(cloud.astype(float), 1))
    lab, sizes = islands(keep > .35)
    keep *= np.where(lab > 0, sizes[lab] > sizes.max() * .02, blur((lab > 0).astype(float), 1) > .2)
    im[..., 3] = np.round(keep * 255)
    Image.fromarray(im.astype('uint8')).save(name, 'WEBP', quality=92, alpha_quality=100, method=6, exact=False)
    print(name, 'kept', round(float(keep.sum() / al.sum()), 2))
