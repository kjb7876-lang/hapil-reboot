#!/usr/bin/env python3
"""보스 그림을 두 배 해상도로 다시 굽는다(2027-01-01).

보스는 휴대폰에서 세로 360점 넘게 서는데 시트 한 칸이 180점이라 두 배로 늘려 흐릿했다.
새로 그리는 것이 아니라 같은 원화를 선을 살려 키운다: 원화 칸(frames_of) → Real-ESRGAN x4plus-anime 로 4배 → 게임 칸의 두 배로 줄임.
칸 나눔·여백·움직임은 그대로라 manifest 의 cell·size 만 두 배가 되고 poseFit 같은 비율 값은 바뀌지 않는다.
컴퓨터 안에서만 돈다(비용 없음, 모델 BSD-3-Clause): pip 의 ncnn 과 realesrgan-ncnn-py 2.0.0 꾸러미 안의 models 폴더를 쓴다.

  python3 tools/build-hd-art-v43.py --models <models 폴더> --out <작업 폴더> [--lane 0/4] <키> <키@attack> …   # 굽기만
  python3 tools/build-hd-art-v43.py --out <작업 폴더> --install                                               # 구운 것을 media/arcade-v43 에 넣고 manifest 를 고친다
"""
import glob, json, os, shutil, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageFilter
import importlib.util
_s = importlib.util.spec_from_file_location('art', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build-arcade-art-v43.py'))
art = importlib.util.module_from_spec(_s); _s.loader.exec_module(art)
HD, MID, LOW, LIMIT, BASE_LIMIT = 2, 1.5, 48, 200000, 89000  # 선 자세와 공격 시트는 90KB 아래(tests/arcade-v43.test.cjs, arcade-v43-skins.test.cjs)

def specs():
    out = {}
    for path in sorted(glob.glob('tools/arcade-art-v43/*.json')):
        for group, entries in json.load(open(path)).items():
            if group not in ('actors', 'mobs'): continue
            for key, spec in entries.items():
                out[key] = spec
                for m, ms in (spec.get('motions') or {}).items(): out[key + '@' + m] = ms
    return out

def bleed(im):
    """투명한 곳으로 살 색을 번지게 한다: 키울 때 가장자리에 검은 테가 끼지 않는다."""
    a = np.array(im); al = a[..., 3]; rgb = a[..., :3].astype(np.float32); know = al > 24
    base = Image.fromarray((rgb * know[..., None]).astype(np.uint8)); wt = Image.fromarray((know * 255).astype(np.uint8))
    out = rgb.copy(); done = know.copy()
    for r in (1, 2, 4, 8, 16):
        b = np.array(base.filter(ImageFilter.GaussianBlur(r))).astype(np.float32); w = np.array(wt.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
        ok = (w > .02) & ~done; out[ok] = np.clip(b[ok] / w[ok][:, None], 0, 255); done |= ok
    if know.any(): out[~done] = rgb[know].mean(0)
    return out.astype(np.uint8), al

def net_of(models, name='realesr-animevideov3-x4'):
    import ncnn
    n = ncnn.Net(); n.opt.num_threads = 1
    n.load_param(f'{models}/{name}.param'); n.load_model(f'{models}/{name}.bin')
    def one(a):
        keep = np.ascontiguousarray(a.transpose(2, 0, 1)); ex = n.create_extractor(); ex.input('data', ncnn.Mat(keep).clone())  # Mat 은 numpy 의 메모리를 그대로 본다: 복사해 두지 않으면 지워진 자리를 읽어 엉뚱한 그림이 나온다
        o = np.array(ex.extract('output')[1]).transpose(1, 2, 0); assert np.isfinite(o).all() and abs(o).max() < 4, '모델 출력이 깨졌다'
        return o
    def run(rgb, p=10, size=140):
        """작은 조각으로 나눠 키운다(한 번에 키우면 칸 하나에 2GB 넘게 쓴다). 조각은 p 점씩 겹쳐 이음매가 없다."""
        h, w = rgb.shape[:2]; a = np.pad(rgb, ((p, p), (p, p), (0, 0)), 'edge').astype(np.float32) / 255; out = np.zeros((h * 4, w * 4, 3), np.float32)
        for y in range(0, h, size):
            for x in range(0, w, size):
                hh, ww = min(size, h - y), min(size, w - x); o = one(a[y:y + hh + p * 2, x:x + ww + p * 2])
                out[y * 4:(y + hh) * 4, x * 4:(x + ww) * 4] = o[p * 4:(p + hh) * 4, p * 4:(p + ww) * 4]
        return (np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)
    return run

def grow(run, cell, w, h):
    """칸 하나: 색은 모델로, 투명도는 매끈하게 키워 가장자리만 조인다."""
    top = round(h * .55)
    if cell.height > top: cell = cell.resize((round(cell.width * top / cell.height), top), Image.LANCZOS)  # 4배로 커지니 이만하면 넉넉하다(시간은 넓이에 비례)
    rgb, al = bleed(cell); big = Image.fromarray(run(rgb)).resize((w, h), Image.LANCZOS)
    a = np.array(Image.fromarray(al).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255
    a = np.clip((a - .5) * 1.35 + .5, 0, 1) * (a > .04)
    return Image.merge('RGBA', (*big.split(), Image.fromarray((a * 255 + .5).astype(np.uint8))))

small = lambda e: [round(v / e.get('hd', 1)) for v in e['cell']]
big = lambda v, k: int(v * k + .5)

def main():
    av = sys.argv[1:]; opt = lambda k, d=None: av[av.index(k) + 1] if k in av else d
    work = opt('--out'); man = json.load(open('media/arcade-v43/manifest.json'))
    if '--install' in av:
        n = 0
        for f in sorted(glob.glob(work + '/*.webp')):
            name = os.path.basename(f); e = man[name]; im = Image.open(f); cw, ch = small(e); k = next((k for k in (HD, MID) if im.size == (big(cw, k) * e['frames'], big(ch, k))), 0)
            assert k, (name, im.size, e['cell'])
            shutil.copyfile(f, 'media/arcade-v43/' + name); e.update(cell=[big(cw, k), big(ch, k)], size=list(im.size), bytes=os.path.getsize(f), hd=k); n += 1
        json.dump(man, open('media/arcade-v43/manifest.json', 'w'), indent=1, ensure_ascii=False, sort_keys=True)
        print(n, 'sheets installed'); return
    os.makedirs(work, exist_ok=True); lane, lanes = map(int, opt('--lane', '0/1').split('/')); used = {opt(k) for k in ('--out', '--lane', '--models', '--model')}
    keys = [k for k in av if not k.startswith('--') and k not in used][lane::lanes]; table = specs(); run = net_of(opt('--models'), opt('--model', 'realesr-animevideov3-x4'))
    for key in keys:
        out = f'{work}/{key}.webp'; e = man[key + '.webp']
        if os.path.exists(out): continue
        t = time.time(); cw, ch = small(e); cells = art.frames_of(table[key]); assert len(cells) == e['frames'], key
        for k in (HD, MID):  # 두 배로 상한을 못 지키면 화질을 뭉개는 대신 1.5배로 둔다(앱은 칸의 비율만 쓴다)
            w, h, q = big(cw, k), big(ch, k), 84; sheet = Image.new('RGBA', (w * len(cells), h), (0, 0, 0, 0))
            for i, c in enumerate(cells): sheet.paste(grow(run, c, w, h), (i * w, 0))
            while True:
                sheet.save(out + '.tmp', 'WEBP', quality=q, method=6, alpha_quality=70); fits = os.path.getsize(out + '.tmp') < (LIMIT if '@' in key and not key.endswith('@attack') else BASE_LIMIT)
                if fits or q <= LOW: break
                q -= 6
            if fits: break
        assert fits, (key, os.path.getsize(out + '.tmp'))
        os.replace(out + '.tmp', out); print(key, sheet.size, os.path.getsize(out), 'q', q, round(time.time() - t, 1), 's', flush=True)

if __name__ == '__main__': main()
