#!/usr/bin/env python3
"""게임 전체에 쓰는 한글 명조 조각(media/fonts/hapil-serif-kr-500·700.woff2)을 굽는다.

화면의 글꼴 차례는 "Noto Serif KR" 로 시작하지만 휴대폰에는 한글 명조가 거의 없어 스펠 이름·스테이지 이름·메뉴가 모두 고딕으로 떨어졌다(12-31).
게임이 쓰는 한글만 뽑아 함께 싣는다. 다른 언어의 한자·가나는 담지 않는다(src/hero-memory-v43.js 가 한글과 로마자 칸에만 걸어 쓴다).
원본: Noto Serif KR (SIL OFL 1.1). npm 의 @fontsource/noto-serif-kr 안에 있는 korean·latin 조각을 쓴다.
  python3 tools/build-field-font-v43.py <package/files 폴더>
글을 새로 넣었으면 다시 굽는다(tests/arcade-v43-field-font.test.cjs 가 빠진 글자를 잡는다: 글자 목록은 media/fonts/hapil-serif-kr.txt)."""
import pathlib, re, sys
from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = pathlib.Path(sys.argv[1]), ROOT / 'media' / 'fonts'
LATIN = ''.join(map(chr, range(0x20, 0x7f))) + '·×—–‘’“”…「」『』'


def used():
    text = ''
    for p in sorted((ROOT / 'src').glob('arcade*.js')) + sorted((ROOT / 'src').glob('hero*.js')) + sorted((ROOT / 'src').glob('ink*.js')) + [ROOT / 'arcade.html']:
        text += re.sub(r'/\*.*?\*/|(?<!:)//[^\n]*', '', p.read_text(encoding='utf8'), flags=re.S)
    return sorted({c for c in text if '가' <= c <= '힣'})


def cut(path, chars, tmp):
    o = subset.Options(); o.layout_features = ['kern', 'palt']; o.name_IDs = ['*']; o.notdef_outline = True; o.drop_tables += ['vhea', 'vmtx', 'VORG', 'BASE']
    f = TTFont(path); s = subset.Subsetter(o); s.populate(text=''.join(chars)); s.subset(f); f.flavor = None; f.save(tmp); return tmp


hangul = used()
for w in (500, 700):
    kr = SRC / f'noto-serif-kr-korean-{w}-normal.woff2'
    f = TTFont(kr); have = set(f.getBestCmap()); f.close()
    lack = [c for c in LATIN if ord(c) not in have]
    a = cut(kr, hangul + [c for c in LATIN if ord(c) in have], '/tmp/kr.ttf')
    if lack:
        b = cut(SRC / f'noto-serif-kr-latin-{w}-normal.woff2', lack, '/tmp/la.ttf'); font = Merger().merge([a, b])
    else:
        font = TTFont(a)
    out = OUT / f'hapil-serif-kr-{w}.woff2'; font.flavor = 'woff2'; font.save(str(out))
    print(out.name, len(font.getBestCmap()), 'glyphs', out.stat().st_size, 'bytes, missing', [c for c in hangul + list(LATIN) if ord(c) not in font.getBestCmap()][:20])
(OUT / 'hapil-serif-kr.txt').write_text(''.join(hangul) + '\n', encoding='utf8')
