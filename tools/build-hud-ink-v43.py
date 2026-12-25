#!/usr/bin/env python3
"""전투 화면 표시(보스 체력 줄·초능력/폭탄 단추·멈춤 단추·목숨)를 먹 자국으로 바꾸는 작은 그림 다섯 장을 굽는다.

12-24 AAA 점검: 전투 장면은 수묵인데 표시만 둥근 웹 단추와 막대라 다른 게임에서 붙여 온 것처럼 보였다.
모두 알파만 쓰는 그림이라 색은 화면 쪽 CSS(mask)가 정한다. 붓결은 tools/build-brush-kit-v43.py 의 획을 그대로 쓴다.
난수 씨앗이 고정되어 있어 다시 구워도 같은 그림이 나온다. 외부 그림은 쓰지 않는다.

  python3 tools/build-hud-ink-v43.py                  # media/arcade-v43-ink/hud/*.webp
  python3 tools/build-hud-ink-v43.py --preview out.png
"""
import argparse, importlib.util, os, sys
import numpy as np
from PIL import Image, ImageDraw

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'media', 'arcade-v43-ink', 'hud')
spec = importlib.util.spec_from_file_location('brush_kit', os.path.join(ROOT, 'tools', 'build-brush-kit-v43.py'))
kit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(kit)


def lying(w, h, seed):
    """평붓 획을 눕힌다(왼쪽에서 시작해 오른쪽으로 마른다)."""
    return kit.flat(h, w, seed).T


def bar():
    """보스 체력 줄. 속은 꽉 차고 위아래 가장자리만 붓결로 거칠다(길이를 읽는 표시라 속이 비면 안 된다)."""
    w, h = 600, 42
    r = np.random.default_rng(41)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    up = 5 + 5 * kit.noise(r, w, 1, 90, 1) + 3 * kit.noise(r, w, 1, 9, 1)
    lo = h - 6 - 5 * kit.noise(r, w, 1, 110, 1) - 3 * kit.noise(r, w, 1, 7, 1)
    left = 4 + 7 * kit.noise(r, 1, h, 1, 9) + 3 * kit.noise(r, 1, h, 1, 2)
    right = w - 5 - 26 * kit.noise(r, 1, h, 1, 5) ** 1.5 - 5 * kit.noise(r, 1, h, 1, 2)
    d = np.minimum(np.minimum(y - up, lo - y), np.minimum(x - left, right - x))
    grain = kit.spread(.6 * kit.noise(r, w, h, 210, 2.6) + .4 * kit.noise(r, w, h, 70, 1.4))
    return np.clip(kit.smooth(-.8, 1.4, d) * (.82 + .18 * kit.smooth(.04, .2, grain)), 0, 1)


def swash(seed):
    """단추 밑의 넓은 획. 글자가 앉는 가운데는 꽉 차고 양 끝만 갈라진다."""
    w, h = 240, 104
    a = lying(w, h, seed)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.random.default_rng(seed + 100)
    end = w - 46 - 40 * kit.noise(r, 1, h, 1, 9) - 12 * kit.noise(r, 1, h, 1, 2)
    core = kit.smooth(0, 14, x - 16) * kit.smooth(-1, 2, end - x) * kit.smooth(-1, 3, y - 11) * kit.smooth(-1, 3, h - 12 - y)
    return np.clip(np.maximum(a * 1.18, core * .97), 0, 1)


def seal():
    """멈춤 단추: 돌에 새긴 네모 도장. 안쪽은 종이가 비치게 파내고 두 획만 남긴다."""
    s = 132
    r = np.random.default_rng(77)
    y, x = np.mgrid[0:s, 0:s].astype(np.float32)
    wob = lambda: 2.4 * (kit.noise(r, s, s, 34, 34) - .5) + 1.5 * (kit.noise(r, s, s, 6, 6) - .5)
    edge = np.minimum(np.minimum(x, s - 1 - x), np.minimum(y, s - 1 - y)) + wob()
    frame = kit.smooth(9.4, 11, edge) * kit.smooth(18.2, 16.4, edge)
    out = frame
    for cx in (50, 82):
        half = 6.6 + 1.6 * (kit.noise(r, 1, s, 1, 30) - .5)
        out = np.maximum(out, kit.smooth(-.8, 1, half - np.abs(x - cx - 1.6 * (kit.noise(r, 1, s, 1, 60) - .5))) * kit.smooth(0, 3, y - 38) * kit.smooth(0, 5, 95 - y))
    chip = kit.noise(r, s, s, 7, 7)
    return np.clip(out * (.74 + .26 * kit.smooth(.16, .34, chip)), 0, 1)


def paper():
    """도장·글자 밑에 까는 찢은 종이 조각. 어두운 맵 위에서도 글자가 읽힌다."""
    w, h = 132, 132
    r = np.random.default_rng(13)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) - 3 - 7 * kit.noise(r, w, h, 26, 26) - 3 * kit.noise(r, w, h, 5, 5)
    return np.clip(kit.smooth(-.6, 1.6, d), 0, 1)


def heart():
    """목숨: 붓 두 번으로 찍은 하트. 왼쪽 볼에 비백 한 줄이 남는다."""
    s = 96
    r = np.random.default_rng(29)
    y, x = np.mgrid[0:s, 0:s].astype(np.float32)
    t = np.linspace(0, 2 * np.pi, 180, endpoint=False)
    rough = 1 + .05 * (np.interp(t, np.linspace(0, 2 * np.pi, 24), np.r_[r.random(23), 0]) - .5)
    px = 16 * np.sin(t) ** 3 * rough
    py = -(13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) * rough
    big = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(big).polygon([(4 * (s / 2 + 2.35 * a), 4 * (s * .47 + 2.45 * b)) for a, b in zip(px, py)], fill=255)
    a = np.asarray(big.resize((s, s), Image.LANCZOS)).astype(np.float32) / 255
    g = kit.spread(.6 * kit.noise(r, s, s, 4, 70) + .4 * kit.noise(r, s, s, 1.8, 34))
    lane = kit.smooth(7, 2.5, np.abs((x - s * .33) + (y - s * .36) * .42)) * kit.smooth(0, 6, y - s * .25) * kit.smooth(0, 9, s * .52 - y)
    return np.clip(a * (1 - .85 * lane * kit.smooth(.42, .56, g)), 0, 1)


ART = {'bar': bar, 'swash-a': lambda: swash(7), 'swash-b': lambda: swash(23), 'seal': seal, 'paper': paper, 'heart': heart}


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--out', default=OUT)
    p.add_argument('--preview')
    a = p.parse_args()
    made = {k: f() for k, f in ART.items()}
    if a.preview:
        sheet = Image.new('RGB', (640, 420), (188, 182, 170))
        at = [(10, 8), (10, 60), (260, 60), (10, 180), (150, 180), (290, 180)]
        for (k, m), q in zip(made.items(), at):
            tone = Image.new('RGB', (m.shape[1], m.shape[0]), (184, 57, 45) if k == 'heart' else (242, 233, 214) if k == 'paper' else (29, 26, 32))
            sheet.paste(tone, q, Image.fromarray((m * 255).astype(np.uint8)))
        sheet.save(a.preview)
        return
    os.makedirs(a.out, exist_ok=True)
    for k, m in made.items():
        rgba = np.zeros((*m.shape, 4), np.uint8)
        rgba[..., 3] = (m * 255).round()
        Image.fromarray(rgba, 'RGBA').save(os.path.join(a.out, k + '.webp'), 'WEBP', quality=80, alpha_quality=88, method=6)
        print(k, m.shape[1], m.shape[0], os.path.getsize(os.path.join(a.out, k + '.webp')))


if __name__ == '__main__':
    main()
