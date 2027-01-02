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
  var SRC='media/arcade-v43-ink/brush-kit.webp?v=20261225',W=360,H=640,TAU=Math.PI*2,SIZE=[1024,1284];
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
    fleck:[[588,768,434,124]],
    wet:[[2,898,38,384],[44,898,68,384],[116,898,132,384],[252,898,252,384]],
    cap:[[514,898,38,128],[556,898,68,128],[628,898,132,128],[764,898,252,128]]
  };
  var TONES={ink:'#1d1a20',paper:'#fff3dc',red:'#b8392d',frost:'#f3f6fa',jade:'#1f7359'}; // frost: 붉은 예고 밑에 까는 찬 흰빛. 따뜻한 종이색 스테이지에서 예고가 바탕에 녹던 것(7차 심사)
  var RING=.43,BLOT=.42,BEAM=.6,START=-Math.PI/2-.12,RIM=8,FINE=2; // 고리·얼룩의 바깥 반지름(칸 너비 비율), 빛줄기 몸통 두께(칸 높이 비율), 고리를 그리기 시작하는 각, 번진 띠의 물 자국 자리와 촘촘함(칸 px ÷ 화면 단위)
  var NONE={},img=null,sheets={},cuts={},patterns={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function load(){
    if(img||typeof root.Image!=='function'||typeof root.document==='undefined')return;
    img=new root.Image();img.decoding='async';img.src=SRC;
    slabImg=new root.Image();slabImg.decoding='async';slabImg.src=SLAB;
  }
  var SLAB='media/arcade-v43-ink/slab.webp?v=20270205-strike',SLAB_SIZE=640,slabImg=null,slabCut=null,slabFill=null;
  function ready(){return !!(img&&img.complete&&img.naturalHeight>=SIZE[1]);} // 예전 판(높이 896)이 캐시에 남아 있으면 번진 띠 칸이 없다
  function canvas(w,h){var c=root.document.createElement('canvas');c.width=w;c.height=h;return c;}
  // 색을 입힌 판. 색마다 한 번만 만든다.
  function sheet(tone){
    if(sheets[tone]||!ready())return sheets[tone]||null;
    var c=canvas(SIZE[0],SIZE[1]),g=c.getContext('2d');if(!g)return null;
    raw(1);
    try{g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=TONES[tone]||TONES.ink;g.fillRect(0,0,SIZE[0],SIZE[1]);}finally{raw(-1);}
    c.inkAtlas=Object.keys(CELLS).reduce(function(l,k){return l.concat(CELLS[k]);},[]);return sheets[tone]=c;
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
  /* 나란히 긋는 평붓. 이웃한 획이 닿는 옆은 서로 풀어 섞는다(겹친 자리가 두 겹으로 짙어지면 띠 여러 장을 이어 붙인 티가 난다, 12-25 3차 심사).
     l·r = 왼쪽·오른쪽에 이웃이 있는가. 옆을 푼 자국은 처음 쓸 때 한 번만 만든다. */
  var MELT=44,SOFT=40,melted={};
  function strip(tone,i,l,r){
    var q=CELLS.flat[((i%3)+3)%3],S=sheet(tone),key=tone+q[0]+(l?'l':'')+(r?'r':''),cut=melted[key],g,m;
    if(!S||!(l||r))return S&&{image:S,x:q[0],y:q[1],w:q[2],h:q[3]};
    if(!cut){
      cut=canvas(q[2],q[3]);g=cut.getContext('2d');raw(1);
      try{
        g.drawImage(S,q[0],q[1],q[2],q[3],0,0,q[2],q[3]);g.globalCompositeOperation='destination-in';m=g.createLinearGradient(0,0,q[2],0);
        m.addColorStop(0,l?'rgba(0,0,0,0)':'#000');if(l)m.addColorStop(MELT/q[2],'#000');if(r)m.addColorStop(1-MELT/q[2],'#000');m.addColorStop(1,r?'rgba(0,0,0,0)':'#000');
        g.fillStyle=m;g.fillRect(0,0,q[2],q[3]);
      }finally{raw(-1);}
      melted[key]=cut;
    }
    return {image:cut,x:0,y:0,w:q[2],h:q[3]};
  }
  function combs(c,tone,short,n,o){ // 너비 short 를 획 n 개로. o: seed, y·h(획의 처음과 길이), join [왼쪽, 오른쪽 이웃], ragged(앞머리가 들쭉날쭉한 정도)
    var step=short/n,join=o.join||NONE,i,l,r,flip,q,w,x,lap;
    for(i=0;i<n;i++){
      l=!!(i>0||join[0]);r=!!(i<n-1||join[1]);flip=(o.seed+i)&1;q=strip(tone,o.seed+i*2,flip?r:l,flip?l:r);if(!q)return;
      lap=MELT/q.w;w=l&&r?step/(1-lap):l||r?step*1.05/(1-lap/2):step*1.1;x=i*step-(l?w*lap/2:step*.05);
      if(flip)c.transform(-1,0,0,1,2*x+w,0);
      c.drawImage(q.image,q.x,q.y,q.w,q.h,x,o.y,w,o.h*(1-(o.ragged||0)*((o.seed+i*2)%3)));
      if(flip)c.transform(-1,0,0,1,2*x+w,0);
    }
  }

  /* 네모난 면: 밑에 옅은 번짐을 고르게 깔고(판정 면 전체가 보인다) 그 위를 평붓으로 여러 번 내리긋는다.
     reveal 0~1 = 획이 그어진 만큼. 1 보다 작으면 갈라진 붓 끝이 앞머리에 온다(예고 시계). from<0 이면 반대쪽에서 긋는다. */
  function area(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>1&&h>1)||!ready())return;
    var tone=opt(o,'tone','ink'),vertical=opt(o,'along',h>=w?'y':'x')==='y',short=vertical?w:h,long=vertical?h:w;
    var a=c.globalAlpha*opt(o,'alpha',1),base=opt(o,'base',.42),reveal=opt(o,'reveal',1),seed=opt(o,'seed',0)|0,back=opt(o,'from',1)<0;
    c.save();c.beginPath();c.rect(x0-.5,y0-.5,w+1,h+1);c.clip();
    if(base>0){c.globalAlpha=a*base;c.fillStyle=pattern(c,tone,'wash')||TONES[tone];
      var soft=Math.min(opt(o,'soft',0),h*.5),k; // 시작하는 윗변을 안개처럼 연다(곧게 잘린 안개는 상자로 보인다)
      for(k=0;k<soft;k+=4){c.globalAlpha=a*base*Math.pow((k+2)/(soft+2),1.4);c.fillRect(x0,y0+k,w,Math.min(4,soft-k));}
      c.globalAlpha=a*base;c.fillRect(x0,y0+soft,w,h-soft);}
    if(reveal>0){
      var n=Math.max(1,Math.round(short/opt(o,'brush',56))),L=reveal<1?long*reveal+4:long*1.1+10;
      c.globalAlpha=a;
      if(vertical)c.transform(1,0,0,back?-1:1,x0,back?y1:y0);else c.transform(0,1,back?-1:1,0,back?x1:x0,y0);
      combs(c,tone,short,n,{seed:seed,y:-5,h:L});
    }
    c.restore();
  }
  /* 마르는 먹(1-1 12차 심사 두 분야: 공격이 걷히는 줄무늬가 바코드로 읽혔다): 먹 면이 얼룩으로 갈라지며 마르고, 얼룩 가장자리에 안료가 고인다.
     way 0 = 고인 웅덩이 · 1 = 갈라진 먹판 · 2 = 흘러내린 물 자국. e 0~1 = 마른 정도. x 가 짧은 쪽, y 가 긴 쪽인 자리에 T×L 만큼 칠한다. 걷히는 쪽(y=0)부터 먼저 물러난다. 걸음마다의 얼룩은 처음 쓸 때 한 번만 굽는다 */
  /* 결의 높낮이는 256칸으로 한 번 셈하고, 얼룩은 그 사이를 부드럽게 이어 512칸으로 오린다(1-2 19차 심사 VFX: 걷히는 자리에 네모난 알갱이가 보였다). 걸음마다의 얼룩은 쓸 때 하나씩 굽는다 */
  var PARCH=512,GRAIN=256,PARCH_STEPS=8,parched={},dryInk='30,27,33';
  function parch(way,warmUp){
    var S=parched[way],k;if(!S)S=parched[way]=grainOf(way);if(S.ink!==dryInk){S.ink=dryInk;S.steps.length=0;} // 걷히는 먹에도 그 부의 깊은 색이 남는다(잿빛 막으로 읽히지 않게)
    if(warmUp)for(k=0;k<PARCH_STEPS;k++)if(!S.steps[k]){bakeParch(S,k);return false;}
    return S;
  }
  function grainOf(way){
    var N=GRAIN,h=new Float32Array(N*N),f=new Float32Array(N*N),rank,x,y,p,q;
    function field(cx,cy,q){var G=new Float32Array(cx*cy),n,i;for(i=0;i<cx*cy;i++){n=Math.sin((i%cx)*127.1+Math.floor(i/cx)*311.7+q*74.7+way*19.3)*43758.5453;G[i]=n-Math.floor(n);} // 격자 값을 먼저 뽑아 둔다: 점마다 sin 을 부르면 굽는 데 열 배가 든다
      return function(u,v){u*=cx;v*=cy;var a=Math.floor(u),b=Math.floor(v),fx=u-a,fy=v-b;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);a%=cx;b=b%cy*cx;var a1=(a+1)%cx,b1=(b+cx)%(cx*cy);
        return (G[a+b]*(1-fx)+G[a1+b]*fx)*(1-fy)+(G[a+b1]*(1-fx)+G[a1+b1]*fx)*fy;};}
    // 마른 붓결(1-2 13차 심사 미술·VFX·UX: 웅덩이와 갈라진 칸은 지도나 기린 무늬로 읽혔다. 구멍 둘레에 고인 먹은 찢긴 회색 판으로 읽혔다): 가는 붓털이 획 방향으로 길게 달리고, 털마다 농담이 다르고, 끊기는 자리는 한지 결에 걸려 부서진다. 테두리는 없다
    var wide=[9,12,7][way],hair=[47,37,61][way],bend=[.03,.06,.02][way];
    var sway=field(2,3,5),big=field(wide,2,1),thick=field(hair,4,2),thin=field(hair*2+1,7,3),soft=field(5,7,4),grit=field(83,31,7);
    for(y=0;y<N;y++)for(x=0;x<N;x++){var u=x/N,v=y/N,w=u+bend*(sway(u,v)-.5)+1;p=thick(w,v);q=thin(w,v);
      f[y*N+x]=.5*p+.5*q;h[y*N+x]=1.05*big(w,v)+.62*p+.36*q+.72*soft(u,v)+.14*grit(u,v);} // 굵기가 제각각인 덩이로 갈라진다: 같은 굵기의 줄이 끝까지 달리면 줄무늬 필터로 보였다(1-2 18차 심사 VFX)
    rank=Float32Array.from(h).sort();return {h:h,f:f,rank:rank,steps:[],ink:dryInk};
  }
  /* 한지의 이(1-2 21차 심사 VFX·조명 "걷히는 먹이 흐림 필터로 보인다"): 마르는 먹의 가장자리는 번지지 않고 종이 결에 걸려 깔깔하게 부서진다. 한 번만 뽑아 모든 걸음이 함께 쓴다 */
  var toothy=null;
  function toothOf(N){
    if(toothy)return toothy;var w=new Float32Array(N*N),x,y,n,s=7;toothy=new Float32Array(N*N);
    for(n=0;n<N*N;n++){s=(s*1103515245+12345)&0x7fffffff;w[n]=(s>>8&1023)/1023;}
    for(y=0;y<N;y++)for(x=0;x<N;x++){var a=(x+1)%N,b=(y+1)%N,c=(y+2)%N;toothy[y*N+x]=.3*w[y*N+x]+.2*w[y*N+a]+.2*w[b*N+x]+.14*w[b*N+a]+.16*w[c*N+x]-.5;} // 세로로 조금 긴 알갱이: 붓이 지나간 쪽으로 눕는다
    return toothy;
  }
  function bakeParch(S,k){
    var N=PARCH,G=GRAIN,z=G/N,h=S.h,f=S.f,all=S.rank[G*G-1]-S.rank[0],at=S.rank[Math.floor(G*G*(.1+.84*k/PARCH_STEPS))],span=all*.045,bite=all*(.13+.015*k),T=toothOf(N),c=canvas(N,N),g=c.getContext('2d'),m,t,x,y,i=3,u,v,a,b,a1,b1,p,q,w,rgb=dryInk.split(',');
    raw(1);try{m=g.createImageData(N,N);
      for(y=0;y<N;y++){v=y*z;b=Math.floor(v);q=v-b;b1=(b+1)%G*G;b*=G;
        for(x=0;x<N;x++,i+=4){u=x*z;a=Math.floor(u);p=u-a;a1=(a+1)%G;w=T[y*N+x];t=((h[a+b]*(1-p)+h[a1+b]*p)*(1-q)+(h[a+b1]*(1-p)+h[a1+b1]*p)*q-at+bite*w)/span;if(t<=0)continue;t=t<1?t:1;
          v=((f[a+b]*(1-p)+f[a1+b]*p-.5)*3.4+.55+w*.9);v=v<0?0:v>1?1:v; // 털마다 먹을 머금은 정도: 짙은 털과 물 탄 털이 또렷이 갈린다
          m.data[i-3]=+rgb[0];m.data[i-2]=+rgb[1];m.data[i-1]=+rgb[2];m.data[i]=255*t*(.44+.52*v);}}
      g.putImageData(m,0,0);}finally{raw(-1);}
    S.steps[k]={cv:c,fill:null};
  }
  /* 획이 걷힌다: 먼저 칠한 쪽부터 갈필로 갈라지며 마르고, 붓이 머문 끝이 마지막까지 남는다. 토막마다 마른 정도를 달리 깔아 앞뒤가 이어진다 */
  function dry(c,T,L,e,o){
    var set=parch(opt(o,'way',0)%3),seed=opt(o,'seed',0),z=.575,i,n,p,q,j,k,bands=Math.max(3,Math.min(8,Math.round(L/64))),amp=Math.min(9,T*.1)*(.3+e);
    function wob(a,b){return Math.sin(a*.061+b+seed)*.6+Math.sin(a*.143+b*2.3+seed*1.7)*.4;}
    c.save();c.globalAlpha*=opt(o,'alpha',1);
    function fringe(y,n,dir){for(var q=0;q<=n;q++){var u=dir>0?q/n:1-q/n,a=Math.sin((u*n+y)*12.9898+seed)*43758.5453;a-=Math.floor(a);c.lineTo(T*u,y+(q%2?-1:1)*(4+13*a));}} // 토막이 만나는 자리는 붓털처럼 서로 파고든다: 곧게 이으면 가로줄이 선다
    function stepAt(j){var v=Math.floor((e*2.1-1.05*j/(bands-1)+.06)*PARCH_STEPS);return v>=PARCH_STEPS?-1:Math.max(0,v);}
    for(j=0;j<bands;j=p+1){
      k=stepAt(j);p=j;while(p<bands-1&&stepAt(p+1)===k)p++;if(k<0)continue; // 마른 정도가 같은 토막은 한 번에 칠한다: 나눠 칠한 자리마다 흰 톱니 금이 비쳤다(1-2)
      var end=p,y0=L*j/bands,y1=L*(p+1)/bands,cuts=4*(p-j+1),step=(y1-y0)/cuts,hairs=Math.max(4,Math.round(T/6))&~1;
      if(!set.steps[k])bakeParch(set,k);var leaf=set.steps[k];if(!leaf.fill)leaf.fill=c.createPattern(leaf.cv,'repeat');
      c.save();c.beginPath();
      if(j){c.moveTo(0,y0);fringe(y0,hairs,1);for(i=1;i<cuts;i++){q=y0+step*i;c.lineTo(T-amp*(.5+.5*wob(q,2)),q);}if(end<bands-1)fringe(y1,hairs,-1);else for(n=6;n>=0;n--)c.lineTo(T*n/6,L-3-5*wob(T*n/6,1));for(i=cuts-1;i>0;i--){q=y0+step*i;c.lineTo(amp*(.5+.5*wob(q,4)),q);}}
      else{for(n=12;n>=0;n--)c[n<12?'lineTo':'moveTo'](T*n/12,8+Math.min(26,L*.12)*(.5+.5*wob(T*n/12*2.3,7))*(.4+e)); // 먼저 댄 쪽의 끝은 붓털마다 다르게 걷힌다
        for(i=1;i<cuts;i++){q=y0+step*i;c.lineTo(amp*(.5+.5*wob(q,4)),q);}if(end<bands-1)fringe(y1,hairs,1);else for(n=0;n<7;n++)c.lineTo(T*n/6,L-3-5*wob(T*n/6,1));for(i=cuts-1;i>0;i--){q=y0+step*i;c.lineTo(T-amp*(.5+.5*wob(q,2)),q);}}
      c.closePath();c.translate((seed*37)%GRAIN,(seed*53)%GRAIN);c.scale(z,z);c.fillStyle=leaf.fill;c.fill();c.restore();p=end;}
    // 붓이 지나간 차례대로 걷히고, 막 마른 자리에는 방울이 몇 점 남는다
    var front=L*Math.max(0,Math.min(1.1,e*2-.35)),d;c.fillStyle='rgb('+dryInk+')';
    for(j=0;j<14&&e<.92;j++){p=Math.sin(j*78.233+seed)*43758.5453;p-=Math.floor(p);q=Math.sin(j*37.719+seed*3)*24634.6345;q-=Math.floor(q);d=front-(8+70*q);if(d<4||d>L-4)continue;k=(1.1+4.6*Math.pow(1-p,3))*(1-q*.5);c.beginPath();c.ellipse(T*(.06+.88*p),d,k,k*(1.1+1.5*q),0,0,Math.PI*2);c.fill();}
    c.restore();
  }
  /* 원이 걷힌다: 한 방울 떨어진 먹처럼 가운데부터 말라, 둘레에 마른 붓털 자국만 토막토막 남았다가 스러진다. 매끈하게 옅어지면 갈색 공이나 도넛으로 보였고, 붓결을 둥글게 오리면 얼룩말 무늬나 돌멩이로 보였다(1-2) */
  var ROUND=192,rounds=[],roundInk='';
  /* 붓을 눌러 돌린 원이 마르는 모습(1-2 18차 심사 VFX "납작한 갈색 동그라미"): 처음부터 농담이 얼룩진 먹이고, 가운데부터 붓이 돈 방향으로 갈라져 걷히며 둘레에 마른 털 자국과 방울만 남는다 */
  function bakeRound(k){
    var N=ROUND,d=canvas(N,N),g=d.getContext('2d'),u=k/(PARCH_STEPS-1),f=N*BLOT,M=N/2,x,y,i=0,a,r,v,e,t,m,G=[],n;
    for(n=0;n<4096;n++){v=Math.sin(n*127.1+31.7)*43758.5453;G.push(v-Math.floor(v));}
    function noise(X,Y,w,q){var b=Math.floor(X),c=Math.floor(Y),p=X-b,z=Y-c;p=p*p*(3-2*p);z=z*z*(3-2*z);function at(i,j){i=w?((i%w)+w)%w:i;return G[(i*57+j*131+q*977)&4095];}return (at(b,c)*(1-p)+at(b+1,c)*p)*(1-z)+(at(b,c+1)*(1-p)+at(b+1,c+1)*p)*z;}
    raw(1);try{m=g.createImageData(N,N);t=dryInk.split(',');
      for(y=0;y<N;y++)for(x=0;x<N;x++,i+=4){var X=x-M,Y=y-M;r=Math.sqrt(X*X+Y*Y)/f;if(r>1.06)continue;a=Math.atan2(Y,X)/(Math.PI*2)+.5;
        e=1+.03*Math.sin(a*19+.4)+.02*Math.sin(a*44+1.3)+.05*(noise(a*26,1,26,3)-.5);if(r>=e)continue;
        var hair=noise(a*9+r*1.2,r*21,0,1),blot=noise(X/17+40,Y/17+40,0,2),fine=noise(a*23,r*46,0,4);
        v=.42*hair+.34*blot+.24*fine+.42*(r-.55);n=(v-(-.06+.86*u))/.16;n=n<=0?0:n<1?n*n*(3-2*n):1;
        m.data[i]=+t[0];m.data[i+1]=+t[1];m.data[i+2]=+t[2];m.data[i+3]=255*n*Math.min(1,(e-r)*22)*(.42+.58*(.5*blot+.5*hair+.25*r));}
      g.putImageData(m,0,0);}finally{raw(-1);}
    return d;
  }
  function dryRound(c,x,y,R,e,o){
    if(!ready())return false;var k=Math.floor((e*1.1+.02)*PARCH_STEPS),z=R/BLOT;if(k>=PARCH_STEPS)return true;k=Math.max(0,k);
    if(roundInk!==dryInk){rounds.forEach(function(r){if(r)r.width=r.height=0;});rounds=[];roundInk=dryInk;}
    if(!rounds[k])rounds[k]=bakeRound(k);
    c.save();c.globalAlpha*=opt(o,'alpha',1);c.translate(x,y);c.rotate(opt(o,'seed',0)*1.7);c.drawImage(rounds[k],-z/2,-z/2,z,z);c.restore();return true;
  }
  /* 젖은 먹 한 면(1-1): 넓은 판정 면을 평붓 줄무늬로 메우면 바코드처럼 보였다. 농담이 번진 먹 결(tools/build-ink-slab-v43.py)을 깔고, 물결치는 가장자리에 먹이 고인다.
     결은 면과 함께 움직인다. 화면 끝에 닿은 변은 곧게 둔다. 결 그림이 아직이면 false → 부르는 쪽이 평붓으로 칠한다. */
  function soaked(){
    if(slabCut)return true;if(!slabImg||!slabImg.complete||slabImg.naturalWidth<SLAB_SIZE)return false;
    slabCut=canvas(SLAB_SIZE,SLAB_SIZE);raw(1);try{slabCut.getContext('2d').drawImage(slabImg,0,0,SLAB_SIZE,SLAB_SIZE);}finally{raw(-1);}return true;
  }
  /* 면 속의 탁본(1-1 7차 심사: 넓은 공격이 보스마다 똑같은 회색 판이었다): 먹 면 안에 그 스테이지의 풍경과 물건이 탁본처럼 희게 비친다. rub 은 검은 바탕에 밝은 그림(rubbing 이 만든다).
     스테이지가 바뀔 때 한 번만 굽는다. 그림이 없으면(null) 민무늬 먹으로 돌아간다 */
  var DRESS=.4,dressed=null,dressCut=null,warmed=0;
  function dress(key,rub,dye,way){way=way||0; // dye: 그 부의 깊은 색 'r,g,b'. 넓은 먹일수록 스테이지의 색을 지워 잿빛 판이 되었다(1-2 13차 심사 조명)
    if(!rub)key=null;if(dressed===key){if(warmed<1){if(parch(way%3,true))warmed=1;}return true;} // 마르는 결은 무대가 열릴 때 한 프레임에 한 걸음씩 미리 굽는다: 첫 공격이 걷히는 순간에 멈칫하지 않게
    if(!soaked())return false;
    var g;if(!dressCut)dressCut=canvas(SLAB_SIZE,SLAB_SIZE);raw(1);
    try{g=dressCut.getContext('2d');g.globalCompositeOperation='copy';g.globalAlpha=1;g.drawImage(slabCut,0,0);
      if(rub){g.globalCompositeOperation='source-over';g.globalAlpha=.5;g.fillStyle='#0d0b10';g.fillRect(0,0,SLAB_SIZE,SLAB_SIZE);if(dye){g.globalAlpha=.26;g.fillStyle='rgb('+dye+')';g.fillRect(0,0,SLAB_SIZE,SLAB_SIZE);}g.globalCompositeOperation='screen';g.globalAlpha=DRESS;g.drawImage(rub,0,0,SLAB_SIZE,SLAB_SIZE);}
      g.globalAlpha=1;g.globalCompositeOperation='source-over';}finally{raw(-1);}
    slabFill=g.createPattern(dressCut,'repeat');dressed=key;warmed=0;for(var old in parched)if(+old!==way%3)delete parched[old];dryInk=rub&&dye?dye.split(',').map(function(v){return Math.round(v*.27+19);}).join():'30,27,33';return true;
  }
  function rubbing(im,tone){ // 풍경 한 장(위 480×400, 아래 160×200 세 칸) → 이어 붙는 탁본 한 칸
    var N=SLAB_SIZE,c=canvas(N,N),g=c.getContext('2d'),i,q,big=Math.max(1,(im.width||480)/480);raw(1);
    try{g.fillStyle='#fff';g.fillRect(0,0,N,N);g.drawImage(im,0,0,480*big,400*big,20,-20,600,500);
      for(i=0;i<3;i++)g.drawImage(im,i*160*big,400*big,160*big,200*big,26+i*206,430,168,210);
      g.globalCompositeOperation='difference';g.fillStyle='#fff';g.fillRect(0,0,N,N);g.globalCompositeOperation='source-over'; // 먹으로 그린 자리가 희게 뜬다
      q=g.createLinearGradient(0,0,N,0);[[0,1],[.11,0],[.89,0],[1,1]].forEach(function(o){q.addColorStop(o[0],'rgba(0,0,0,'+o[1]+')');});g.fillStyle=q;g.fillRect(0,0,N,N); // 옆으로 이어 붙는 자리는 어둠에 묻힌다
      if(tone){g.globalCompositeOperation='multiply';g.fillStyle=tone;g.fillRect(0,0,N,N);}
    }finally{raw(-1);}
    return c;
  }
  /* 넓은 먹 면에 붓이 지나간 결(1-1 6차 심사 세 분야: 고른 검은 판을 오려 붙인 것 같았다): 긴 쪽으로 평붓 몇 획의 갈필이 비치고, 획이 끝나는 쪽은 물이 많아 옅다. 판정 면은 그대로 다 덮인다 */
  function bristle(c,x0,y0,x1,y1,w,h,a,seed,wet){ // wet: 먹이 짙은 끝(-1 위·1 아래). 붓을 댄 쪽이 짙고 갈수록 마른다
    var wide=w>h,L=wide?w:h,T=wide?h:w,n=Math.max(1,Math.round(T/46)),i,t,g,back=wet?wet<0?0:1:(seed>>1)&1;c.save();c.clip();
    if(wide)c.transform(0,1,1,0,x0,y0);else c.translate(x0,y0); // 이제 x = 짧은 쪽, y = 긴 쪽
    g=c.createLinearGradient(0,back?L:0,0,back?0:L);g.addColorStop(0,'rgba(232,222,204,0)');g.addColorStop(.5,'rgba(232,222,204,.02)');g.addColorStop(1,'rgba(232,222,204,.17)');c.globalAlpha=a;c.fillStyle=g;c.fillRect(-4,-4,T+8,L+8);
    for(i=0;i<n;i++){t=T/n;c.globalAlpha=a*(.1+.09*((seed+i*3)%3)/2);put(c,'paper','flat',seed+i,i*t-t*.16,-L*(.04+.1*((seed*3+i*7)%5)/5),t*1.3,L*(1.02+.16*((seed+i*5)%4)/4));}
    c.restore();
  }
  var TUFT_LOW=340; // 이보다 아래의 윗변은 영웅이 딛고 비켜서는 경계다: 또렷한 선을 그대로 둔다
  var TUFT=64,TUFT_W=1440,tuftArt=null;
  /* 평붓을 댄 자리의 번짐 한 줄(두 배 크기, 좌우로 이어진다). 곧은 올은 바코드로(1-1 11차 심사), 기운 올은 풀밭으로 읽혔다 → 물 먹은 먹이 높낮이를 달리하며 번지고,
     맨 윗겹만 한지의 까슬한 결에 걸려 부서진다. 올은 없다. 한 번만 굽는다 */
  function tuftSheet(){
    if(tuftArt)return tuftArt;var N=TUFT_W,HH=TUFT*2,c=canvas(N,HH+12),g=c.getContext('2d'),i,x,y,z,len,l,pass;function r(n){n=Math.sin(n*12.9898+4.1)*43758.5453;return n-Math.floor(n);}
    function rise(x,q){var t=x/N*Math.PI*2;return .5+.2*Math.sin(t*3+q)+.15*Math.sin(t*8+1.7+q*2)+.1*Math.sin(t*17+.6)+.06*Math.sin(t*41+q*3)+.035*Math.sin(t*97+q)+.025*Math.sin(t*211);}
    raw(1);try{
      for(pass=0;pass<5;pass++){ // 번진 먹 다섯 겹: 바깥 겹일수록 높고 옅고, 겹마다 끝에 먹이 고인다
        len=[.92,.74,.58,.42,.26][pass];g.beginPath();for(x=0;x<=N;x+=4)g[x?'lineTo':'moveTo'](x,HH-HH*len*rise(x,pass*.5));g.strokeStyle='rgba(33,30,36,'+[.06,.09,.1,.12,.1][pass]+')';g.lineWidth=2.4;g.stroke();g.lineTo(N,HH+12);g.lineTo(0,HH+12);g.closePath();
        l=g.createLinearGradient(0,HH-HH*len,0,HH+12);l.addColorStop(0,'rgba(38,35,41,'+[.12,.18,.26,.34,.5][pass]+')');l.addColorStop(1,'rgba(33,30,36,'+[.2,.34,.5,.66,.9][pass]+')');g.fillStyle=l;g.fill();}
      g.globalCompositeOperation='destination-out';g.fillStyle='#000'; // 한지 결에 걸려 빠진 자리: 위로 갈수록 많다
      for(i=0;i<1500;i++){x=r(i*3.7)*N;z=Math.pow(r(i*5.3),.45);y=HH*(1-z*.9);l=.6+1.7*r(i*7.1);g.globalAlpha=.1+.5*z*z*r(i*11.9);g.beginPath();g.ellipse(x,y,l*1.5,l*.8,(r(i*2.9)-.5)*1.2,0,Math.PI*2);g.fill();}
      g.globalCompositeOperation='source-over';g.fillStyle='rgba(30,27,33,1)';
      for(i=0;i<70;i++){x=r(i*9.1)*N;y=HH*(1-.92*rise(x,0))-3-16*r(i*13.3);l=.7+2.2*Math.pow(r(i*17.7),3);if(y<l)continue;g.globalAlpha=.55;g.beginPath();g.ellipse(x,y,l,l*(1+.5*r(i)),0,0,Math.PI*2);g.fill();}
      g.globalAlpha=1;
    }finally{raw(-1);}
    return tuftArt=c;
  }
  var tuftTint={};
  function tuftOf(tone){ // 붉은 예고와 환한 길의 윗머리에도 같은 번짐을 쓴다. 빛깔마다 한 번만 물들인다
    if(!tone||tone==='ink')return tuftSheet();if(tuftTint[tone])return tuftTint[tone];
    var S=tuftSheet(),c=canvas(S.width,S.height),g=c.getContext('2d');raw(1);try{g.drawImage(S,0,0);g.globalCompositeOperation='source-in';g.fillStyle=TONES[tone]||tone;g.fillRect(0,0,S.width,S.height);}finally{raw(-1);}return tuftTint[tone]=c;
  }
  /* 붓을 댄 머리(1-2 13차 심사 미술·구도: 기둥 꼭대기가 계단이나 수직 칼금으로 잘렸다): 면의 끝줄 밖으로 번진 먹이 양 어깨에서 둥글게 오므라든다.
     화면 옆 끝에 닿은 쪽은 오므리지 않는다. over 면 면 위에 얹어 테두리 선의 끝까지 덮는다 */
  function crown(c,x0,x1,y,dir,a,seed,tone,tall){
    var S=tuftOf(tone),w=x1-x0,k=(tall||TUFT)/TUFT,h=TUFT*k,l=x0>1,e=x1<W-1,r=!tone||tone==='ink'?Math.min(34,w*.34):Math.min(13,w*.2),lx=x0-(l?2.8:0),rx=x1+(e?2.8:0),at=(seed*157)%TUFT_W,x=lx,n,ink=!tone||tone==='ink',low=ink?6:0,q=h*(.72+.2*Math.sin(seed*1.9)),z=h*(.72+.2*Math.sin(seed*2.7+1));
    c.save();if(dir>0){c.translate(0,y*2);c.scale(1,-1);}
    c.beginPath();c.moveTo(lx,y+low);if(l)c.bezierCurveTo(lx-1,y-h*.16,x0+r*.22,y-q*.5,x0+r,y-h-1);else c.lineTo(lx,y-h-1);
    c.lineTo(e?x1-r:rx,y-h-1);if(e)c.bezierCurveTo(x1-r*.22,y-z*.5,rx+1,y-h*.16,rx,y+low);else c.lineTo(rx,y+low);
    if(ink){if(e)c.lineTo(x1-1,y+22);c.lineTo(e?x1-3:rx,y+low);c.lineTo(l?x0+3:lx,y+low);if(l)c.lineTo(x0+1,y+22);}
    c.closePath();c.clip();c.globalAlpha=a;
    if(ink){c.fillStyle=TONES.ink;if(l)c.fillRect(x0-4,y+low-.5,7,18);if(e)c.fillRect(x1-3,y+low-.5,7,18);}
    while(x<rx-.5){n=Math.min(rx-x,(TUFT_W-at)/2);if(!(n>0)){at=0;continue;}c.drawImage(S,at,0,n*2,TUFT*2+low*2,x,y-h,n,h+low);x+=n;at=(at+n*2)%TUFT_W;}
    c.restore();
  }
  function slab(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>4&&h>4)||!ready())return false;
    if(!slabFill&&!(soaked()&&(slabFill=c.createPattern(slabCut,'repeat'))))return false;
    var seed=opt(o,'seed',0)|0,a=c.globalAlpha*opt(o,'alpha',1),free=opt(o,'free',false),amp=opt(o,'wave',Math.min(3.2,Math.min(w,h)*.05)),n=0,i,j,m,e,t,swell=0;
    // 네 변: 시작점, 가는 쪽, 바깥쪽
    var side=[[x0,y0,1,0,w,0,-1,!free&&y0<=1],[x1,y0,0,1,h,1,0,!free&&x1>=W-1],[x1,y1,-1,0,w,0,1,!free&&y1>=H-1],[x0,y1,0,-1,h,-1,0,!free&&x0<=1]];
    /* 기필과 수필(1-1 9차 심사 두 분야: 넓은 먹 면이 네모난 검은 판으로 보였다): 길과 나란한 두 변은 맞는 자리의 경계라 또렷하게 두고, 붓을 대고 뗀 쪽(위와 아래 끝)은 선을 두르지 않는다.
       가닥마다 다른 높이에서 시작한 평붓 자국이 끝 밖으로 삐져나와 마른다. 판정 면은 다 덮인 채 그대로다 */
    var loose=!free&&opt(o,'tuft',true)&&w>=40&&h>=40,up=loose&&y0>1&&y0<TUFT_LOW,down=loose&&y1<H-1&&h>w*1.2;
    function walk(skip){ // skip: 붓 자국이 대신하는 변은 건너뛴다
      c.beginPath();n=0;
      for(i=0;i<4;i++){var q=side[i];if(skip&&(i===0&&up||i===2&&down)){n=0;continue;}m=q[7]?1:Math.max(2,Math.min(60,Math.round(q[4]/11)));
        for(j=0;j<(skip?m+1:m);j++,n++){t=j/m*q[4];e=q[7]?1:i===0&&up||i===2&&down?0:amp*(Math.sin(t*.043+seed+i*2.1)*.55+Math.sin(t*.117+seed*1.7+i)*.3+Math.sin(t*.41+seed*.3+i*5)*.25)*(j?1:.3);if(swell&&!q[7])e+=Math.max(0,1.5+2.1*Math.sin(t*.071+seed*2.3+i*1.9)+1.5*Math.sin(t*.19+seed+i)+.8*Math.sin(t*.53+i*3));c[n?'lineTo':'moveTo'](q[0]+q[2]*t+q[5]*e,q[1]+q[3]*t+q[6]*e);}}
      if(!skip)c.closePath();
    }
    c.save();c.lineJoin='round';
    // 먹 둘레에 비친 한지: 굵기가 한결같은 크림색 줄은 벡터 도형의 테두리로 보였다 → 변을 따라 두꺼워졌다 사라졌다 한다(1-2 22차 심사 미술)
    swell=1;if(up||down)walk(true);else walk();swell=0;c.globalAlpha=a*opt(o,'halo',.85);c.strokeStyle=c.fillStyle=TONES.paper;if(!(up||down))c.fill();c.lineWidth=up||down?3.4:1.6;c.stroke();
    walk();
    c.save();c.clip();c.globalAlpha=a;c.translate(x0-(seed*97%320),y0-(seed*61%320));c.scale(.5,.5);c.fillStyle=slabFill;c.fillRect((x0-1-(x0-(seed*97%320)))*2-12,(seed*61%320)*2-12,w*2+24,h*2+24);c.restore();
    if(opt(o,'grain',true)&&Math.min(w,h)>=40)bristle(c,x0,y0,x1,y1,w,h,a,seed,h>w?up?-1:down?1:0:0);
    if(up||down){c.save();c.clip();c.globalAlpha=a;for(i=0;i<2;i++)if(i?down:up){e=Math.min(150,h*.5);t=c.createLinearGradient(0,i?y1:y0,0,i?y1-e:y0+e);t.addColorStop(0,'rgba(33,30,36,.9)');t.addColorStop(.35,'rgba(33,30,36,.5)');t.addColorStop(1,'rgba(33,30,36,0)');c.fillStyle=t;c.fillRect(x0-5,i?y1-e:y0-5,w+10,e+5);}c.restore();} // 붓을 댄 자리에는 먹이 가장 많다: 가닥과 면이 한 획으로 이어진다
    // 가장자리에 고인 먹: 안쪽으로 옅게 풀린다
    c.strokeStyle='#120f14';c.save();c.clip();if(up||down)walk(true);c.globalAlpha=a*.26;c.lineWidth=24;c.stroke();c.globalAlpha=a*.42;c.lineWidth=9;c.stroke();c.restore();
    if(up||down)walk(true);c.strokeStyle='#120f14';c.globalAlpha=a*.95;c.lineWidth=2.2;c.stroke();
    if(up)crown(c,x0,x1,y0,-1,a,seed);if(down)crown(c,x0,x1,y1,1,a,seed+5);
    c.restore();return true;
  }
  // 아무 모양이나 채울 때 쓰는 같은 먹 결(fillStyle). 아직이면 단색 먹.
  var wetFill=null;
  function wet(c){
    if(wetFill)return wetFill;if(!soaked())return TONES.ink;
    wetFill=c.createPattern(slabCut,'repeat');if(wetFill&&wetFill.setTransform&&typeof root.DOMMatrix==='function')try{wetFill.setTransform(new root.DOMMatrix([.5,0,0,.5,0,0]));}catch(e){}
    return wetFill||TONES.ink;
  }
  // 두 점 사이를 같은 먹 면으로(너비 w). 끝은 w/2 만큼 더 나간다.
  function slabBar(c,x0,y0,x1,y1,w,o){
    var dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy),q={free:true},k,ok;if(!(L>0))return false;for(k in o||NONE)q[k]=o[k];
    dx/=L;dy/=L;c.save();c.transform(-dy,dx,dx,dy,x0,y0);ok=slab(c,-w/2,-w/2,w/2,L+w/2,q);c.restore();return ok;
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
    var snap=pixelRow(c,x0);
    c.save();c.globalAlpha*=opt(o,'alpha',1);
    for(;at<L;at+=pl){
      var a=Math.max(0,at),b=Math.min(L,at+pl);if(b-a<.5)continue;
      var a1=at>0?snap(a):a,b1=at+pl<L?snap(b):b;if(b1<=a1)continue;
      c.drawImage(S,q[0]+(a-at)*k,q[1],(b-a)*k,q[3],x0+a1,-h/2,b1-a1+snap.lap,h);
    }
    c.restore();
  }
  /* 가로나 세로로 곧은 띠는 이어 붙이는 자리를 화면 픽셀에 맞춰 맞댄다: 반 픽셀씩 겹치면 이음매마다 짙은 실금이 섰다(1-1 7차 심사). 비스듬한 띠는 전처럼 조금 겹친다 */
  function pixelRow(c,x0){
    var t=c.getTransform?c.getTransform():null,s,o,same=function(x){return x;};same.lap=.4;
    if(!t||!(Math.abs(t.a)<1e-3||Math.abs(t.b)<1e-3))return same;
    if(Math.abs(t.b)<1e-3){s=t.a;o=t.e;}else{s=t.b;o=t.f;}if(!(Math.abs(s)>1e-3))return same;
    var go=function(x){return (Math.round((x0+x)*s+o)-o)/s-x0;};go.lap=0;return go;
  }
  /* 번진 띠: 물을 많이 머금은 붓이 폭 w 로 지나간 자리(+y 쪽으로 L 만큼). 몸은 얼룩지고 양 가장자리에 색이 고인다. 폭이 다른 네 벌 가운데 가장 가까운 것을 골라
     옆으로만 조금 맞추고, 길이는 늘이지 않고 이어 붙인다 → 가장자리 물 자국의 굵기가 늘 비슷하다. 끝(L)은 붓을 뗀 자리로 맺힌다. head 면 시작 자리도 맺힌다.
     rim 이면 양 가장자리 물 자국만 찍는다. */
  function stain(c,tone,w,L,seed,head){
    if(!sheet(tone)||!(w>2&&L>2))return;
    var i=0,q,k,n;while(i<CELLS.wet.length-1&&w*FINE>(CELLS.wet[i][2]-2*RIM)*1.45)i++;q=CELLS.wet[i];k=w/(q[2]-2*RIM);n=Math.min(ROLL,L*FINE);
    if(seed&1)c.transform(-1,0,0,1,w,0);
    if(head){n=Math.max(16,Math.round(n/4)*4);c.drawImage(bolt(tone,i,n),0,0,q[2],n,-RIM*k,0,q[2]*k,L);}
    else c.drawImage(roll(tone,i),0,ROLL-n,q[2],n,-RIM*k,0,q[2]*k,L);
    if(seed&1)c.transform(-1,0,0,1,w,0);
  }
  /* 번진 띠의 두루마리: 맨 아래가 붓을 뗀 끝이고 위로 몸이 이어진다. 화면에 토막토막 얹으면 맞닿은 줄마다 가로금이 비쳤다(12-25)
     → 칸 px 그대로 한 번만 이어 두고 띠의 길이만큼 아래에서 잘라 쓴다. 길이가 줄어드는 길도 결이 제자리에 남는다. */
  var ROLL=1680,BOLTS=8,rolls={},bolts=[];
  function roll(tone,i){
    var key=tone+i,cut=rolls[key],q=CELLS.wet[i],e=CELLS.cap[i],S=sheet(tone),g,y,h;if(cut)return cut;
    cut=canvas(q[2],ROLL);g=cut.getContext('2d');raw(1);
    try{
      g.drawImage(S,e[0],e[1],e[2],e[3],0,ROLL-e[3],e[2],e[3]);
      for(y=ROLL-e[3];y>0;y-=h){h=Math.min(q[3],y);g.drawImage(S,q[0],q[1]+q[3]-h,q[2],h,0,y-h,q[2],h);}
    }finally{raw(-1);}
    return rolls[key]=cut;
  }
  // 양 끝이 다 맺히는 띠(길이 n px). 돌려 얹은 앞머리와 몸은 결이 이어지지 않는다 → 만나는 자리를 서로 풀어 더한다(맞대면 길을 가로지르는 곧은 금이 보였다). 최근 것 몇 장만 둔다.
  function bolt(tone,i,n){
    var q=CELLS.wet[i],e=CELLS.cap[i],key=tone+i+':'+n,k,hit,g,m,top;
    for(k=0;k<bolts.length;k++)if(bolts[k].key===key){hit=bolts.splice(k,1)[0];bolts.push(hit);return hit.image;}
    hit=bolts.length<BOLTS?{image:canvas(q[2],n)}:bolts.shift();hit.key=key;hit.image.width=q[2];hit.image.height=n;bolts.push(hit);
    top=Math.min(e[3],(n+SOFT)>>1);g=hit.image.getContext('2d');raw(1);
    try{
      g.globalCompositeOperation='source-over';g.drawImage(roll(tone,i),0,ROLL-n,q[2],n,0,0,q[2],n);
      g.globalCompositeOperation='destination-in';m=g.createLinearGradient(0,top-SOFT,0,top);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(1,'#000');g.fillStyle=m;g.fillRect(0,0,q[2],n);
      g.globalCompositeOperation='lighter';g.transform(-1,0,0,-1,q[2],top);g.drawImage(thaw(tone,e),0,0,e[2],e[3],0,0,e[2],top);
    }finally{raw(-1);}
    return hit.image;
  }
  function thaw(tone,q){ // 위쪽 SOFT px 를 물에 푼 조각. 처음 쓸 때 한 번만 만든다
    var key=tone+q[0]+'t',cut=melted[key],g,m;if(cut)return cut;
    cut=canvas(q[2],q[3]);g=cut.getContext('2d');raw(1);
    try{
      g.drawImage(sheet(tone),q[0],q[1],q[2],q[3],0,0,q[2],q[3]);g.globalCompositeOperation='destination-in';
      m=g.createLinearGradient(0,0,0,SOFT);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(1,'#000');g.fillStyle=m;g.fillRect(0,0,q[2],q[3]);
    }finally{raw(-1);}
    return melted[key]=cut;
  }
  /* 위험 예고 띠: 첫 순간부터 맞을 자리 전체가 옅은 인주 물로 번지고(12-24 1차 심사: 시작할 때 거의 안 보였다), 그 위를 짙게 적신 붓이 from 쪽에서 끝까지 내려긋는다. 갈라진 붓 끝이 끝에 닿는 순간이 판정이다.
     고른 색판에 반듯한 테를 두르면 화면 위에 얹은 네모 상자로 읽혔다(12-25) → 테는 물이 마르며 고인 자국이고, 앞머리는 붓털이 알린다.
     넓은 띠는 면을 풀어 탄과 영웅이 붉은 판에 묻히지 않게 한다. head 면 시작 자리도 둥글게 맺힌다.
     맞붙어 차례로 켜지는 띠들은 wash 로 물만 한 번에 깔고, 띠마다 brushOnly 와 join(왼쪽·오른쪽 이웃)으로 붓만 얹는다. */
  var warm=0,edgeInk=null;
  function setWarm(v){warm=Math.max(0,Math.min(1,+v||0));}function warmth(){return warm;} // 지금 스테이지 바탕이 얼마나 살구빛인가(0~1)
  function edgeOf(){
    if(edgeInk)return edgeInk;var c=canvas(32,8),g=c.getContext('2d'),l=g.createLinearGradient(0,0,32,0);raw(1);
    try{[[0,.95],[.18,.62],[.5,.24],[1,0]].forEach(function(q){l.addColorStop(q[0],'rgba(176,44,34,'+q[1]+')');});g.fillStyle=l;g.fillRect(0,0,32,8);}finally{raw(-1);}
    return edgeInk=c;
  }
  /* 한꺼번에 여러 예고가 떠 있을 때(1-2 20차 심사 UX: 붉은 면 셋이 겹쳐 무엇부터 피할지 몰랐다): 지난 프레임에 가장 많이 차오른 예고를 기억해, 그보다 많이 뒤진 것은 테두리만 남긴다. 앱이 프레임마다 turn 을 부른다. 부르지 않으면 늘 제 모습이다 */
  var leadWas=0,leadNow=0,turning=false;
  function turn(){turning=true;leadWas=Math.max(leadNow,leadWas-.07);leadNow=0;}
  function behind(t,o){if(!turning||omen()!=='red'||opt(o,'wash',false)||opt(o,'brushOnly',false)||opt(o,'solo',false))return 0;leadNow=Math.max(leadNow,t);return Math.max(0,Math.min(1,(leadWas-t-.16)/.16));}
  /* 마른 붓 예고(1-3, 24차 심사 미술·조명 "붉은 예고 기둥이 색지 같다"): 고른 색판과 자로 그은 두 줄 대신, 마른 붓이 양 변을 거칠게 쓸고 지나간 자국.
     가운데는 거의 비어 바닥과 탄이 그대로 보이고, 어디까지 맞는지는 변의 짙은 결이 말한다. edge = 변에서 안쪽으로(왼쪽이 바깥), core = 가운데, cap = 붓이 들리며 결이 갈라지는 끝 */
  var DRY=[64,768,72],drySet=null;
  function dryTiles(){
    if(drySet!==null)return drySet;drySet=false;
    try{
      var Wd=DRY[0],Hd=DRY[1],Cd=DRY[2],sd=20270103,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},
        ease=function(v){v=v<0?0:v>1?1:v;return v*v*(3-2*v);},grid=function(w,h){var q=[],i;for(i=0;i<w*h;i++)q.push(rn());return function(x,y){var a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b),at=function(i,j){return q[((j%h)+h)%h*w+((i%w)+w)%w];};return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v;};},
        fine=grid(53,21),wide=grid(17,15),rag=grid(3,48),lift=grid(41,3),make=function(h,fn){var c=canvas(Wd,h),g=c.getContext('2d'),im=g.createImageData(Wd,h),x,y,i,v;for(y=0;y<h;y++)for(x=0;x<Wd;x++){v=fn(x,y);i=(y*Wd+x)*4;im.data[i]=178;im.data[i+1]=40;im.data[i+2]=31;im.data[i+3]=Math.round(255*Math.max(0,Math.min(1,v)));}g.putImageData(im,0,0);return c;},
        bristle=function(x,y){return fine(x/1.7,y/Hd*21)*.62+wide(x/5.5,y/Hd*15)*.38;}, // 결: 길이 쪽으로 길게 늘어난 잡음. 세로로 이어 붙어도 이음매가 없다
        edgeAt=function(x,y){var out=rag(1.3,y/Hd*48)*5.5,u=(x-out)/(Wd-6),b=bristle(x,y),body=ease((x-out)/2.2),load=u<0?0:Math.pow(Math.max(0,1-u),2.1);return body*(load*(.5+.75*b)*ease((b-.16-.34*u)/.2)+.1*ease((b-.5)/.2));},
        coreAt=function(x,y){var b=bristle(x+31,y+90);return .36*ease((b-.5)/.22);},
        end=function(x,y){var far=lift(x/2.3,0)*.7+lift(x/9+7,1)*.3;return ease((far*Cd+10-y)/13);}; // 결마다 끊기는 자리가 다르다
      drySet={edge:make(Hd,edgeAt),core:make(Hd,coreAt),edgeCap:make(Cd,function(x,y){return edgeAt(x,y)*end(x,y);}),coreCap:make(Cd,function(x,y){return coreAt(x,y)*end(x+20,y);})};
    }catch(e){drySet=false;}
    return drySet;
  }
  /* 이어 붙는 마른 결(256×512): 비어야 할 자리가 짙다. 이미 칠한 면에서 destination-out 으로 덜어 낸다 */
  var combed=null;
  function streaks(){
    if(combed!==null)return combed;combed=false;
    try{
      var w=256,h=512,sd=20270117,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},ease=function(v){v=v<0?0:v>1?1:v;return v*v*(3-2*v);},
        grid=function(gw,gh){var q=[],i;for(i=0;i<gw*gh;i++)q.push(rn());return function(x,y){var a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b),at=function(i,j){return q[((j%gh)+gh)%gh*gw+((i%gw)+gw)%gw];};return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v;};},
        fine=grid(150,6),wide=grid(38,4),c=canvas(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),x,y,v;
      for(y=0;y<h;y++)for(x=0;x<w;x++){v=fine(x/w*150,y/h*6)*.58+wide(x/w*38,y/h*4)*.42;im.data[(y*w+x)*4+3]=Math.round(255*ease((v-.36)/.3));}
      g.putImageData(im,0,0);combed=c;
    }catch(e){combed=false;}
    return combed;
  }
  function dryBed(c,short,long,a,o){ // 앞 좌표계: x 0..short, y 0(시작)..long(닿는 끝)
    var T=dryTiles(),ew=Math.min(short*.5,54),in0=short-ew*2,cap=Math.min(DRY[2],long*.3),top=o.head?cap:-10,bot=long-cap,i,y,n,src,turn=!!(o.seed&1),shift=((top-bot)%DRY[1]+DRY[1])%DRY[1]; // 몸의 결이 끝 조각의 첫 줄로 이어지게
    function col(im,imCap,x,w,flip,alpha){
      c.globalAlpha=Math.min(1,alpha);c.save();c.translate(flip?x+w:x,0);if(flip)c.scale(-1,1);
      for(y=top;y<bot;){src=((y-top+shift)%DRY[1]+DRY[1])%DRY[1];n=Math.min(DRY[1]-src,bot-y);c.drawImage(im,0,src,DRY[0],n,0,y,w,n);y+=n;if(!(n>0))break;}
      c.drawImage(imCap,0,0,DRY[0],DRY[2],0,bot,w,cap);if(o.head){c.translate(0,cap);c.scale(1,-1);c.drawImage(imCap,0,0,DRY[0],DRY[2],0,0,w,cap);}c.restore();}
    col(T.edge,T.edgeCap,0,ew,false,a);col(T.edge,T.edgeCap,short-ew,ew,true,a*(turn?.82:1));
    if(in0>2)for(i=0,n=Math.max(1,Math.round(in0/80));i<n;i++)col(T.core,T.coreCap,ew+in0*i/n,in0/n,i%2===1,a*o.core);
  }
  function lane(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>1&&h>1)||!ready())return;
    var vertical=opt(o,'along',h>=w?'y':'x')==='y',short=vertical?w:h,long=vertical?h:w,t=Math.max(0,Math.min(1,opt(o,'t',0))),seed=opt(o,'seed',0)|0,calm=short>40?Math.max(.5,40/short):1,late=t>.8?(t-.8)/.2:0,back=opt(o,'from',1)<0,head=opt(o,'head',false),hot=omen(),hush=Math.max(opt(o,'hush',0),.86*behind(t,o));
    c.save();var full=c.globalAlpha*opt(o,'alpha',1),a=full*(1-.88*hush);
    if(head&&vertical&&!back&&short>=36&&y0>1&&y0<TUFT_LOW&&!opt(o,'brushOnly',false)){var thin=short>48?Math.max(.4,48/short):1;crown(c,x0,x1,y0+1,-1,a*.4*(thin+(1-thin)*.6),seed,'frost',34);crown(c,x0,x1,y0+1,-1,a*(.34+.2*t)*(thin+(1-thin)*.3*late),seed,hot,34);}
    if(!vertical&&h>200&&w>=36&&y0>1&&y0<TUFT_LOW&&!opt(o,'brushOnly',false)){crown(c,x0,x1,y0+1,-1,a*.3,seed,'frost',34);crown(c,x0,x1,y0+1,-1,Math.max(a*.5,full*.12),seed,hot,34);} // 옆에서 밀려드는 벽의 윗변도 붓끝으로 풀린다: 40스테이지에서 붉은 면이 보스 허리에서 일자로 끊겼다(1-3)
    if(vertical)c.transform(1,0,0,back?-1:1,x0,back?y1:y0);else c.transform(0,1,back?-1:1,0,back?x1:x0,y0);
    if(!opt(o,'brushOnly',false)){
      /* 12-31 심사("붉은 판이 화면을 덮는다, 정작 맞을 때 옅어진다"): 속은 배경이 비치게 옅은 물, 맞을 자리의 끝은 양쪽에 진한 붓 획. 다 차오를수록 획이 굵고 진해진다 */
      var broad=short>48?Math.max(.46+.2*warm,48/short):1,rimW=Math.min(3.1,1.7+short*.022)*(.85+.4*t);
      /* 아주 넓은 자리는 흰 서리 대신 옅은 먹을 먼저 깔아 바닥을 어둡게 누른다(1-2 18차 심사 구도·UX: 40스테이지 양옆의 위험한 바닥이 가운데 안전한 길과 같은 밝기였다). 위험은 어둡고 안전은 밝다 */
      if(short>110&&hot==='red'){c.globalAlpha=a*(.4+.1*t);stain(c,'ink',short,long,seed+1,head);}else{if(hot==='red'&&short>24&&warm>.2){c.globalAlpha=a*(.16+.5*(warm-.2))*(.75+.25*t);stain(c,'ink',short,long,seed+1,head);}c.globalAlpha=a*.64*(1-.6*warm)*(broad+(1-broad)*.6);stain(c,'frost',short,long,seed+1,head);} // 살구빛 바닥에서는 먼저 먹으로 한 겹 눌러 안전한 길보다 어둡게 한다(1-2 19차 심사 조명: 12스테이지의 위험한 칸과 안전한 칸이 같은 밝기였다)
      var dry=hot==='red'&&short>22&&long>50&&dryTiles();
      c.globalAlpha=Math.min(.86,a*(.4+.2*t)*(dry?.42:1)*(broad+(1-broad)*.3*late)*(1+.65*warm));stain(c,hot,short,long,seed,head);
      if(dry){dryBed(c,short,long,full*(1-.8*hush)*(.74+.26*t)*(1+.15*warm),{seed:seed,head:head,core:(.7+.3*late)*(short>80?Math.max(.5,80/short):1)});
        if(warm>.2&&short>24){c.globalAlpha=full*(.3+.4*t)*(1-.7*hush);seg(c,-.8,head?3:-6,-.8,long-3,1.5,{tone:'ink',under:0,seed:seed+8,one:long<420});seg(c,short+.8,long-3,short+.8,head?3:-6,1.5,{tone:'ink',under:0,seed:seed+9,one:long<420});} // 갈색·금빛 바닥에서는 붉은 물이 바탕에 녹아 경계가 사라진다(1-2 26차 심사 조명): 맞을 자리의 바깥에 가는 먹줄을 댄다
        if(hush>.12){c.globalAlpha=full*.62*Math.min(1,hush*1.6);seg(c,1.6,head?3:-6,1.6,long-3,1.7,{tone:hot,under:0,seed:seed+2,one:long<420});seg(c,short-1.6,long-3,short-1.6,head?3:-6,1.7,{tone:hot,under:0,seed:seed+5,one:long<420});}} // 나중 차례인 자리는 가는 테두리만
      else{
      /* 넓은 자리는 두 긴 변에서 안으로 인주가 번진다(1-1 15차 심사 조명 "예고의 세기가 들쭉날쭉하고 살구색 바탕에서 묻힌다"): 면 전체를 짙게 덮지 않고도 어디까지가 맞을 자리인지 변이 먼저 읽힌다. 바탕이 따뜻한 색이면(warm) 더 짙다 */
      if(short>44&&hot==='red'){var soft=edgeOf(),in1=Math.min(46,short*.34);c.globalAlpha=Math.min(1,a*(.34+.2*t+.2*warm));c.drawImage(soft,0,0,32,8,0,head?4:-8,in1,long-(head?6:-6));c.save();c.translate(short,0);c.scale(-1,1);c.drawImage(soft,0,0,32,8,0,head?4:-8,in1,long-(head?6:-6));c.restore();}
      c.globalAlpha=full*(.66+.3*t)*(1-.25*hush);seg(c,1.2,head?3:-6,1.2,long-3,rimW,{tone:hot,under:0,seed:seed+2,one:long<420});seg(c,short-1.2,long-3,short-1.2,head?3:-6,rimW,{tone:hot,under:0,seed:seed+5,one:long<420});
      if(short>30&&long>110){var e0=c.globalAlpha,u=function(n){n=Math.sin((seed+n)*12.9898)*43758.5453;return n-Math.floor(n);};for(var ei=0;ei<4;ei++){var far=long*(.08+.5*u(ei)),run=long*(.16+.3*u(ei+4)),ex=ei%2?short-3.4-2.6*u(ei+8):3.4+2.6*u(ei+8);c.globalAlpha=e0*(.3+.35*u(ei+12));seg(c,ex,far,ex+(u(ei+16)-.5)*4,Math.min(long-4,far+run),rimW*(.8+1.3*u(ei+20)),{tone:hot,under:0,seed:seed+ei,one:true});}c.globalAlpha=e0;} // 덧댄 붓 자국: 자로 그은 두 줄은 판정 상자로 보였다(1-2 22차 심사 미술)
      }
    }
    if(t>.02&&!opt(o,'wash',false)){
      c.globalAlpha=a*(.4+.24*t)*(calm+(1-calm)*(short>90?.16:.45)*late); // 넓은 띠는 옅게 자라다가 맞기 직전에만 한 번 짙어진다(12-31 2차 심사: 붉은 판이 화면의 넷 중 하나를 내내 덮었다)
      var n=Math.max(1,Math.round(short/opt(o,'brush',54)));combs(c,hot,short,n,{seed:seed,y:-4,h:Math.min(long,long*t+6)+4,join:opt(o,'join',null),ragged:n>1?.05:0});
    }
    c.restore();
  }
  /* 보스 고유 공격·돌진·장판의 예고(12-25 두 번째 심사: 이 자리들만 옅은 먹이라 배경에 묻혔다). lane 과 같은 말을 쓴다:
     첫 순간부터 맞을 자리 전체에 붉은 물이 들고, 같은 붉은 붓이 t 만큼 자란다. 다 자라는 순간 먹으로 바뀌며 판정이 켜진다. 흑백 화면(mono 1)에서는 먹으로 그린다. */
  function omen(){var ink=root.HapilInk;return ink&&ink.mono===1?'ink':'red';}
  // 시작 자리가 판 안에 있으면 그 끝도 물 자국으로 맺고, 판 끝에서 시작하면 밖에서 그어 들어온 획으로 둔다.
  function omenArea(c,x0,y0,x1,y1,t,o){
    var vertical=opt(o,'along',y1-y0>=x1-x0?'y':'x')==='y',back=opt(o,'from',1)<0,at=vertical?(back?y1:y0):(back?x1:x0);
    lane(c,x0,y0,x1,y1,{along:vertical?'y':'x',from:back?-1:1,t:Math.max(.06,t),seed:opt(o,'seed',0),brush:opt(o,'brush',56),alpha:opt(o,'alpha',1),wash:opt(o,'wash',false),hush:opt(o,'hush',0),head:at>3&&at<(vertical?H:W)-3});
  }
  function omenBar(c,x0,y0,x1,y1,w,t,o){
    var dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy);if(!(L>0))return;
    dx/=L;dy/=L;c.save();c.transform(-dy,dx,dx,dy,x0,y0);
    lane(c,-w/2,-w/2,w/2,L+w/2,{along:'y',from:opt(o,'from',1),t:Math.max(.06,t),seed:opt(o,'seed',0),brush:opt(o,'brush',90),alpha:opt(o,'alpha',1),wash:opt(o,'wash',false),hush:opt(o,'hush',0),head:x0>3&&x0<W-3&&y0>3&&y0<H-3});c.restore();
  }
  /* 둥근 예고도 마른 붓으로(1-3: 7스테이지의 둥근 자리가 붉은 동전 한 장처럼 보였다): 붓을 돌려 쓸어 바깥 둘레에 결이 몰리고 속은 비친다. 한 곳은 붓이 시작하고 떠난 자리라 결이 갈라진다 */
  var WHIRL=232,whirl=null;
  function whirlTile(){
    if(whirl!==null)return whirl;whirl=false;
    try{
      var N=WHIRL,sd=20270109,rn=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},ease=function(v){v=v<0?0:v>1?1:v;return v*v*(3-2*v);},
        grid=function(w,h){var q=[],i;for(i=0;i<w*h;i++)q.push(rn());return function(x,y){var a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b),at=function(i,j){return q[((j%h)+h)%h*w+((i%w)+w)%w];};return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v;};},
        fine=grid(67,13),wide=grid(23,7),rag=grid(3,26),lift=grid(37,3),c=canvas(N,N),g=c.getContext('2d'),im=g.createImageData(N,N),x,y,i,dx,dy,d,an,out,u,b,v,gap;
      for(y=0;y<N;y++)for(x=0;x<N;x++){dx=x-N/2+.5;dy=y-N/2+.5;d=N/2-1-Math.sqrt(dx*dx+dy*dy);if(d<0)continue;an=(Math.atan2(dy,dx)/(Math.PI*2)+1)%1;
        out=rag(1.3,an*26)*9;u=(d-out)/(N*.34);b=fine((d+15*Math.sin(an*6.2832+1)+5*Math.sin(an*18.85))/1.7,an*13)*.62+wide((d+15*Math.sin(an*6.2832+1)+5*Math.sin(an*18.85))/5.2,an*7)*.38;
        gap=Math.min(an,1-an)*N*2.2-lift(d/2.1,0)*34;gap=.22+.78*ease(gap/10+.5);
        v=ease((d-out)/2.2)*(u<0?0:(Math.pow(Math.max(0,1-u),1.9)*(.52+.75*b)*ease((b-.14-.3*Math.min(1,u))/.2)+.2*ease((b-.46)/.22)))*gap;
        i=(y*N+x)*4;im.data[i]=178;im.data[i+1]=40;im.data[i+2]=31;im.data[i+3]=Math.round(255*Math.max(0,Math.min(1,v)));}
      g.putImageData(im,0,0);whirl=c;
    }catch(e){whirl=false;}
    return whirl;
  }
  function omenDisc(c,x,y,r,t,o){
    var hot=omen(),a=opt(o,'alpha',1)*(1-.55*opt(o,'hush',0)),seed=opt(o,'seed',0)|0,spin=opt(o,'spin',seed);
    if(hot==='red'&&r>14&&whirlTile()){ // 속은 옅은 물, 맞는 끝은 둘레의 결. 때가 다가오면 가운데서 같은 결이 자라 둘레에 닿는다
      disc(c,x,y,r+2,{tone:'frost',alpha:.4*a,seed:seed,spin:spin});disc(c,x,y,r,{tone:hot,alpha:(.16+.1*t)*a,seed:seed,spin:spin});
      var grow=.3+.7*Math.min(1,t),z;raw(1);c.save();c.globalAlpha*=a*(.8+.2*t);c.translate(x,y);c.rotate(spin*1.7);c.drawImage(whirl,-r,-r,r*2,r*2);
      if(t>0){z=r*grow;c.globalAlpha*=.55+.35*t;c.rotate(2.3);c.drawImage(whirl,-z,-z,z*2,z*2);}c.restore();raw(-1);
      if(t>0)disc(c,x,y,r*grow,{tone:hot,alpha:(.12+.16*t)*a,seed:seed+1,spin:spin+2});
      return;}
    disc(c,x,y,r+2,{tone:'frost',alpha:.52*a,seed:seed,spin:spin});
    disc(c,x,y,r,{tone:hot,alpha:(.34+.06*t)*a,seed:seed,spin:spin});
    if(t>0)disc(c,x,y,r*(.3+.7*Math.min(1,t)),{tone:hot,alpha:(.34+.24*t)*a,seed:seed+1,spin:spin+2});
  }
  function omenBand(c,x,y,r,w,a0,a1,t,o){
    var hot=omen(),seed=opt(o,'seed',0)|0,a=opt(o,'alpha',1)*(1-.55*opt(o,'hush',0));
    band(c,x,y,r,w+4,a0,a1,{tone:'frost',alpha:.5*a,seed:seed});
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
  /* 휜 띠(번지는 고리·도는 톱니). 곧은 먹 면(slab)과 같은 먹을 한 번에 칠한다: 평붓 조각을 둘레를 따라 이으면 조각 사이가 벽돌처럼 갈라져 보였다(1-2) */
  function band(c,x,y,R,w,a0,a1,o){
    var tone=opt(o,'tone','ink'),span=a1-a0,len=Math.abs(span)*R,ink=tone==='ink',seed=opt(o,'seed',0)|0;if(!ready()||!(len>2)||!(w>.5)||!(R>w/2))return;
    var n=Math.max(6,Math.min(160,Math.ceil(len/8))),i,t,a,r,m=ink?Math.min(2.6,w*.12):0,base=c.globalAlpha*opt(o,'alpha',1),k,z;
    function rim(side,back){for(var i=0;i<=n;i++){var t=back?1-i/n:i/n,a=a0+span*t,r=R+side*w/2+m*(Math.sin(t*len*.05+seed+side*2)+.6*Math.sin(t*len*.13+seed*1.7));c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}}
    function hairs(a,out){var q,z,r;for(q=1;q<7;q++){z=Math.sin((q+seed*3+(out>0?9:0))*12.9898)*43758.5453;z-=Math.floor(z);r=R+(out>0?1:-1)*w*(.5-q/7);z=(q%2?2+5*z:-3-7*z)/R;c.lineTo(x+Math.cos(a+out*z)*r,y+Math.sin(a+out*z)*r);}} // 끝은 붓털이 갈라진 자리다: 칼로 자른 듯한 단면이 부품처럼 보였다(1-2 19차 심사 VFX)
    c.save();c.lineJoin='round';
    c.beginPath();rim(1,false);if(ink&&span<6.1)hairs(a1,span<0?-1:1);rim(-1,true);if(ink&&span<6.1)hairs(a0,span<0?1:-1);c.closePath();
    var hairy=ink&&opt(o,'burst',0);if(ink){c.globalAlpha=base*(hairy?.42:.85);c.strokeStyle=TONES.paper;c.lineWidth=hairy?8:5;c.stroke();}
    c.globalAlpha=base*(hairy?.82:1);c.fillStyle=ink?wet(c):TONES[tone]||tone;c.fill();
    /* 밀려 나가는 고리: 매끈한 테 대신 붓털 가닥이 둘레를 따라 저마다 끊기며 돈다. 앞쪽 가닥은 살짝 밖으로 삐져나온다(1-2 19차 심사 VFX "33스테이지의 고리가 벡터 도형이다") */
    if(hairy){c.strokeStyle='#120f14';c.lineCap='round';for(k=0;k<w*.8;k++)for(i=0;i<3;i++){z=Math.sin((k*3+i+seed)*12.9898)*43758.5453;z-=Math.floor(z);r=R+((k+.5)/(w*.8)-.5)*(w+5)+(z-.5)*2.4;t=(.2+.2*((z*7.1)%1));a=a0+span*Math.min(1-t,(i+.5*((z*31.7)%1))/3);c.globalAlpha=base*(.45+.5*((z*5.3)%1));c.lineWidth=.7+1.7*((z*9.7)%1);c.beginPath();c.arc(x,y,r,a,a+span*t,span<0);c.stroke();}}
    if(ink){if(!hairy){c.strokeStyle='#120f14';c.lineWidth=2.2;c.globalAlpha=base*.95;c.stroke();}
      c.clip();c.strokeStyle=TONES.paper;c.lineCap='round'; // 붓이 돌아간 마른 결
      for(k=0;k<Math.max(5,Math.min(20,Math.round(w*len/420)));k++){z=Math.sin((seed+k)*12.9898)*43758.5453;z-=Math.floor(z);r=R+(z-.5)*w*.86;t=(.05+.17*((z*7.1)%1))*Math.min(1,150/len*2);a=a0+span*((z*31.7)%1)*(1-t);c.globalAlpha=base*(.16+.4*((z*5.3)%1));c.lineWidth=.5+1.5*((z*9.7)%1);c.beginPath();c.arc(x,y,r,a,a+span*t,span<0);c.stroke();}}
    c.restore();
  }
  /* 둥근 획: 붓털 여러 가닥을 나란히 긋는다. 시작은 둥글게 눌린 붓머리, 끝은 가닥마다 길이가 달라 갈라진 붓 자국이 된다.
     한 길(path)에 모아 한 번에 칠하므로 옅게 칠해도 겹친 얼룩이나 이음매가 없다. a1<a0 이면 거꾸로 긋는다. */
  function sweep(c,x,y,R,w,a0,a1,o){
    var span=Math.abs(a1-a0),dir=a1>=a0?1:-1,seed=opt(o,'seed',0)|0,tone=opt(o,'tone','ink');if(!(span*R>1)||!(w>.5)||!(R>w/2))return;
    var n=Math.max(5,Math.min(13,Math.round(w/2.4))),d=w/n,dry=Math.min(span*.4,opt(o,'dry',w*1.5)/R),i,u,r,head,tail,h;
    c.save();c.globalAlpha*=opt(o,'alpha',1);c.lineCap='butt';c.fillStyle=TONES[tone]||tone;c.beginPath();var A,B,hw=d*.66,t0,t1;
    for(i=0;i<n;i++){
      u=(i+.5)/n*2-1;r=R+u*(w-d)/2;h=((i*37+seed*53+11)%29)/29; // 가닥마다 다른 길이(난수 대신 고정된 수열)
      head=(1-Math.sqrt(Math.max(0,1-u*u*.92)))*w*.5/R;tail=dry*(.12+.88*h)*(.55+.45*u*u);
      if(head+tail>=span)continue;
      // 가닥 하나: 머리는 살짝, 꼬리는 길게 뾰족해진다(뭉툭하게 자르면 계단처럼 보였다)
      A=a0+dir*head;B=a1-dir*tail;t0=Math.min((span-head-tail)*.2,d*.7/r);t1=Math.min((span-head-tail)*.45,d*(2.2+3.4*h)/r);
      c.moveTo(x+Math.cos(A)*r,y+Math.sin(A)*r);c.arc(x,y,r+hw,A+dir*t0,B-dir*t1,dir<0);c.lineTo(x+Math.cos(B)*r,y+Math.sin(B)*r);c.arc(x,y,Math.max(.1,r-hw),B-dir*t1,A+dir*t0,dir>0);c.closePath();
    }
    c.fill();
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
    // 말하는 쪽으로 뻗은 꼬리(tail: -1 위, 1 아래): 따로 붙이지 않고 같은 종이의 찢긴 가장자리로 잇는다
    var tail=opt(o,'tail',0)|0,edge=tail<0?0:tail>0?2:-1;
    function horn(t){var q=t-w/2+(edge?-3:3);return q<-14||q>8?0:q<4?20*Math.pow((q+14)/18,1.7):20*(1-(q-4)/4);}
    function path(dx,dy,grow){
      var n=0,i,k=[[x,y,1,0,w,0,-1],[x+w,y,0,1,h,1,0],[x+w,y+h,-1,0,w,0,1],[x,y+h,0,-1,h,-1,0]];c.beginPath();
      for(i=0;i<4;i++){var q=k[i],m=Math.max(2,Math.round(q[4]/(i===edge?2.6:6.5)));for(var j=0;j<m;j++,n++){var t=j/m*q[4],e=grow-amp*rip(i===edge?n>>1:n)+(i===edge?horn(t):0);c[n?'lineTo':'moveTo'](q[0]+q[2]*t+q[5]*e+dx,q[1]+q[3]*t+q[6]*e+dy);}}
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
  return {SRC:SRC,SIZE:SIZE,CELLS:CELLS,TONES:TONES,load:load,ready:ready,sheet:sheet,pattern:pattern,put:put,area:area,setWarm:setWarm,warmth:warmth,turn:turn,streaks:streaks,dry:dry,dryRound:dryRound,bar:bar,slab:slab,crown:crown,slabBar:slabBar,dress:dress,rubbing:rubbing,wet:wet,seg:seg,beam:beam,lane:lane,box:box,ring:ring,disc:disc,band:band,sweep:sweep,tip:tip,dab:dab,omen:omen,omenArea:omenArea,omenBar:omenBar,omenDisc:omenDisc,omenBand:omenBand,plate:plate,note:note,stroke:stroke,
    _reset:function(fake){img=fake||null;sheets={};cuts={};patterns={};}};
});
