#!/usr/bin/env python3
"""채색·만개(src/ink-hue-v43.js)가 쓰는 담채 꽃 그림을 만든다. 외부 그림 없이 계산만으로 그린다.
  media/arcade-v43-hue/flowers.webp  가로 5칸(봉오리→만개) × 세로 8줄(부마다 다른 꽃), 한 칸 128px
  media/arcade-v43-hue/petals.webp   가로 6칸(뒤집히는 꽃잎 한 바퀴) × 세로 8줄, 한 칸 40px
  media/arcade-v43-hue/dabs.webp     물감 번짐 6종, 한 칸 128px(흰색 + 투명도, 색은 게임에서 입힌다)
그리는 법: 꽃잎마다 물이 고인 가장자리(안료가 짙음)·끝으로 갈수록 옅어지는 물기·종이 결을 계산하고, 먹선은 굵기가 흔들리는 가는 붓으로 두른다(선묘담채)."""
import os,sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,distance_transform_edt,zoom
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','media','arcade-v43-hue')
S=384;CELL=128
yy,xx=np.mgrid[0:S,0:S].astype(np.float32);X=(xx-S/2)/(S/2);Y=(yy-S/2)/(S/2)
BANK={}
def noise(rng,cells):
    # 결 무늬는 종류마다 다섯 장만 만들어 두고 밀고 뒤집어 쓴다(꽃잎 수백 장을 빠르게)
    if cells not in BANK:
        r=np.random.default_rng(900+cells);BANK[cells]=[]
        for _ in range(5):
            z=zoom(r.random((cells+3,cells+3)),(S/cells,S/cells),order=3)[:S,:S];z-=z.min();BANK[cells].append((z/z.max()).astype(np.float32))
    z=BANK[cells][int(rng.integers(5))]
    if rng.random()<.5:z=z[::-1]
    if rng.random()<.5:z=z[:,::-1]
    return z.T if rng.random()<.5 else z
rg=np.random.default_rng(7);GRAIN=gaussian_filter(rg.random((S,S)).astype(np.float32),1.6);GRAIN=(GRAIN-GRAIN.mean())/GRAIN.std()
def hexc(h):return np.array([int(h[i:i+2],16) for i in(1,3,5)],np.float32)/255
INK=np.array([.13,.11,.12],np.float32)
class Sheet:
    """안료는 곱으로 쌓인다(수채). rgb 는 흰 종이 위 투과색, a 는 불투명도."""
    def __init__(s):s.rgb=np.ones((S,S,3),np.float32);s.a=np.zeros((S,S),np.float32)
    @staticmethod
    def view(w,box):
        v=Sheet.__new__(Sheet);v.rgb=w.rgb[box].copy();v.a=w.a[box].copy();return v
    @staticmethod
    def back(w,box,v):w.rgb[box]=v.rgb;w.a[box]=v.a
    def cover(s,mask,color,body=.93):
        m=(mask*body)[...,None];s.rgb=s.rgb*(1-m)+color*m;s.a=s.a+(1-s.a)*mask*body
    def ink(s,mask,k=.8):
        m=np.clip(mask*k,0,1)[...,None];s.rgb=s.rgb*(1-m)+INK*m;s.a=np.maximum(s.a,np.clip(mask*k,0,1))
def petal(sheet,rng,ang,length,width,base,tip,deep,off=.0,kind='round',notch=0,ruffle=0,line=.75,vein=0,curl=0,cx=0,cy=0,squash=1):
    if length<=.01:return
    ca,sa=np.cos(ang),np.sin(ang);mx=cx+ca*(off+length*.5);my=cy+sa*(off+length*.5)*squash;R=np.hypot(length*.62,width*1.25)+.05
    x0,x1=[int(np.clip((q+1)*S/2,0,S)) for q in(mx-R,mx+R)];y0,y1=[int(np.clip((q+1)*S/2,0,S)) for q in(my-R,my+R)]
    if x1-x0<4 or y1-y0<4:return
    box=(slice(y0,y1),slice(x0,x1));whole=sheet;sheet=Sheet.view(whole,box);N=lambda r,c:noise(r,c)[box]
    xq,yq=(X[box]-cx),(Y[box]-cy)/squash
    u=(xq*ca+yq*sa-off)/length;v=(-xq*sa+yq*ca)/width
    v=v-curl*u*u
    uu=np.clip(u,0,1)
    if kind=='round':w=np.sqrt(np.clip(1-((uu-.60)/.42)**2,0,1))*(uu>.6)+(uu<=.6)*(.16+.84*np.clip(uu/.6,0,1)**.62)
    elif kind=='point':w=np.sin(np.pi*np.clip(uu,0,1)**.78)**.85*(1-.12*uu)
    elif kind=='narrow':w=(np.clip(uu/.25,0,1)**.5)*np.sqrt(np.clip(1-((uu-.72)/.29)**2,0,1))*(uu>.72)+(uu<=.72)*(.35+.65*np.clip(uu/.72,0,1)**.8)
    else:w=np.sin(np.pi*uu**.7)**.7
    n=N(rng,5);edge=(n-.5)*.16
    if ruffle:edge=edge+ruffle*np.sin(v*17+rng.random()*6)*np.clip(uu-.45,0,1)*1.3+ruffle*(N(rng,13)-.5)*1.2
    end=1.0-notch*np.exp(-(v/.22)**2)-(.04*(n-.5))
    sd=np.minimum(w+edge*w-np.abs(v),(end-u)*length/width*1.5)*width;sd=np.where(u<0,-1,sd)
    aa=1.6/S;mask=np.clip(sd/aa*.5+.5,0,1)
    if mask.max()<=0:return
    pool=np.exp(-np.clip(sd,0,1)/(.018+.012*width))        # 물이 마르며 가장자리에 고인 안료
    t=np.clip(uu*1.08,0,1)[...,None];wet=N(rng,4)[...,None]
    col=base*(1-t)+tip*t;k=(.30*pool+.38*(1-uu)**2.2+.22*(wet[...,0]-.5)+.035*GRAIN[box])[...,None]
    col=np.clip(col*(1-np.clip(k,0,.9))+deep*np.clip(k,0,.9),0,1)
    light=np.clip(N(rng,3)-.55,0,1)[...,None]*.8;col=col*(1-light)+1*light*.96+0
    shade=gaussian_filter(mask,7);sheet.rgb*=1-(np.clip(shade-mask,0,1)*.10)[...,None]*(sheet.a[...,None])  # 아래 꽃잎에 지는 옅은 그늘
    sheet.cover(mask,np.clip(col,0,1))
    brush=.0045+.0055*N(rng,6);ln=np.clip(1-np.abs(sd-.004)/brush,0,1)*mask
    sheet.ink(ln*(.45+.55*N(rng,9)),line)
    if vein:
        for q in range(-vein,vein+1):
            vv=v-q*.26*np.sin(np.pi*np.clip(uu,0,1)**.8)*1.1;l=np.clip(1-np.abs(vv)*width/.0055,0,1)*(uu>.12)*(uu<.82)*mask;sheet.ink(l*(.5+.5*N(rng,8)),.22)
    Sheet.back(whole,box,sheet)
def dots(sheet,rng,n,r0,r1,color,size,stalk=False,cx=0,cy=0):
    for i in range(n):
        a=2*np.pi*i/n+rng.normal(0,.16);r=r0+(r1-r0)*rng.random();x=cx+np.cos(a)*r;y=cy+np.sin(a)*r
        if stalk:
            L=np.hypot(x-cx,y-cy);t=np.clip(((X-cx)*(x-cx)+(Y-cy)*(y-cy))/(L*L),.18,1);d=np.hypot(X-cx-t*(x-cx),Y-cy-t*(y-cy));sheet.ink(np.clip(1-d/.007,0,1),.62)
        d=np.hypot(X-x,Y-y);m=np.clip((size*(.8+.4*rng.random())-d)*S*.35+.5,0,1);sheet.cover(m,color);sheet.ink(np.clip(1-np.abs(d-size)/.006,0,1)*(d<size*1.6),.5)
def leaf(sheet,rng,ang,length,width,c0,c1):
    petal(sheet,rng,ang,length,width,c0,c1,c0*.55,off=.12,kind='point',line=.7,vein=0,curl=rng.normal(0,.25))
    ca,sa=np.cos(ang),np.sin(ang);u=(X*ca+Y*sa-.12)/length;v=(-X*sa+Y*ca)
    sheet.ink(np.clip(1-np.abs(v)/.006,0,1)*(u>.02)*(u<.88),.5)
PAL={ # 바탕(심), 끝, 고인 안료, 꽃술
 0:('#f3a3b6','#fde3e6','#cf5679','#f0c45a'),1:('#d9669a','#f7c3d6','#a42e6c','#f3cf66'),2:('#8f82d6','#cfcbf3','#54479f','#f1e2a0'),3:('#f0b63a','#fbe08e','#c47a1c','#a9742a'),
 4:('#f29ab0','#fdeef0','#cf5b86','#e8c552'),5:('#7391dd','#c4d6f5','#4556a8','#f4eec9'),6:('#f6b8c9','#fff0f3','#d9789a','#e9a24f'),7:('#5fb6c9','#f6b9d3','#5a55b5','#ffe08a')}
GREEN=(hexc('#5d8f6d'),hexc('#a8c793'))
def flower(k,o):
    """k 꽃 종류, o 0..1 벌어진 정도"""
    sh=Sheet();rng=np.random.default_rng(100+k);b,t,d,c=[hexc(h) for h in PAL[k]];TAU=2*np.pi;e=.42+.58*o;op=o
    for i,a in enumerate([.6,2.5,4.4] if k not in(3,5) else [.3,1.9,3.4,5.1]):leaf(sh,rng,a+k*.7,(.62+.18*rng.random())*(.62+.38*o),.15+.05*rng.random(),*GREEN)
    if k==0:
        for i in range(5):petal(sh,rng,TAU*i/5-.3+rng.normal(0,.05),.58*e,.30*(.55+.45*o),b,t,d,off=.03)
        if op>.35:dots(sh,rng,14,.16*e,.32*e,c,.017,True)
    elif k==1:
        for L,(n,le,wi) in enumerate([(8,.74,.30),(7,.56,.27),(6,.40,.22),(5,.25,.16)]):
            if L<3 and op<.2*(2-L):continue
            for i in range(n):petal(sh,rng,TAU*i/n+L*.45+rng.normal(0,.09),le*e*(1+rng.normal(0,.05)),wi*(.6+.4*o),b*(1-.05*L),t,d,off=.0,ruffle=.10)
        if op>.6:dots(sh,rng,12,.03,.10,c,.018)
    elif k==2:
        for i in range(5):petal(sh,rng,TAU*i/5+.2,.68*e,.33*(.5+.5*o),b,t,d,kind='point',vein=2)
        if op>.35:dots(sh,rng,5,.09,.10,hexc('#fbf6e2'),.028,True)
    elif k==3:
        for L,(n,le,wi) in enumerate([(20,.70,.075),(18,.57,.07),(15,.43,.062),(11,.29,.05)]):
            if op<.22*(3-L)-.1:continue
            for i in range(n):petal(sh,rng,TAU*i/n+L*.17+rng.normal(0,.04),le*e*(1+rng.normal(0,.06)),wi*(.7+.3*o),b*(1-.04*L),t,d,off=.03,kind='narrow',line=.62,curl=rng.normal(0,.5))
        dots(sh,rng,10,.01,.07,c,.017)
    elif k==4:
        for L,(n,le,wi) in enumerate([(9,.78,.20),(8,.62,.185),(6,.44,.15)]):
            if op<.3*(2-L)-.05:continue
            for i in range(n):petal(sh,rng,TAU*i/n+L*.36+rng.normal(0,.04),le*e,wi*(.6+.4*o),t if L==0 else t*.98,b,d,kind='point',vein=1)
        if op>.45:
            m=np.clip((.115-np.hypot(X,Y))*S*.35+.5,0,1);sh.cover(m,c);dots(sh,rng,8,.05,.075,hexc('#8a9a45'),.016);dots(sh,rng,16,.14,.20,c,.013,True)
    elif k==5:
        P=[(0,0)]+[(.30*np.cos(TAU*i/6),.30*np.sin(TAU*i/6)) for i in range(6)]+[(.53*np.cos(TAU*i/10+.2),.53*np.sin(TAU*i/10+.2)) for i in range(10)]
        order=list(range(len(P)))[::-1]
        for q in order:
            x,y=P[q];x*=e;y*=e;turn=rng.random()*1.5;mix=rng.random();bb=b*(1-mix*.5)+hexc('#b48fe0')*mix*.5
            for i in range(4):petal(sh,rng,TAU*i/4+turn,.205*(.6+.4*o),.115*(.6+.4*o),bb,t,d,line=.55,cx=x,cy=y)
            dots(sh,rng,1,0,.001,c,.021,cx=x,cy=y)
    elif k==6:
        for i in range(5):petal(sh,rng,TAU*i/5+.1+rng.normal(0,.04),.66*e,.27*(.55+.45*o),b,t,d,off=.02,notch=.16,vein=1)
        if op>.35:dots(sh,rng,12,.10*e,.25*e,c,.014,True)
    else:
        for L,(n,le,wi) in enumerate([(8,.80,.22),(8,.60,.19),(6,.38,.14)]):
            if op<.3*(2-L)-.05:continue
            for i in range(n):petal(sh,rng,TAU*i/n+L*.39,le*e,wi*(.6+.4*o),[b,hexc('#f2a6c8'),hexc('#ffd98a')][L],[t,hexc('#fff0c8'),hexc('#fffbe8')][L],[d,hexc('#a14a94'),hexc('#d98b3a')][L],kind='point',vein=1)
        if op>.4:dots(sh,rng,12,.05,.15,c,.016,True)
    return sh
def cell(sh,size):
    a=np.clip(sh.a,0,1);im=np.dstack([sh.rgb*a[...,None],a]);h=im.reshape(size,S//size,size,S//size,4).mean((1,3)) if S%size==0 else np.dstack([np.asarray(Image.fromarray(im[...,q]).resize((size,size),Image.LANCZOS)) for q in range(4)])
    al=np.clip(h[...,3],0,1);rgb=np.where(al[...,None]>1e-3,h[...,:3]/np.maximum(al[...,None],1e-3),1)
    return np.dstack([np.clip(rgb,0,1),al])
def save(a,name,q=88):
    Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8),'RGBA').save(os.path.join(OUT,name),'WEBP',quality=q,method=6,alpha_quality=92);print(name,a.shape,os.path.getsize(os.path.join(OUT,name)))
def loose(k,f):
    """떨어진 꽃잎 한 장이 뒤집히는 6칸"""
    sh=Sheet();rng=np.random.default_rng(300+k);b,t,d,c=[hexc(h) for h in PAL[k]];turn=np.cos(np.pi*f/6);sq=.30+.70*abs(turn);back=turn<0
    kind={2:'point',3:'narrow',4:'point',7:'point'}.get(k,'round');w={3:.30,4:.44,2:.52,7:.44}.get(k,.62)
    petal(sh,rng,.0,1.5,w,t if back else b,b if back else t,d,off=-.75,kind=kind,notch=.14 if k==6 else 0,ruffle=.08 if k==1 else 0,line=.8,vein=1,squash=sq,curl=.18)
    return sh
def dab(i):
    rng=np.random.default_rng(500+i);th=np.arctan2(Y,X);r=np.hypot(X,Y);R=.60
    for q in range(2,9):R=R+rng.normal(0,.05/q**.6)*np.cos(q*th+rng.random()*6.28)
    R=R+(noise(rng,7)-.5)*.16;sd=R-r;m=np.clip(sd/(.05+.16*noise(rng,3)),0,1);m=m*m*(3-2*m)
    pool=np.exp(-np.clip(sd,0,1)/.045)*.75+np.exp(-np.clip(sd-.12,0,1)/.05)*np.clip(sd/.12,0,1)*.18
    a=m*(.42+.24*noise(rng,4)+.34*pool+.035*GRAIN)
    for _ in range(7): # 튄 방울
        q=rng.random()*6.28;rr=.70+.22*rng.random();s=.012+.028*rng.random();a=np.maximum(a,np.clip((s-np.hypot(X-np.cos(q)*rr,Y-np.sin(q)*rr))*40,0,1)*.6)
    sh=Sheet();sh.rgb[:]=1;sh.a=np.clip(a,0,1).astype(np.float32);return sh
def one(job):
    return cell(flower(*job[1:]),CELL) if job[0]=='f' else cell(loose(*job[1:]),40) if job[0]=='p' else cell(dab(job[1]),CELL)
if __name__=='__main__':
    from multiprocessing import Pool
    os.makedirs(OUT,exist_ok=True)
    jobs=[('f',k,o) for k in range(8) for o in(.0,.28,.55,.8,1.)]+[('p',k,f) for k in range(8) for f in range(6)]+[('d',i) for i in range(6)]
    with Pool(4) as pool:got=pool.map(one,jobs,chunksize=1)
    save(np.vstack([np.hstack(got[k*5:k*5+5]) for k in range(8)]),'flowers.webp')
    save(np.vstack([np.hstack(got[40+k*6:46+k*6]) for k in range(8)]),'petals.webp',90)
    save(np.hstack(got[88:94]),'dabs.webp',80)
