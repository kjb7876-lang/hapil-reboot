#!/usr/bin/env python3
"""스토리월드(m0) 2D 재설계 시트(R1390·R1392·R1394·R1395)를 세로판 원화로 옮긴다. 원본은 고치지 않는다.
입력: docs/v43/r1395-picks.json 의 sets(태그 → m0 경로), m0 저장소 위치(인자, 기본 ../m0).
출력: media/m0-v43/r1395/<태그>-down.webp(아래 걷기)·-attack.webp(아래 공격)·-side.webp(옆 걷기, 오른쪽을 봄). 한 칸 256px, alpha<=16→0.
      media/m0-v43/r1395/index.json (원본 경로·sha256·칸 수)
실행: python3 tools/import-r1395-v43.py [/path/to/m0]"""
import glob, hashlib, json, os, sys
from PIL import Image

M0 = sys.argv[1] if len(sys.argv) > 1 else '../m0'
ASSETS = os.path.join(M0, 'r96/runtime-text/assets')
OUT = 'media/m0-v43/r1395'
CELL = 256
picks = json.load(open('docs/v43/r1395-picks.json'))
os.makedirs(OUT, exist_ok=True)

def strip(path, out):
    im = Image.open(path).convert('RGBA')
    n = max(1, round(im.width / im.height))
    w = im.width // n
    sheet = Image.new('RGBA', (CELL * n, CELL), (0, 0, 0, 0))
    for i in range(n):
        c = im.crop((i * w, 0, i * w + w, im.height)).resize((CELL, CELL), Image.LANCZOS)
        a = c.getchannel('A').point(lambda v: 0 if v <= 16 else v); c.putalpha(a)
        sheet.paste(c, (i * CELL, 0))
    sheet.save(out, quality=86, method=6)
    return n

index = {}
try: prev = json.load(open(f'{OUT}/index.json'))
except Exception: prev = {}
for tag, rel in sorted(picks['sets'].items()):
    src = os.path.join(ASSETS, rel)
    if not os.path.isdir(src):
        sys.exit('missing ' + src)
    entry = {'source': 'm0:r96/runtime-text/assets/' + rel}
    for kind, pattern in (('down', 'walk_down*.webp'), ('attack', 'atk_down*.webp'), ('side', 'walk_side*.webp')):
        found = sorted(glob.glob(os.path.join(src, pattern)))
        if not found: continue
        out = f'{OUT}/{tag}-{kind}.webp'
        old = prev.get(tag, {}).get(kind)
        if old and os.path.exists(out) and old.get('sha256') == hashlib.sha256(open(found[0], 'rb').read()).hexdigest() and not os.environ.get('FORCE'):
            entry[kind] = old; continue  # 원본이 그대로면 다시 굽지 않는다
        n = strip(found[0], out)
        entry[kind] = {'file': os.path.basename(out), 'frames': n, 'sha256': hashlib.sha256(open(found[0], 'rb').read()).hexdigest()}
    index[tag] = entry
json.dump(index, open(f'{OUT}/index.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True)
print(len(index), 'sets', sum(os.path.getsize(f) for f in glob.glob(OUT + '/*.webp')), 'bytes')
