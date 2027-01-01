#!/usr/bin/env python3
"""양옆 꽃의 가지 끝을 마른 붓처럼 스러지게 한다(1-1 12차 심사: 꽃 뒤에 뭉툭하게 잘린 가지 토막이 보였다).

media/arcade-v43-hue/flowers.webp 를 고쳐 쓴다. build-hue-flowers-v43.py 로 새로 구운 뒤 한 번만 돌린다.
가지는 봉오리 칸(첫 칸)에서 찾는다: 같은 자리·같은 색이 뒤 칸에도 남아 있으면 가지다.
사용: python3 tools/fade-flower-stems-v43.py [--source 원본.webp]
"""
import argparse, os
import numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'..','media','arcade-v43-hue','flowers.webp')
C=128;FRAMES=5
def smooth(v):
    v=np.clip(v,0,1);return v*v*(3-2*v)
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--source',default=OUT);a=ap.parse_args()
    im=np.array(Image.open(a.source).convert('RGBA')).astype(np.float32);rows=im.shape[0]//C;poses=im.shape[1]//(C*FRAMES)
    yy,xx=np.mgrid[0:C,0:C].astype(np.float32);d=np.hypot(xx-C/2,yy-C/2);rng=np.random.default_rng(7);grain=np.repeat(np.repeat(rng.random((C//2,C//2)),2,0),2,1)
    for r in range(rows):
        for p in range(poses):
            at=lambda f:(slice(r*C,(r+1)*C),slice((p*FRAMES+f)*C,(p*FRAMES+f+1)*C))
            bud=im[at(0)].copy();R,G,B=bud[...,0],bud[...,1],bud[...,2];grey=(G<=R+3)&(np.max(bud[...,:3],-1)-np.min(bud[...,:3],-1)<46)&(bud[...,3]>8)
            far=d>24 if p<2 else (yy>86)&(np.abs(xx-C/2)<9) # 옆모습의 잎은 건드리지 않는다
            stem=grey&far
            fade=1-smooth((d-28)/26+(grain-.5)*.34) if p<2 else 1-smooth((yy-96)/24+(grain-.5)*.3)
            for f in range(FRAMES):
                q=im[at(f)];same=np.abs(q[...,:3]-bud[...,:3]).max(-1)<26
                k=np.where(stem&same,fade,1)
                if p==2:k=k*(1-smooth((yy-114)/12)) # 옆모습은 칸 아래 끝에서 잎까지 일자로 잘려 있었다
                q[...,3]*=k
                if r==5 and p==2: # 수국 옆모습은 꽃송이와 가지 사이가 떠 있었다
                    piece=q[74:88,54:74].copy();lift=q[66:80,54:74];w=piece[...,3:]/255*(1-lift[...,3:]/255);lift[...,:3]=np.where(w>.02,piece[...,:3]*w+lift[...,:3]*(1-w),lift[...,:3]);lift[...,3:]=np.maximum(lift[...,3:],w*255)
    Image.fromarray(im.clip(0,255).astype(np.uint8)).save(OUT,'WEBP',quality=88,alpha_quality=92,method=6);print(os.path.getsize(OUT))
if __name__=='__main__':main()
