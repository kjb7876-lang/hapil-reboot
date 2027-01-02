#!/usr/bin/env python3
"""흰 바탕에 선만 남아 장난감처럼 보이던 기계 보스(26스테이지)를 묵은 쇠의 짙기로 눌러 준다(2027-01-02, 24차 심사 미술 "보스 그림 밀도 차이").

새 그림이 아니다: 같은 그림의 밝은 면만 먹 농담으로 누르고, 덩어리의 그늘 쪽과 아래쪽을 더 짙게, 면에는 동판 사선과 녹 얼룩을 얹는다.
칸·크기·윤곽(투명도)은 그대로다. crisp-boss-art-v43.py 뒤 맨 마지막에 한 번만 돌린다(두 번 돌리면 두 번 짙어진다: 원본은 git 의 BASE 에서 읽는다).
  python3 tools/iron-boss-art-v43.py p3_gate
"""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G

BASE, DIR = 'd83b6fd', 'media/arcade-v43/'
LIMIT = {'': 89000, '@attack': 89000, '@hit': 200000, '@death': 200000}


def noise(h, w, s, seed):
    n = G(np.random.default_rng(seed).standard_normal((h, w)).astype(np.float32), s)
    return (n - n.min()) / (np.ptp(n) + 1e-6)


def iron(im):
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3] / 255
    h, w = al.shape
    lum = (rgb @ np.array([.3, .59, .11], np.float32)) / 255
    form = G(al, 15); gy, gx = np.gradient(form)
    lit = np.clip(.5 + (-gx * .6 - gy) * -16, 0, 1)            # 위 왼쪽에서 드는 빛: 덩어리의 아래 오른쪽이 그늘
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    drop = 1 - .34 * np.clip((y / h - .25) / .75, 0, 1)       # 발치로 갈수록 먹에 잠긴다
    rust = noise(h, w, 7, 5) * .6 + noise(h, w, 2.2, 9) * .4
    tone = np.power(np.clip(lum, 0, 1), 1.25) * (.3 + .62 * lit) * drop * (.72 + .5 * rust)
    hatch = .5 + .5 * np.sin((x * .9 + y * 1.25) * 1.15 + 3 * noise(h, w, 5, 3))
    flat = np.clip((lum - .35) / .4, 0, 1)
    tone *= 1 - .34 * flat * np.clip((hatch - .45) / .3, 0, 1) * (1 - .65 * lit)
    edge = np.clip((lum - G(lum, 1.6)) * 3.2, 0, 1) * lit * .5   # 모서리에 남는 밝은 쇠
    tone = np.clip(tone + edge * flat, .03, .92)
    tint = np.stack([tone * 1.03 + .012, tone * .99 + .008, tone * .93 + .006], -1)
    out = np.dstack([np.clip(tint, 0, 1) * 255, a[..., 3]]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def main():
    man = json.load(open(DIR + 'manifest.json', encoding='utf8')) if '--dry' not in sys.argv else None
    for key in [k for k in sys.argv[1:] if not k.startswith('--')]:
        for suf, cap in LIMIT.items():
            name = f'{key}{suf}.webp'
            im = iron(Image.open(io.BytesIO(subprocess.check_output(['git', 'show', f'{BASE}:{DIR}{name}']))))
            for q in range(92, 40, -3):
                b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
                if b.tell() < cap: break
            if man is None: im.save(f'/tmp/w/iron-{key}{suf}.png'); print(name, q, b.tell()); continue
            open(DIR + name, 'wb').write(b.getvalue())
            if name in man and 'bytes' in man[name]: man[name]['bytes'] = b.tell()
            print(name, q, b.tell())
    if man is not None:
        import re
        raw = open(DIR + 'manifest.json', encoding='utf8').read()
        for key in [k for k in sys.argv[1:] if not k.startswith('--')]:
            for suf in LIMIT:
                name = f'{key}{suf}.webp'
                if name in man and 'bytes' in man[name]:
                    i = raw.index(f'"{name}": {{'); j = raw.index('"bytes":', i)
                    raw = raw[:j] + re.sub(r'^"bytes": ?\d+', f'"bytes": {man[name]["bytes"]}', raw[j:], count=1)
        open(DIR + 'manifest.json', 'w', encoding='utf8').write(raw)


if __name__ == '__main__':
    main()
