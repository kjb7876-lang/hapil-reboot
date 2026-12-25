#!/usr/bin/env python3
"""첫 화면 위로 천천히 흐르는 안개 한 장(좌우로 이어 붙는다) → media/arcade-v43-ink/title-mist.webp
쓰는 법: python3 tools/build-title-mist-v43.py"""
import os
import numpy as np
from PIL import Image

W, H = 1024, 384
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'media', 'arcade-v43-ink', 'title-mist.webp')


def noise(rng, nx, ny):
    """가로로 이어지는 부드러운 무늬: 칸 nx×ny 의 난수를 매끄럽게 늘린다"""
    grid = rng.random((ny + 1, nx)).astype(np.float32)
    x, y = np.arange(W) * nx / W, np.arange(H) * ny / H
    i, j = x.astype(int), y.astype(int)
    u, v = x - i, (y - j)[:, None]
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    a = grid[j][:, i] * (1 - u) + grid[j][:, (i + 1) % nx] * u
    b = grid[j + 1][:, i] * (1 - u) + grid[j + 1][:, (i + 1) % nx] * u
    return a * (1 - v) + b * v


def main():
    rng = np.random.default_rng(1225)
    v = sum(noise(rng, nx, ny) * k for nx, ny, k in ((3, 4, .5), (6, 9, .28), (13, 20, .14), (28, 40, .08)))
    v = (v - v.min()) / (v.max() - v.min())
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    a = np.clip((v - .42) / .46, 0, 1) ** 1.3 * np.clip(np.sin(np.pi * y), 0, 1) ** .8  # 위아래 끝은 사라진다
    rgb = np.broadcast_to(np.array((252, 246, 233), np.float32), (H, W, 3))
    Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8), 'RGBA').save(OUT, quality=62, alpha_quality=70, method=6)
    print(OUT, os.path.getsize(OUT) // 1024, 'KB')


if __name__ == '__main__':
    main()
