#!/usr/bin/env python3
"""채색·만개(src/ink-hue-v43.js)가 쓰는 담채 꽃 그림을 만든다. 외부 그림 없이 계산만으로 그린다.
  media/arcade-v43-hue/flowers.webp  가로 5칸(봉오리→만개) × 자세 3(정면·비스듬히·옆모습) × 세로 8줄(부마다 다른 꽃), 한 칸 128px
  media/arcade-v43-hue/petals.webp   가로 6칸(뒤집히는 꽃잎 한 바퀴) × 세로 8줄, 한 칸 40px
  media/arcade-v43-hue/dabs.webp     물감 번짐 6종, 한 칸 128px(흰색 + 투명도, 색은 게임에서 입힌다)
  media/arcade-v43-hue/bloom.webp    가지·잎 없는 활짝 핀 꽃 여덟(4×2, 한 칸 288px): 영웅 발밑의 큰 꽃·단추·수 세기에 쓴다
  media/arcade-v43-hue/wash.webp     담채가 번질 높낮이 두 장과 종이 알갱이(가로로 나란히, 회색, 사방이 이어짐). 화면이 단계마다 다른 깊이에서 잘라 쓴다
그리는 법: 호분을 깔고 그 위에 결이 보이는 붓질로 물감을 올린 뒤, 굵기가 크게 변하고 군데군데 끊기는 먹선(갈필)을 두른다. 잎과 가지는 먹의 농담만으로 한 번에 친다(몰골).
첫 판(12-30)은 고른 가는 선과 매끈한 번짐이라 먹 배경 위의 스티커처럼 보였다(심사 7.39)."""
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
    if kind=='round':w=np.sqrt(np.clip(1-((uu-.60)/.402)**2,0,1))*(uu>.6)+(uu<=.6)*(.16+.84*np.clip(uu/.6,0,1)**.62)
    elif kind=='point':w=np.sin(np.pi*np.clip(uu,0,1)**.78)**.85*(1-.12*uu)
    elif kind=='narrow':w=(np.clip(uu/.25,0,1)**.5)*np.sqrt(np.clip(1-((uu-.72)/.281)**2,0,1))*(uu>.72)+(uu<=.72)*(.35+.65*np.clip(uu/.72,0,1)**.8)
    else:w=np.sin(np.pi*uu**.7)**.7
    n=N(rng,5);edge=(n-.5)*.26
    if ruffle:edge=edge+ruffle*np.sin(v*17+rng.random()*6)*np.clip(uu-.45,0,1)*1.3+ruffle*(N(rng,13)-.5)*1.2
    end=1.0-notch*np.exp(-(v/.22)**2)-(.04*(n-.5))
    sd=np.minimum(w+edge*w-np.abs(v),(end-u)*length/width*1.5)*width;sd=np.where(u<0,-1,sd)
    aa=1.6/S;mask=np.clip(sd/aa*.5+.5,0,1)
    if mask.max()<=0:return
    pool=np.exp(-np.clip(sd,0,1)/(.018+.012*width))        # 물이 마르며 가장자리에 고인 안료
    t=np.clip(uu*1.08,0,1)[...,None];wet=N(rng,4)[...,None]
    # 붓결: 꽃잎 길이를 따라 흐르는 가는 줄. 물감이 마르며 끝에서 갈라진다
    hair=np.interp((v+1.6)*17+rng.random()*30,np.arange(90),rng.random(90)).astype(np.float32);hair2=np.interp((v+1.6)*41+rng.random()*40,np.arange(190),rng.random(190)).astype(np.float32);hair=.62*hair+.38*hair2
    col=base*(1-t)+tip*t;k=(.36*pool+.52*(1-uu)**1.7+.34*(wet[...,0]-.5)+.34*(hair-.52)*(.35+.65*uu)+.05*GRAIN[box])[...,None]
    col=np.clip(col*(1-np.clip(k,0,.92))+deep*np.clip(k,0,.92),0,1)
    dry=np.clip((hair-.60)*3.2,0,1)*np.clip((uu-.42)*2.2,0,1);light=np.clip(np.clip(N(rng,3)-.55,0,1)*.7+dry*.55,0,.8)[...,None];col=col*(1-light)+light*np.array([.985,.965,.93],np.float32)
    shade=gaussian_filter(mask,8);sheet.rgb*=1-(np.clip(shade-mask,0,1)*.34)[...,None]*(sheet.a[...,None])  # 아래 꽃잎에 지는 옅은 그늘
    sheet.cover(mask,np.clip(col,0,1))
    # 먹선: 한쪽(아래·오른쪽)은 눌러 굵게, 반대쪽은 스쳐 가늘게. 군데군데 마른 붓이라 끊긴다
    nx=-sa*np.sign(v)*.7+ca*np.clip(uu-.75,0,1);ny=ca*np.sign(v)*.7+sa*np.clip(uu-.75,0,1);press=np.clip(.5+.75*(ny*.8+nx*.45),.08,1)
    brush=(.004+.017*press*(.35+.9*N(rng,5)))*min(1,width/.16+.28);ln=np.clip(1.35-np.abs(sd-brush*.45)/brush,0,1)*np.clip((sd>-.004)*1.,0,1)
    gap=np.clip((N(rng,11)*.62+hair2*.38-.30)*5,0,1);sheet.ink(ln*(.30+.70*gap)*(.62+.38*press),min(1,line*1.18))
    if vein:
        for q in range(-vein,vein+1):
            vv=v-q*.26*np.sin(np.pi*np.clip(uu,0,1)**.8)*1.1;l=np.clip(1-np.abs(vv)*width/.0055,0,1)*(uu>.12)*(uu<.82)*mask;sheet.ink(l*(.5+.5*N(rng,8)),.22 if vein<2 else .42)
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
def stroke(sheet,rng,pts,w0,w1,k=.86,dry=.5):
    """먹 한 붓: 점들을 부드럽게 잇는 가지. 굵기가 w0→w1 로 빠지고 갈필로 끊긴다"""
    P=np.array(pts,np.float32);q=np.linspace(0,1,40);n=len(P)-1;xs=np.zeros(40);ys=np.zeros(40)
    from math import comb
    for i,(x,y) in enumerate(P):b=comb(n,i)*q**i*(1-q)**(n-i);xs+=b*x;ys+=b*y
    best=np.full((S,S),9.,np.float32);tt=np.zeros((S,S),np.float32);side=np.zeros((S,S),np.float32)
    for i in range(39):
        dx,dy=xs[i+1]-xs[i],ys[i+1]-ys[i];L=dx*dx+dy*dy+1e-9;t=np.clip(((X-xs[i])*dx+(Y-ys[i])*dy)/L,0,1);d=np.hypot(X-xs[i]-t*dx,Y-ys[i]-t*dy);m=d<best;best[m]=d[m];tt[m]=((i+t)/39)[m];side[m]=np.sign((X-xs[i])*dy-(Y-ys[i])*dx)[m]
    w=(w0*(1-tt)+w1*tt)*(.72+.56*noise(rng,7));m=np.clip((w-best)*S*.4+.5,0,1);hair=np.interp((side*best/np.maximum(w,1e-4)+1)*6+tt*1.5,np.arange(16),rng.random(16));gap=np.clip((hair*.6+noise(rng,12)*.4-.28)*4.5,0,1)
    sheet.ink(m*(1-dry+dry*gap),k)
def inkleaf(sheet,rng,x,y,ang,length,width,tone,k=.82):
    """먹잎(몰골): 붓을 눌렀다 빼는 한 획. 농담이 끝으로 옅어지고 잎맥만 짙다. tone 은 살짝 도는 물감색"""
    ca,sa=np.cos(ang),np.sin(ang);u=((X-x)*ca+(Y-y)*sa)/length;v=(-(X-x)*sa+(Y-y)*ca)/width;v=v-rng.normal(0,.35)*u*u;uu=np.clip(u,0,1)
    w=np.sin(np.pi*uu**.72)**.9*(1+.18*(noise(rng,6)-.5));sd=(w-np.abs(v))*width;sd=np.where((u<0)|(u>1),-1,sd);m=np.clip(sd*S*.4+.5,0,1)
    if m.max()<=0:return
    hair=np.interp((v+1.5)*11+uu*2,np.arange(60),rng.random(60));wet=noise(rng,4);dark=np.clip(.80-.42*uu+.34*(wet-.5)+.30*(hair-.5)+.25*np.exp(-np.clip(sd,0,1)/.012),.16,1)
    c=INK*dark[...,None]+(tone*.72+.10)*(1-dark[...,None]);hole=np.clip((hair-.80)*5,0,1)*np.clip((uu-.5)*2.4,0,1);a=(m*k*(1-.75*hole))[...,None]
    sheet.rgb=sheet.rgb*(1-a)+c*a;sheet.a=sheet.a+(1-sheet.a)*a[...,0];sheet.ink(np.clip(1-np.abs(v)*width/.0065,0,1)*(uu>.03)*(uu<.86)*m,.75)
# 분홍 꽃은 흰빛에 가깝게 두고 심만 짙게 한다: 붉은 위험 예고와 한 덩어리로 보이지 않게(심사 12-30)
PAL={ # 바탕(심), 끝, 고인 안료, 꽃술
 0:('#efb9cf','#fdf3f1','#a8437f','#e8b64a'),1:('#cf78b4','#f6dcea','#7d2a72','#efc75c'),2:('#6a5acb','#b3a6f0','#2f2478','#f6e9b4'),3:('#eeb02c','#fbe59a','#a85e12','#8a5a1e'),
 4:('#e9a6c6','#fdf6f3','#a24a90','#e2b93f'),5:('#6d8edf','#cfdcf7','#33479c','#f4eec9'),6:('#eec3d8','#fffaf8','#a65a96','#dd9443'),7:('#66b2d6','#eadcf6','#4b47a6','#ffe08a')}
GREEN=(hexc('#5d8f6d'),hexc('#a8c793'))
def tilt(sheet,q,shift):
    """정면 꽃을 눕혀 비스듬한 꽃으로: 앞쪽(아래) 꽃잎이 짧아지고 뒤쪽이 길어진다"""
    from scipy.ndimage import map_coordinates
    ys=(Y-shift);d=np.clip(1.0-.34*ys,.55,1.5);sy=ys/q*d;sx=X*d;co=[(sy+1)*S/2,(sx+1)*S/2]
    pre=sheet.rgb*sheet.a[...,None];a=map_coordinates(sheet.a,co,order=1,cval=0);rgb=np.dstack([map_coordinates(pre[...,i],co,order=1,cval=0) for i in range(3)]);sheet.rgb=np.where(a[...,None]>1e-3,rgb/np.maximum(a[...,None],1e-3),1).astype(np.float32);sheet.a=a.astype(np.float32)
def under(k,o,pose,rng):
    """꽃 뒤의 먹 가지와 먹잎, 벽에 지는 그늘"""
    sh=Sheet();tone=GREEN[0] if k!=3 else hexc('#7d8a52');g=.55+.45*o
    if pose==2:stroke(sh,rng,[(.02,.18),(-.05,.45),(.10,.70),(.02,.97)],.030,.050)
    else:
        a=[2.2,.9,3.6][(k+pose)%3];stroke(sh,rng,[(0,0),(np.cos(a)*.45+.1,np.sin(a)*.45),(np.cos(a+.3)*.95,np.sin(a+.3)*.95)],.022,.046)
    base=[(.5,1.),(2.45,.95),(4.25,.72)] if pose<2 else [(.75,.8),(2.6,.9)]
    for a,l in base:
        x,y=(0,0) if pose<2 else (.02,.42);inkleaf(sh,rng,x+np.cos(a)*.10,y+np.sin(a)*.10,a+rng.normal(0,.16)+(k*.35 if pose<2 else 0),(.74*l+.1*rng.random())*g+(.06 if pose==2 else 0),(.13+.05*rng.random())*g,tone)
    if o<.3 and pose<2:return sh
    return sh
def flower(k,o,pose=0):
    """k 꽃 종류, o 0..1 벌어진 정도, pose 0 정면 1 비스듬히 2 옆모습"""
    rng=np.random.default_rng(100+k+pose*40);low=under(k,o,pose,rng)
    if pose==2:top=side(k,o,rng)
    else:
        top=front(k,o,rng)
        if pose==1:tilt(top,.62,-.02)
    a=top.a[...,None];sh=Sheet();soft=gaussian_filter(np.roll(np.roll(top.a,14,0),6,1),11)*.62  # 벽에 지는 먹 그늘
    la=low.a[...,None];lowrgb=low.rgb*la+INK*(1-la)*soft[...,None];al=low.a+(1-low.a)*soft;lowrgb=np.where(al[...,None]>1e-3,lowrgb/np.maximum(al[...,None],1e-3),1)
    sh.rgb=(top.rgb*a+lowrgb*(1-a)*al[...,None]);sh.a=(top.a+(1-top.a)*al).astype(np.float32);sh.rgb=np.where(sh.a[...,None]>1e-3,sh.rgb/np.maximum(sh.a[...,None],1e-3),1).astype(np.float32);return sh
def side(k,o,rng):
    """옆모습: 꽃받침에서 부채처럼 벌어진 꽃잎. 뒤 → 앞 순서로 쌓는다"""
    sh=Sheet();b,t,d,c=[hexc(h) for h in PAL[k]];e=.46+.54*o;up=-np.pi/2;cy=.20
    if k==5:
        TAU=2*np.pi;P=sorted([(.50*np.cos(q)*r,-.30-.34*np.sin(q)*r+.10) for r in(.35,.7,1.) for q in np.linspace(.0,np.pi,4+int(r*4))],key=lambda z:z[1])
        for x,y in P:
            turn=rng.random()*1.5;mix=rng.random();bb=b*(1-mix*.5)+hexc('#b48fe0')*mix*.5
            for i in range(4):petal(sh,rng,TAU*i/4+turn,.20*e,.11*e,bb,t,d,line=.6,cx=x*e,cy=y*e+.1,squash=.82)
        return sh
    n,le,wi,kind,spread={0:(5,.60,.27,'round',1.05),1:(9,.66,.25,'round',1.25),2:(5,.70,.26,'point',.95),3:(15,.66,.075,'narrow',1.35),4:(9,.76,.19,'point',1.15),6:(5,.66,.25,'round',1.05),7:(9,.78,.20,'point',1.2)}[k];spread*=.30+.70*o
    order=sorted(range(n),key=lambda i:-abs(i-(n-1)/2))
    for lay in range(2 if n<8 else 3):
        for i in order:
            f=(i-(n-1)/2)/((n-1)/2);a=up+f*spread*(1-.22*lay)+rng.normal(0,.05)
            if lay and abs(f)>.75:continue
            petal(sh,rng,a,le*e*(1-.17*lay)*(1-.12*abs(f)),wi*(.55+.45*o)*(1-.10*lay),b*(1-.05*lay),t,d,off=-.02,kind=kind,notch=.14 if k==6 else 0,ruffle=.10 if k==1 else 0,vein=1 if kind=='point' else 0,cy=cy,curl=f*.18)
    if k in(0,6) and o>.5:dots(sh,rng,7,.40*e,.52*e,c,.015,True,cy=cy-.05)
    inkleaf(sh,rng,-.10,.10,.75,.30,.07,GREEN[0],.9);inkleaf(sh,rng,.12,.10,2.4,.30,.07,GREEN[0],.9);return sh
def front(k,o,rng):
    sh=Sheet();b,t,d,c=[hexc(h) for h in PAL[k]];TAU=2*np.pi;e=.42+.58*o;op=o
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
            for i in range(n):petal(sh,rng,TAU*i/n+L*.39,le*e,wi*(.6+.4*o),[b,hexc('#b79be6'),hexc('#ffd98a')][L],[t,hexc('#f4eefc'),hexc('#fffbe8')][L],[d,hexc('#6a4aa6'),hexc('#d98b3a')][L],kind='point',vein=1)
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
def washes():
    """담채가 번질 자리의 높낮이 두 장 + 종이 알갱이 한 장(회색, 각 256×512, 상하좌우가 이어진다).
    화면(src/ink-hue-v43.js hueMap)이 이 높낮이를 단계마다 다른 깊이에서 잘라 물감 자리·물이 고인 테·종이 여백을 만든다"""
    H,W=512,256;out=[]
    def field(rng,cy,cx):
        z=zoom(rng.random((cy,cx)).astype(np.float32),(H/cy,W/cx),order=3,mode='grid-wrap',grid_mode=True);return (z-z.min())/(z.max()-z.min())
    for seed in(31,77):
        rng=np.random.default_rng(seed);f=.58*field(rng,6,3)+.27*field(rng,13,6)+.11*field(rng,32,16)+.04*field(rng,80,40);f=(f-f.min())/(f.max()-f.min())
        q=np.argsort(np.argsort(f.ravel())).reshape(f.shape)/f.size;out.append(.5*f+.5*q)  # 어느 깊이에서 잘라도 덮는 넓이가 고르게
    g=gaussian_filter(np.random.default_rng(5).random((H,W)).astype(np.float32),1.1,mode='wrap');out.append(np.clip(.5+(g-g.mean())/g.std()*.16,0,1))
    z=np.hstack(out);return np.dstack([z,z,z,np.ones_like(z)])
def face(k):
    """가지 없는 꽃 한 송이. 돌면서 피므로 그늘도 두지 않는다"""
    return front(k,1.,np.random.default_rng(100+k))
def one(job):
    if job[0]=='b':return cell(face(job[1]),288)
    return cell(flower(*job[1:]),CELL) if job[0]=='f' else cell(loose(*job[1:]),40) if job[0]=='p' else cell(dab(job[1]),CELL)
if __name__=='__main__':
    from multiprocessing import Pool
    os.makedirs(OUT,exist_ok=True)
    jobs=[('b',k) for k in range(8)]+[('f',k,o,q) for k in range(8) for q in range(3) for o in(.0,.28,.55,.8,1.)]+[('p',k,f) for k in range(8) for f in range(6)]+[('d',i) for i in range(6)]
    with Pool(4) as pool:got=pool.map(one,jobs,chunksize=1)
    save(np.vstack([np.hstack(got[0:4]),np.hstack(got[4:8])]),'bloom.webp',86);got=got[8:]
    save(np.vstack([np.hstack(got[k*15:k*15+15]) for k in range(8)]),'flowers.webp',84)
    save(np.vstack([np.hstack(got[120+k*6:126+k*6]) for k in range(8)]),'petals.webp',90)
    save(np.hstack(got[168:174]),'dabs.webp',80);save(washes(),'wash.webp',88)
