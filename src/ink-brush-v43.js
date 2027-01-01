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
  var SLAB='media/arcade-v43-ink/slab.webp?v=20270124-deep',SLAB_SIZE=640,slabImg=null,slabCut=null,slabFill=null;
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
    if(base>0){c.globalAlpha=a*base;c.fillStyle=pattern(c,tone,'wash')||TONES[tone];c.fillRect(x0,y0,w,h);}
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
  var PARCH=192,PARCH_STEPS=7,parched={};
  function parch(way){
    if(parched[way])return parched[way];
    var N=PARCH,h=new Float32Array(N*N),rank,i,x,y,k,o,out=[];
    function r(a,b,q){var n=Math.sin(a*127.1+b*311.7+q*74.7+way*19.3)*43758.5453;return n-Math.floor(n);}
    function noise(u,v,cx,cy,q){u=u*cx;v=v*cy;var a=Math.floor(u),b=Math.floor(v),fx=u-a,fy=v-b;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);a%=cx;b%=cy;var a1=(a+1)%cx,b1=(b+1)%cy;
      return (r(a,b,q)*(1-fx)+r(a1,b,q)*fx)*(1-fy)+(r(a,b1,q)*(1-fx)+r(a1,b1,q)*fx)*fy;}
    var P=[];for(i=0;i<16;i++)P.push([(i%4+.15+.7*r(i,1,9))/4,((i>>2)+.15+.7*r(i,2,9))/4]);
    for(y=0;y<N;y++)for(x=0;x<N;x++){var u=x/N,v=y/N,z;
      if(way===1){var d1=9,d2=9,wu=u+.03*noise(u,v,9,9,5),wv=v+.03*noise(u,v,9,9,6);for(i=0;i<16;i++){var dx=Math.abs(wu-P[i][0]),dy=Math.abs(wv-P[i][1]);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);o=Math.sqrt(dx*dx+dy*dy);if(o<d1){d2=d1;d1=o;}else if(o<d2)d2=o;}z=(d2-d1)*3.2+.22*noise(u,v,22,22,7)+.3*noise(u,v,3,3,8);}
      else z=way===2?noise(u,v,7,2,1)+.5*noise(u,v,15,5,2)+.25*noise(u,v,30,13,3):noise(u,v,4,4,1)+.5*noise(u,v,9,9,2)+.25*noise(u,v,21,21,3);
      h[y*N+x]=z;}
    rank=Float32Array.from(h).sort();raw(1);
    try{for(k=0;k<PARCH_STEPS;k++){
      var at=rank[Math.floor(N*N*(.06+.88*k/PARCH_STEPS))],span=(rank[N*N-1]-rank[0])*.045,c=canvas(N,N),g=c.getContext('2d'),m=g.createImageData(N,N),t;
      for(i=0;i<N*N;i++){t=(h[i]-at)/span;t=t<=0?0:t<1?t:t<2.4?1-.5*(t-1)/1.4:.5;m.data[i*4]=30;m.data[i*4+1]=27;m.data[i*4+2]=33;m.data[i*4+3]=t*255;}
      g.putImageData(m,0,0);out.push(c);}}finally{raw(-1);}
    return parched[way]=out;
  }
  function dry(c,T,L,e,o){
    var set=parch(opt(o,'way',0)%3),k=Math.max(0,Math.min(PARCH_STEPS-1,Math.floor(e*PARCH_STEPS))),seed=opt(o,'seed',0),z=1.15,i,n,p,q,amp=Math.min(9,T*.1)*(.3+e),from=L*.5*e*e,lean=Math.min(70,L*.16)*Math.min(1,e*3);
    function wob(a,b){return Math.sin(a*.061+b+seed)*.6+Math.sin(a*.143+b*2.3+seed*1.7)*.4;}
    if(!set[k].ink)set[k].ink=c.createPattern(set[k],'repeat');
    c.save();c.beginPath();n=Math.max(4,Math.round(T/12));for(i=0;i<=n;i++){p=T*i/n;q=from+lean*(.5+.5*wob(p*1.7,1));c[i?'lineTo':'moveTo'](p,q);}
    n=Math.max(4,Math.round(L/16));for(i=1;i<=n;i++){p=from+(L-from)*i/n;c.lineTo(T-amp*(.5+.5*wob(p,2)),p);}for(i=n;i>0;i--){p=from+(L-from)*i/n;c.lineTo(amp*(.5+.5*wob(p,4)),p);}c.closePath();
    c.globalAlpha*=opt(o,'alpha',1);c.translate((seed*37)%PARCH,(seed*53)%PARCH);c.scale(z,z);c.fillStyle=set[k].ink;c.fill();c.restore();
  }
  /* 젖은 먹 한 면(1-1): 넓은 판정 면을 평붓 줄무늬로 메우면 바코드처럼 보였다. 농담이 번진 먹 결(tools/build-ink-slab-v43.py)을 깔고, 물결치는 가장자리에 먹이 고인다.
     결은 면과 함께 움직인다. 화면 끝에 닿은 변은 곧게 둔다. 결 그림이 아직이면 false → 부르는 쪽이 평붓으로 칠한다. */
  function soaked(){
    if(slabCut)return true;if(!slabImg||!slabImg.complete||slabImg.naturalWidth<SLAB_SIZE)return false;
    slabCut=canvas(SLAB_SIZE,SLAB_SIZE);raw(1);try{slabCut.getContext('2d').drawImage(slabImg,0,0,SLAB_SIZE,SLAB_SIZE);}finally{raw(-1);}return true;
  }
  /* 면 속의 탁본(1-1 7차 심사: 넓은 공격이 보스마다 똑같은 회색 판이었다): 먹 면 안에 그 스테이지의 풍경과 물건이 탁본처럼 희게 비친다. rub 은 검은 바탕에 밝은 그림(rubbing 이 만든다).
     스테이지가 바뀔 때 한 번만 굽는다. 그림이 없으면(null) 민무늬 먹으로 돌아간다 */
  var DRESS=.5,dressed=null,dressCut=null;
  function dress(key,rub){
    if(!rub)key=null;if(dressed===key)return true;if(!soaked())return false;
    var g;if(!dressCut)dressCut=canvas(SLAB_SIZE,SLAB_SIZE);raw(1);
    try{g=dressCut.getContext('2d');g.globalCompositeOperation='copy';g.globalAlpha=1;g.drawImage(slabCut,0,0);
      if(rub){g.globalCompositeOperation='source-over';g.globalAlpha=.34;g.fillStyle='#0d0b10';g.fillRect(0,0,SLAB_SIZE,SLAB_SIZE);g.globalCompositeOperation='screen';g.globalAlpha=DRESS;g.drawImage(rub,0,0,SLAB_SIZE,SLAB_SIZE);}
      g.globalAlpha=1;g.globalCompositeOperation='source-over';}finally{raw(-1);}
    slabFill=g.createPattern(dressCut,'repeat');dressed=key;return true;
  }
  function rubbing(im,tone){ // 풍경 한 장(위 480×400, 아래 160×200 세 칸) → 이어 붙는 탁본 한 칸
    var N=SLAB_SIZE,c=canvas(N,N),g=c.getContext('2d'),i,q;raw(1);
    try{g.fillStyle='#fff';g.fillRect(0,0,N,N);g.drawImage(im,0,0,480,400,20,-20,600,500);
      for(i=0;i<3;i++)g.drawImage(im,i*160,400,160,200,26+i*206,430,168,210);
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
    g=c.createLinearGradient(0,back?L:0,0,back?0:L);g.addColorStop(0,'rgba(232,222,204,0)');g.addColorStop(.5,'rgba(232,222,204,.03)');g.addColorStop(1,'rgba(232,222,204,.27)');c.globalAlpha=a;c.fillStyle=g;c.fillRect(-4,-4,T+8,L+8);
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
  var TUFT_END=[.3,.55,.74,.88,.96],TUFT_CUT=5; // 면의 옆 끝으로 갈수록 가닥이 짧아진다: 같은 높이로 끝나면 번짐이 네모로 잘려 보인다
  function tufts(c,x0,x1,y,dir,a,seed){ // 면의 끝줄 밖으로 삐져나온 가닥. 밑동은 면 밑에 깔린다(비치는 면이면 겹친 자리가 줄로 서므로 한 점만)
    var S=tuftSheet(),under=a>.8?6:1,w=x1-x0,at=(seed*157)%TUFT_W,l=x0>1?TUFT_END.length:0,e=x1<W-1?TUFT_END.length:0,x=0,n,k;if((l+e)*TUFT_CUT>w*.7)l=e=0;c.save();c.globalAlpha=a;if(dir>0){c.translate(0,y*2);c.scale(1,-1);}
    while(x<w-.5){k=x<l*TUFT_CUT-.1?TUFT_END[Math.round(x/TUFT_CUT)]:x>=w-e*TUFT_CUT-.1?TUFT_END[Math.max(0,Math.min(e-1,Math.ceil((w-x)/TUFT_CUT-.01)-1))]:1;
      n=Math.min(k<1?TUFT_CUT:w-(e&&x<w-e*TUFT_CUT-.1?e*TUFT_CUT:0)-x,w-x,(TUFT_W-at)/2);if(!(n>0))break;c.drawImage(S,at,0,n*2,TUFT*2+under*2,x0+x,y-TUFT*k,n,TUFT*k+under);x+=n;at=(at+n*2)%TUFT_W;}
    c.restore();
  }
  function slab(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>4&&h>4)||!ready())return false;
    if(!slabFill&&!(soaked()&&(slabFill=c.createPattern(slabCut,'repeat'))))return false;
    var seed=opt(o,'seed',0)|0,a=c.globalAlpha*opt(o,'alpha',1),free=opt(o,'free',false),amp=opt(o,'wave',Math.min(3.2,Math.min(w,h)*.05)),n=0,i,j,m,e,t;
    // 네 변: 시작점, 가는 쪽, 바깥쪽
    var side=[[x0,y0,1,0,w,0,-1,!free&&y0<=1],[x1,y0,0,1,h,1,0,!free&&x1>=W-1],[x1,y1,-1,0,w,0,1,!free&&y1>=H-1],[x0,y1,0,-1,h,-1,0,!free&&x0<=1]];
    /* 기필과 수필(1-1 9차 심사 두 분야: 넓은 먹 면이 네모난 검은 판으로 보였다): 길과 나란한 두 변은 맞는 자리의 경계라 또렷하게 두고, 붓을 대고 뗀 쪽(위와 아래 끝)은 선을 두르지 않는다.
       가닥마다 다른 높이에서 시작한 평붓 자국이 끝 밖으로 삐져나와 마른다. 판정 면은 다 덮인 채 그대로다 */
    var loose=!free&&opt(o,'tuft',true)&&w>=40&&h>=40,up=loose&&y0>1&&y0<TUFT_LOW,down=loose&&y1<H-1&&h>w*1.2;
    function walk(skip){ // skip: 붓 자국이 대신하는 변은 건너뛴다
      c.beginPath();n=0;
      for(i=0;i<4;i++){var q=side[i];if(skip&&(i===0&&up||i===2&&down)){n=0;continue;}m=q[7]?1:Math.max(2,Math.min(60,Math.round(q[4]/11)));
        for(j=0;j<(skip?m+1:m);j++,n++){t=j/m*q[4];e=q[7]?1:i===0&&up||i===2&&down?0:amp*(Math.sin(t*.043+seed+i*2.1)*.55+Math.sin(t*.117+seed*1.7+i)*.3+Math.sin(t*.41+seed*.3+i*5)*.25)*(j?1:.3);c[n?'lineTo':'moveTo'](q[0]+q[2]*t+q[5]*e,q[1]+q[3]*t+q[6]*e);}}
      if(!skip)c.closePath();
    }
    c.save();c.lineJoin='round';
    if(up||down)walk(true);else walk();
    c.globalAlpha=a*opt(o,'halo',.85);c.strokeStyle=TONES.paper;c.lineWidth=5.5;c.stroke();
    if(up)tufts(c,x0,x1,y0,-1,a,seed);if(down)tufts(c,x0,x1,y1,1,a,seed+5);
    walk();
    c.save();c.clip();c.globalAlpha=a;c.translate(x0-(seed*97%320),y0-(seed*61%320));c.scale(.5,.5);c.fillStyle=slabFill;c.fillRect((x0-1-(x0-(seed*97%320)))*2-12,(seed*61%320)*2-12,w*2+24,h*2+24);c.restore();
    if(opt(o,'grain',true)&&Math.min(w,h)>=40)bristle(c,x0,y0,x1,y1,w,h,a,seed,h>w?up?-1:down?1:0:0);
    if(up||down){c.save();c.clip();c.globalAlpha=a;for(i=0;i<2;i++)if(i?down:up){e=Math.min(150,h*.5);t=c.createLinearGradient(0,i?y1:y0,0,i?y1-e:y0+e);t.addColorStop(0,'rgba(33,30,36,.9)');t.addColorStop(.35,'rgba(33,30,36,.5)');t.addColorStop(1,'rgba(33,30,36,0)');c.fillStyle=t;c.fillRect(x0-5,i?y1-e:y0-5,w+10,e+5);}c.restore();} // 붓을 댄 자리에는 먹이 가장 많다: 가닥과 면이 한 획으로 이어진다
    // 가장자리에 고인 먹: 안쪽으로 옅게 풀린다
    c.strokeStyle='#120f14';c.save();c.clip();if(up||down)walk(true);c.globalAlpha=a*.26;c.lineWidth=24;c.stroke();c.globalAlpha=a*.42;c.lineWidth=9;c.stroke();c.restore();
    if(up||down)walk(true);c.globalAlpha=a*.95;c.lineWidth=2.6;c.stroke();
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
  function lane(c,x0,y0,x1,y1,o){
    var w=x1-x0,h=y1-y0;if(!(w>1&&h>1)||!ready())return;
    var vertical=opt(o,'along',h>=w?'y':'x')==='y',short=vertical?w:h,long=vertical?h:w,t=Math.max(0,Math.min(1,opt(o,'t',0))),seed=opt(o,'seed',0)|0,calm=short>40?Math.max(.5,40/short):1,late=t>.8?(t-.8)/.2:0,back=opt(o,'from',1)<0,head=opt(o,'head',false),hot=omen();
    c.save();var a=c.globalAlpha*opt(o,'alpha',1);
    if(vertical)c.transform(1,0,0,back?-1:1,x0,back?y1:y0);else c.transform(0,1,back?-1:1,0,back?x1:x0,y0);
    if(!opt(o,'brushOnly',false)){
      /* 12-31 심사("붉은 판이 화면을 덮는다, 정작 맞을 때 옅어진다"): 속은 배경이 비치게 옅은 물, 맞을 자리의 끝은 양쪽에 진한 붓 획. 다 차오를수록 획이 굵고 진해진다 */
      var broad=short>48?Math.max(.4,48/short):1,rimW=Math.min(3.1,1.2+short*.022)*(.85+.4*t);
      c.globalAlpha=a*.64*(broad+(1-broad)*.6);stain(c,'frost',short,long,seed+1,head);
      c.globalAlpha=a*(.4+.2*t)*(broad+(1-broad)*.3*late);stain(c,hot,short,long,seed,head);
      c.globalAlpha=a*(.66+.3*t);seg(c,1.2,head?3:-6,1.2,long-3,rimW,{tone:hot,under:0,seed:seed+2,one:long<420});seg(c,short-1.2,long-3,short-1.2,head?3:-6,rimW,{tone:hot,under:0,seed:seed+5,one:long<420});
    }
    if(t>.02&&!opt(o,'wash',false)){
      c.globalAlpha=a*(.4+.24*t)*(calm+(1-calm)*.45*late); // 넓은 띠는 옅게 자라다가 맞기 직전에만 한 번 짙어진다(12-31 2차 심사: 붉은 판이 화면의 넷 중 하나를 내내 덮었다)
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
    lane(c,x0,y0,x1,y1,{along:vertical?'y':'x',from:back?-1:1,t:Math.max(.06,t),seed:opt(o,'seed',0),brush:opt(o,'brush',56),alpha:opt(o,'alpha',1),wash:opt(o,'wash',false),head:at>3&&at<(vertical?H:W)-3});
  }
  function omenBar(c,x0,y0,x1,y1,w,t,o){
    var dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy);if(!(L>0))return;
    dx/=L;dy/=L;c.save();c.transform(-dy,dx,dx,dy,x0,y0);
    lane(c,-w/2,-w/2,w/2,L+w/2,{along:'y',from:opt(o,'from',1),t:Math.max(.06,t),seed:opt(o,'seed',0),brush:opt(o,'brush',90),alpha:opt(o,'alpha',1),wash:opt(o,'wash',false),head:x0>3&&x0<W-3&&y0>3&&y0<H-3});c.restore();
  }
  function omenDisc(c,x,y,r,t,o){
    var hot=omen(),a=opt(o,'alpha',1),seed=opt(o,'seed',0)|0,spin=opt(o,'spin',seed);
    disc(c,x,y,r+2,{tone:'frost',alpha:.52*a,seed:seed,spin:spin});
    disc(c,x,y,r,{tone:hot,alpha:(.34+.06*t)*a,seed:seed,spin:spin});
    if(t>0)disc(c,x,y,r*(.3+.7*Math.min(1,t)),{tone:hot,alpha:(.34+.24*t)*a,seed:seed+1,spin:spin+2});
  }
  function omenBand(c,x,y,r,w,a0,a1,t,o){
    var hot=omen(),seed=opt(o,'seed',0)|0,a=opt(o,'alpha',1);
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
  return {SRC:SRC,SIZE:SIZE,CELLS:CELLS,TONES:TONES,load:load,ready:ready,sheet:sheet,pattern:pattern,put:put,area:area,dry:dry,bar:bar,slab:slab,slabBar:slabBar,dress:dress,rubbing:rubbing,wet:wet,seg:seg,beam:beam,lane:lane,box:box,ring:ring,disc:disc,band:band,sweep:sweep,tip:tip,dab:dab,omen:omen,omenArea:omenArea,omenBar:omenBar,omenDisc:omenDisc,omenBand:omenBand,plate:plate,note:note,stroke:stroke,
    _reset:function(fake){img=fake||null;sheets={};cuts={};patterns={};}};
});
