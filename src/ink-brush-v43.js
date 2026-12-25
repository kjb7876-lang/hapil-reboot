/* 합일 v43 · 붓 도구 한 벌(12-24 AAA 점검)
 * 공격 예고와 판정 도형이 점선 상자·동그라미로 보여 그림이 아니라 설계도처럼 읽혔다. 같은 도형을 붓 자국으로 칠한다.
 * 그림은 tools/build-brush-kit-v43.py 가 구운 brush-kit.webp 한 장(알파)이고, 여기서는 색을 입혀 자리에 맞춰 찍기만 한다.
 * 판정과 그림이 어긋나지 않게 도형 안쪽만 칠하고(area 는 도형으로 오려 낸다), 테두리 획은 도형 경계 위에 얹는다.
 * 그림을 아직 못 받았으면 ready() 가 false 라서 부르는 쪽이 예전 선 그림을 그대로 쓴다. 시계·난수·저장 없음. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilInkBrush=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  var SRC='media/arcade-v43-ink/brush-kit.webp',W=360,H=640,TAU=Math.PI*2,SIZE=[1024,896];
  // [x,y,너비,높이] — tools/build-brush-kit-v43.py 의 LAYOUT 과 같다.
  var CELLS={
    flat:[[2,2,156,636],[162,2,156,636],[322,2,156,636]],
    line:[[484,2,508,26],[484,30,508,26],[484,58,508,26]],
    broken:[[484,86,508,26],[484,114,508,26],[484,142,508,26]],
    enso:[[484,172,252,252],[740,172,252,252]],
    blot:[[484,428,188,188],[676,428,188,188],[2,642,188,188]],
    wash:[[194,640,256,256]],
    grain:[[454,640,128,128]],
    beam:[[588,640,434,124]],
    fleck:[[588,768,434,124]]
  };
  var TONES={ink:'#1d1a20',paper:'#fff3dc',red:'#b8392d'};
  var RING=.43,BLOT=.42,BEAM=.6,START=-Math.PI/2-.12; // 고리·얼룩의 바깥 반지름(칸 너비 비율), 빛줄기 몸통 두께(칸 높이 비율), 고리를 그리기 시작하는 각
  var NONE={},img=null,sheets={},cuts={},patterns={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function load(){
    if(img||typeof root.Image!=='function'||typeof root.document==='undefined')return;
    img=new root.Image();img.decoding='async';img.src=SRC;
  }
  function ready(){return !!(img&&img.complete&&img.naturalWidth>=SIZE[0]);}
  function canvas(w,h){var c=root.document.createElement('canvas');c.width=w;c.height=h;return c;}
  // 색을 입힌 판. 색마다 한 번만 만든다.
  function sheet(tone){
    if(sheets[tone]||!ready())return sheets[tone]||null;
    var c=canvas(SIZE[0],SIZE[1]),g=c.getContext('2d');if(!g)return null;
    raw(1);
    try{g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=TONES[tone]||TONES.ink;g.fillRect(0,0,SIZE[0],SIZE[1]);}finally{raw(-1);}
    return sheets[tone]=c;
  }
  // 선·면에 입히는 결 무늬. grain 은 획의 마른 결, wash 는 넓은 번짐.
  function pattern(c,tone,kind){
    var key=tone+kind;if(patterns[key])return patterns[key];
    var S=sheet(tone);if(!S)return null;
    var q=CELLS[kind][0],cut=cuts[key];
    if(!cut){cut=cuts[key]=canvas(q[2],q[3]);cut.getContext('2d').drawImage(S,q[0],q[1],q[2],q[3],0,0,q[2],q[3]);}
    var p=c.createPattern(cut,'repeat');
    if(p&&p.setTransform&&kind==='grain'&&typeof root.DOMMatrix==='function')try{p.setTransform(new root.DOMMatrix([.5,0,0,.5,0,0]));}catch(e){}
    return patterns[key]=p;
  }
  function put(c,tone,kind,i,x,y,w,h,part){
    var S=sheet(tone);if(!S)return;
    var list=CELLS[kind],q=list[((i%list.length)+list.length)%list.length];
    c.drawImage(S,q[0],q[1],part?q[2]*part:q[2],q[3],x,y,w,h);
  }
  function opt(o,k,d){return o&&o[k]!=null?o[k]:d;}

  /* 네모난 면: 밑에 옅은 번짐을 고르게 깔고(판정 면 전체가 보인다) 그 위를 평붓으로 여러 번 내리긋는다.
     reveal 0~1 = 획이 그어진 만큼. 1 보다 작으면 갈라진 붓 끝이 앞머리에 온다(예고 시계). from<0 이면 반대쪽에서 긋는다. */
  function area(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>1&&h>1)||!ready())return;
    var tone=opt(o,'tone','ink'),vertical=opt(o,'along',h>=w?'y':'x')==='y',short=vertical?w:h,long=vertical?h:w;
    var a=c.globalAlpha*opt(o,'alpha',1),base=opt(o,'base',.42),reveal=opt(o,'reveal',1),seed=opt(o,'seed',0)|0,back=opt(o,'from',1)<0;
    c.save();c.beginPath();c.rect(x0-.5,y0-.5,w+1,h+1);c.clip();
    if(base>0){c.globalAlpha=a*base;c.fillStyle=pattern(c,tone,'wash')||TONES[tone];c.fillRect(x0,y0,w,h);}
    if(reveal>0){
      var n=Math.max(1,Math.round(short/opt(o,'brush',56))),step=short/n,sw=step*1.14,L=reveal<1?long*reveal+4:long*1.1+10;
      c.globalAlpha=a;
      if(vertical)c.transform(1,0,0,back?-1:1,x0,back?y1:y0);else c.transform(0,1,back?-1:1,0,back?x1:x0,y0);
      for(var i=0;i<n;i++){
        var u=(i+.5)*step,flip=(seed+i)&1;
        if(flip)c.transform(-1,0,0,1,2*u,0);
        put(c,tone,'flat',seed+i*2,u-sw/2,-5,sw,L);
        if(flip)c.transform(-1,0,0,1,2*u,0);
      }
    }
    c.restore();
  }
  // 두 점 사이 굵은 획(너비 w). 끝은 w/2 만큼 더 나간다(판정 캡슐과 같은 길이).
  function bar(c,x0,y0,x1,y1,w,o){
    var dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy);if(!(L>0))return;
    dx/=L;dy/=L;c.save();c.transform(-dy,dx,dx,dy,x0,y0);area(c,-w/2,-w/2,w/2,L+w/2,along(o));c.restore();
  }
  function along(o){var q={along:'y'};if(o)for(var k in o)q[k]=o[k];return q;}
  /* 가는 획. broken 이면 길이와 눌림이 제각각인 끊긴 붓 자국. one 이면 이어 붙이지 않고 한 획을 끝까지 늘인다(긴 선의 마디를 없앤다). 어두운 배경에서도 읽히게 한지색 밑획을 먼저 깐다(under:0 이면 뺀다). */
  var LAP=7;
  function joint(seed,i){return i+((Math.imul(seed*7+i*3+1,40503)>>>4)%100/100-.5)*.62;} // i 번째 이음매의 자리(칸 단위)
  function seg(c,x0,y0,x1,y1,width,o){
    var dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy);if(!(L>3)||!ready())return;
    var kind=opt(o,'broken',false)?'broken':'line',tone=opt(o,'tone','ink'),seed=opt(o,'seed',0)|0,under=opt(o,'under',.75);
    var span=kind==='broken'?212:250,n=opt(o,'one',false)?1:Math.max(1,Math.round(L/span)),pl=L/n,h=width*(kind==='broken'?2.05:1.75),a=c.globalAlpha;
    dx/=L;dy/=L;c.save();c.transform(dx,dy,-dy,dx,x0,y0);
    for(var pass=under>0?0:1;pass<2;pass++){
      var t=pass?tone:tone==='paper'?'ink':'paper',hh=pass?h:h+3.4,grow=pass?1.5:2.6;c.globalAlpha=a*(pass?opt(o,'alpha',1):under*opt(o,'alpha',1));
      for(var i=0;i<n;i++){
        // 이어 긋는 자리는 획마다 다르게, 넉넉히 겹친다: 나란한 띠들이 같은 높이에서 한꺼번에 마디지지 않는다
        var p0=i?joint(seed,i)*pl-LAP:-grow,p1=i<n-1?joint(seed,i+1)*pl+LAP:L+grow,flip=(seed+i)&1,m=p0+p1;
        if(flip)c.transform(-1,0,0,1,m,0);
        put(c,t,kind,seed+i,p0,-hh/2,p1-p0,hh,Math.min(1,(p1-p0)/span));
        if(flip)c.transform(-1,0,0,1,m,0);
      }
    }
    c.restore();
  }
  /* 빛줄기: +x 쪽으로 x0→x1, 몸통 두께가 정확히 w. 결을 길이에 맞춰 늘이지 않고 제 비율로 이어 붙인다(늘이면 쇠막대처럼 매끈했다).
     가장자리 붓털만 몸통 밖으로 나간다. flow 만큼 결이 x1 쪽으로 흘러간다. fleck 이면 몸통 대신 종이가 비치는 마른 결만 얹는다. */
  function beam(c,x0,x1,w,o){
    var S=sheet(opt(o,'tone','ink')),L=x1-x0;if(!S||!(L>1)||!(w>.5))return;
    var q=CELLS[opt(o,'fleck',false)?'fleck':'beam'][0],h=w/BEAM,pl=Math.max(88,h*q[2]/q[3]*(w<16?1.6:1)),k=q[2]/pl,at=opt(o,'flow',0)%pl;
    if(at>0)at-=pl;
    c.save();c.globalAlpha*=opt(o,'alpha',1);
    for(;at<L;at+=pl){
      var a=Math.max(0,at),b=Math.min(L,at+pl);if(b-a<.5)continue;
      c.drawImage(S,q[0]+(a-at)*k,q[1],(b-a)*k,q[3],x0+a,-h/2,b-a+.4,h);
    }
    c.restore();
  }
  /* 위험 예고 띠: 첫 순간부터 맞을 자리 전체가 인주 물로 물들고(12-24 1차 심사: 시작할 때 거의 안 보였다), 그 위를 붓이 from 쪽에서 끝까지 내려긋는다. 붓이 끝에 닿는 순간이 판정이다.
     넓은 띠는 면을 풀어 탄과 영웅이 붉은 판에 묻히지 않게 하고, 폭은 양 가장자리 획이 알린다. edge 면 가장자리만 긋는다(탄 위에 한 번 더 얹는 차례). */
  function lane(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>1&&h>1)||!ready())return;
    var vertical=opt(o,'along',h>=w?'y':'x')==='y',short=vertical?w:h,t=opt(o,'t',0),seed=opt(o,'seed',0)|0,calm=short>40?Math.max(.62,40/short):1,a=opt(o,'alpha',1),k,q;
    c.save();c.globalAlpha*=a;
    if(!opt(o,'edge',false)){
      q={along:vertical?'y':'x',tone:'paper',reveal:0,base:1,alpha:.3};area(c,x0,y0,x1,y1,q);
      var keep=c.globalAlpha;c.globalAlpha=keep*(.2+.06*t)*calm;c.fillStyle=TONES.red;c.fillRect(x0,y0,w,h);c.globalAlpha=keep;
      q.tone='red';q.base=.3;q.alpha=(.27+.21*t)*calm;q.reveal=Math.max(.06,t);q.seed=seed;q.from=opt(o,'from',1);q.brush=opt(o,'brush',54);area(c,x0,y0,x1,y1,q);
    }
    // 가장자리: 옅은 획이 처음부터 끝까지 자리를 알리고, 그 위로 짙은 획이 t 만큼 내려온다(끊긴 점선은 알약을 줄지어 놓은 것처럼 보였다)
    var back=opt(o,'from',1)<0,L=vertical?h:w,g0=back?L*(1-t):0,g1=back?L:L*t;
    for(k=0;k<2;k++){
      q={tone:'red',alpha:.4+.2*t,under:.5,seed:seed+k*2};if(vertical)seg(c,k?x1:x0,y0,k?x1:x0,y1,1.9+.7*t,q);else seg(c,x0,k?y1:y0,x1,k?y1:y0,1.9+.7*t,q);
      q.alpha=.95;q.under=.3;q.seed++;if(t>.03){if(vertical)seg(c,k?x1:x0,y0+g0,k?x1:x0,y0+g1,2.7+1.5*t,q);else seg(c,x0+g0,k?y1:y0,x0+g1,k?y1:y0,2.7+1.5*t,q);}
    }
    c.restore();
  }
  /* 보스 고유 공격·돌진·장판의 예고(12-25 두 번째 심사: 이 자리들만 옅은 먹이라 배경에 묻혔다). lane 과 같은 말을 쓴다:
     첫 순간부터 맞을 자리 전체에 붉은 물이 들고, 같은 붉은 붓이 t 만큼 자란다. 다 자라는 순간 먹으로 바뀌며 판정이 켜진다. 흑백 화면(mono 1)에서는 먹으로 그린다. */
  function omen(){var ink=root.HapilInk;return ink&&ink.mono===1?'ink':'red';}
  function omenArea(c,x0,y0,x1,y1,t,o){
    var hot=omen(),a=opt(o,'alpha',1);
    area(c,x0,y0,x1,y1,{tone:'paper',base:1,reveal:0,alpha:.3*a});
    area(c,x0,y0,x1,y1,{tone:hot,base:1,reveal:0,alpha:(.24+.06*t)*a});
    area(c,x0,y0,x1,y1,{tone:hot,base:0,reveal:Math.max(.06,t),alpha:(.3+.2*t)*a,seed:opt(o,'seed',0),from:opt(o,'from',1),along:opt(o,'along',y1-y0>=x1-x0?'y':'x'),brush:opt(o,'brush',56)});
  }
  function omenBar(c,x0,y0,x1,y1,w,t,o){
    var hot=omen(),a=opt(o,'alpha',1);
    bar(c,x0,y0,x1,y1,w,{tone:'paper',base:1,reveal:0,alpha:.3*a});
    bar(c,x0,y0,x1,y1,w,{tone:hot,base:1,reveal:0,alpha:(.24+.06*t)*a});
    bar(c,x0,y0,x1,y1,w,{tone:hot,base:0,reveal:Math.max(.06,t),alpha:(.3+.2*t)*a,seed:opt(o,'seed',0),from:opt(o,'from',1),brush:opt(o,'brush',90)});
  }
  function omenDisc(c,x,y,r,t,o){
    var hot=omen(),a=opt(o,'alpha',1),seed=opt(o,'seed',0)|0,spin=opt(o,'spin',seed);
    disc(c,x,y,r+2,{tone:'paper',alpha:.42*a,seed:seed,spin:spin});
    disc(c,x,y,r,{tone:hot,alpha:(.34+.06*t)*a,seed:seed,spin:spin});
    if(t>0)disc(c,x,y,r*(.3+.7*Math.min(1,t)),{tone:hot,alpha:(.34+.24*t)*a,seed:seed+1,spin:spin+2});
  }
  function omenBand(c,x,y,r,w,a0,a1,t,o){
    var hot=omen(),seed=opt(o,'seed',0)|0,a=opt(o,'alpha',1);
    band(c,x,y,r,w+4,a0,a1,{tone:'paper',alpha:.4*a,seed:seed});
    band(c,x,y,r,w,a0,a1,{tone:hot,alpha:.34*a,seed:seed});
    if(t>0)band(c,x,y,r,w,a0,a0+(a1-a0)*Math.min(1,t),{tone:hot,alpha:(.4+.25*t)*a,seed:seed});
  }
  // 네모 테두리. 화면 밖에 놓인 변은 긋지 않는다.
  function box(c,x0,y0,x1,y1,width,o){
    var q=along(o),s=opt(o,'seed',0)|0,over=2.5;
    if(x0>1){q.seed=s;seg(c,x0,Math.max(-8,y0-over),x0,Math.min(H+8,y1+over),width,q);}
    if(x1<W-1){q.seed=s+1;seg(c,x1,Math.max(-8,y0-over),x1,Math.min(H+8,y1+over),width,q);}
    if(y0>1){q.seed=s+2;seg(c,Math.max(-8,x0-over),y0,Math.min(W+8,x1+over),y0,width,q);}
    if(y1<H-1){q.seed=s+1;seg(c,Math.max(-8,x0-over),y1,Math.min(W+8,x1+over),y1,width,q);}
  }
  // 한 붓에 돌린 고리. reveal 만큼만 그으면 그 자체가 시계다. 바깥 둘레가 r 이다.
  function ring(c,x,y,r,o){
    if(!(r>1)||!ready())return;
    var tone=opt(o,'tone','ink'),f=opt(o,'reveal',1),S=r/RING,a=c.globalAlpha*opt(o,'alpha',1),under=opt(o,'under',.6),i=opt(o,'thin',r>52)?1:0,spin=opt(o,'spin',0);
    if(f<=0)return;
    c.save();c.translate(x,y);if(spin)c.rotate(spin);
    if(f<1){c.beginPath();c.moveTo(0,0);c.arc(0,0,r*1.25,START,START+TAU*f);c.closePath();c.clip();}
    if(under>0){c.globalAlpha=a*under;var U=S*1.03;put(c,tone==='paper'?'ink':'paper','enso',i,-U/2,-U/2,U,U);}
    c.globalAlpha=a;put(c,tone,'enso',i,-S/2,-S/2,S,S);
    c.restore();
  }
  // 먹 얼룩. 바깥 둘레가 r 이다.
  function disc(c,x,y,r,o){
    if(!(r>1)||!ready())return;
    var S=r/BLOT,spin=opt(o,'spin',0);
    c.save();c.globalAlpha*=opt(o,'alpha',1);c.translate(x,y);if(spin)c.rotate(spin);
    put(c,opt(o,'tone','ink'),'blot',opt(o,'seed',0)|0,-S/2,-S/2,S,S);c.restore();
  }
  // 휜 띠(번지는 고리): 평붓 획을 짧게 잘라 둘레를 따라 잇는다.
  function band(c,x,y,R,w,a0,a1,o){
    var tone=opt(o,'tone','ink'),S=sheet(tone),len=Math.abs(a1-a0)*R;if(!S||!(len>2)||!(w>.5))return;
    var n=Math.max(3,Math.ceil(len/20)),q=CELLS.flat[opt(o,'seed',0)%3],da=(a1-a0)/n,l=len/n+.8,use=q[3]*.86,rep=Math.max(1,Math.round(len/420)),cull=opt(o,'cull',false),pad=l+w;
    c.save();c.globalAlpha*=opt(o,'alpha',1);c.translate(x,y);
    for(var i=0;i<n;i++){
      var am=a0+(i+.5)*da,co=Math.cos(am),si=Math.sin(am),u=i/n*rep,k=Math.floor(u),v=u-k;if(k&1)v=1-v;
      if(cull&&(x+co*R<-pad||x+co*R>W+pad||y+si*R<-pad||y+si*R>H+pad))continue; // 화면 밖 조각은 그리지 않는다(큰 고리)
      var sh=use*rep/n,sy=q[1]+18+Math.max(0,Math.min(use-sh,v*use-(k&1?sh:0)));
      c.save();c.transform(co,si,-si,co,co*R,si*R);c.drawImage(S,q[0]+4,sy,q[2]-8,Math.max(2,sh),-w/2,-l/2,w,l);c.restore();
    }
    c.restore();
  }
  /* 둥근 획: 붓털 여러 가닥을 나란히 긋는다. 시작은 둥글게 눌린 붓머리, 끝은 가닥마다 길이가 달라 갈라진 붓 자국이 된다.
     한 길(path)에 모아 한 번에 칠하므로 옅게 칠해도 겹친 얼룩이나 이음매가 없다. a1<a0 이면 거꾸로 긋는다. */
  function sweep(c,x,y,R,w,a0,a1,o){
    var span=Math.abs(a1-a0),dir=a1>=a0?1:-1,seed=opt(o,'seed',0)|0,tone=opt(o,'tone','ink');if(!(span*R>1)||!(w>.5)||!(R>w/2))return;
    var n=Math.max(5,Math.min(13,Math.round(w/2.4))),d=w/n,dry=Math.min(span*.4,opt(o,'dry',w*1.5)/R),i,u,r,head,tail,h;
    c.save();c.globalAlpha*=opt(o,'alpha',1);c.lineCap='butt';c.lineWidth=d*1.3;c.strokeStyle=TONES[tone]||tone;c.beginPath();
    for(i=0;i<n;i++){
      u=(i+.5)/n*2-1;r=R+u*(w-d)/2;h=((i*37+seed*53+11)%29)/29; // 가닥마다 다른 길이(난수 대신 고정된 수열)
      head=(1-Math.sqrt(Math.max(0,1-u*u*.92)))*w*.5/R;tail=dry*(.12+.88*h)*(.55+.45*u*u);
      if(head+tail>=span)continue;
      c.moveTo(x+Math.cos(a0+dir*head)*r,y+Math.sin(a0+dir*head)*r);c.arc(x,y,r,a0+dir*head,a1-dir*tail,dir<0);
    }
    c.stroke();
    if(tone==='ink'&&w>11&&opt(o,'fleck',true)){ // 마른 결: 획이 가는 쪽을 따라 한지가 비친다. 끝으로 갈수록 길고 많다
      c.strokeStyle=TONES.paper;c.globalAlpha*=.34;c.lineWidth=.9;c.beginPath();
      for(i=0;i<n;i++){
        h=((i*23+seed*31+7)%19)/19;r=R+((i+.98)/n*2-1)*(w-d)/2;head=span*(.25+.5*h);tail=head+span*(.1+.22*((i*7+seed)%5)/5);
        c.moveTo(x+Math.cos(a0+dir*head)*r,y+Math.sin(a0+dir*head)*r);c.arc(x,y,r,a0+dir*head,a0+dir*Math.min(span-dry*.3,tail),dir<0);
      }
      c.stroke();
    }
    c.restore();
  }
  // 화살촉: (ux,uy) 쪽으로 (x,y)에서 만나는 두 획.
  function tip(c,x,y,ux,uy,r,width,o){ // 끝을 눌러 찍고 뒤로 가늘게 뺀 점 둘(짧은 선으로 그리면 뭉툭한 막대 둘로 보였다)
    dab(c,x,y,x-r*1.25*(ux-uy*.72),y-r*1.25*(uy+ux*.72),width*2.1,o);dab(c,x,y,x-r*1.25*(ux+uy*.72),y-r*1.25*(uy-ux*.72),width*2.1,o);
  }
  // 붓으로 콕 찍어 뺀 점: (x0,y0) 에 눌러 (x1,y1) 쪽으로 가늘게 뺀다. 끊긴 획 칸(broken)의 점들을 하나씩 쓴다.
  var DABS=[[488,93,59,12],[619,94,52,13],[777,94,60,12],[488,121,52,14],[641,122,37,12],[913,119,54,15],[636,148,68,14],[786,149,42,13]];
  function dab(c,x0,y0,x1,y1,width,o){
    var dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy);if(!(L>1)||!ready())return;
    var tone=opt(o,'tone','ink'),q=DABS[opt(o,'seed',0)&7],under=opt(o,'under',.75),a=c.globalAlpha*opt(o,'alpha',1);
    dx/=L;dy/=L;c.save();c.transform(dx,dy,-dy,dx,x0,y0);
    for(var pass=under>0?0:1;pass<2;pass++){
      var g=pass?0:1.8,S=sheet(pass?tone:tone==='paper'?'ink':'paper');if(!S)break;
      c.globalAlpha=a*(pass?1:under);c.drawImage(S,q[0],q[1],q[2],q[3],-width*.4-g,-width/2-g,L+width*.4+g*2,width+g*2);
    }
    c.restore();
  }
  // 가로로 한 번 그은 넓은 획(글씨 밑판). 양끝의 갈라진 붓 자국이 그대로 남는다. reveal 만큼만 왼쪽부터 짙어진다.
  function plate(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0,f=opt(o,'reveal',1);if(!(w>2&&h>2)||!ready()||f<=0)return;
    c.save();if(f<1){c.beginPath();c.rect(x0-6,y0-h,(w+12)*f,h*3);c.clip();}
    c.globalAlpha*=opt(o,'alpha',1);c.transform(0,1,1,0,x0,y0);put(c,opt(o,'tone','ink'),'flat',opt(o,'seed',0)|0,0,0,h,w);c.restore();
  }
  /* 찢은 한지 쪽지(결산·보상 글의 밑판): 뜯긴 가장자리에 밝은 속살이 비치고 아래로 옅은 그늘이 진다. 들쭉날쭉함은 고정된 수열이라 떨리지 않는다. */
  function note(c,x,y,w,h,o){
    if(!(w>8&&h>8))return;
    var seed=opt(o,'seed',0)|0,a=c.globalAlpha*opt(o,'alpha',1),amp=Math.min(2.1,h*.05);
    function rip(i){var v=Math.sin((i+seed*7)*12.9898)*43758.5453;v-=Math.floor(v);return v>.86?v*1.5:v;}
    function path(dx,dy,grow){
      var n=0,i,k=[[x,y,1,0,w,0,-1],[x+w,y,0,1,h,1,0],[x+w,y+h,-1,0,w,0,1],[x,y+h,0,-1,h,-1,0]];c.beginPath();
      for(i=0;i<4;i++){var q=k[i],m=Math.max(2,Math.round(q[4]/6.5));for(var j=0;j<m;j++,n++){var t=j/m*q[4],e=grow-amp*rip(n);c[n?'lineTo':'moveTo'](q[0]+q[2]*t+q[5]*e+dx,q[1]+q[3]*t+q[6]*e+dy);}}
      c.closePath();
    }
    c.save();
    c.globalAlpha=a*.2;c.fillStyle=TONES.ink;path(1.4,2.6,1);c.fill();
    c.globalAlpha=a*.95;c.fillStyle='#fffaf0';path(0,0,1.3);c.fill();
    c.globalAlpha=a;c.fillStyle='#f2e8d2';path(0,0,-.2);c.fill();
    if(ready()){c.globalAlpha=a*.07;c.fillStyle=pattern(c,'ink','wash')||TONES.ink;c.fill();}
    c.restore();
  }
  // 이미 놓인 길(path)을 마른 붓결로 긋는다.
  function stroke(c,tone,width){c.strokeStyle=pattern(c,tone,'grain')||TONES[tone]||tone;c.lineWidth=width;c.stroke();}
  return {SRC:SRC,SIZE:SIZE,CELLS:CELLS,TONES:TONES,load:load,ready:ready,sheet:sheet,pattern:pattern,put:put,area:area,bar:bar,seg:seg,beam:beam,lane:lane,box:box,ring:ring,disc:disc,band:band,sweep:sweep,tip:tip,dab:dab,omen:omen,omenArea:omenArea,omenBar:omenBar,omenDisc:omenDisc,omenBand:omenBand,plate:plate,note:note,stroke:stroke,
    _reset:function(fake){img=fake||null;sheets={};cuts={};patterns={};}};
});
