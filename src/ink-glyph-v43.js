/* 붓길 편대의 화면(2026-12-31). 규칙은 src/arcade-glyph-v43.js(엔진), 이 파일은 그리기만 한다.
 *   쓰는 중 : 편대의 맨 앞을 따라 붓이 지나가며 옅은 먹 획이 자란다. 몹·탄·예고보다 아래, 배경 바로 위.
 *   일필   : 편대를 모두 잡으면 그 획 위로 물감 붓이 단숨에 끝까지 달리고, 지나간 자리에 꽃이 톡톡 핀다.
 *   글자   : 모든 획이 물들면 글자 전체가 한 번 환해졌다가 꽃잎으로 흩어진다. 놓친 획이 있으면 마른 먹인 채 배경으로 가라앉는다.
 * 획 그림은 tools/build-glyph-brush-v43.py 가 굽는다(비백이 짧게 끊기는 마른 먹, 가장자리에 물이 고이는 물감). 길을 따라 잘게 썰어 붙이고, 한 번 그은 자리는 다시 그리지 않으므로 매 틱 값이 싸다.
 * 붉은 인주색은 쓰지 않는다(위험·도움 신호 전용). 적 탄보다 늘 옅다. */
(function(global){
  'use strict';
  var INK='#1e1a18',G=global.HapilGlyph,W=360,X0=0,Y0=22,LW=360,LH=372,HAIR=30,WIDE=15.5,INK_A=.4,WON_A=.8,GUIDE_A=.1,TAU=Math.PI*2,FINE=1;
  var INKS=[INK,'#262c28','#342524','#252a36','#282836','#322a25','#312433','#252b38','#2e2335']; // 마른 먹은 어느 부에서나 먹빛이고 그 부의 색은 셋째 몫만 스민다: 보랏빛 먹이 이미 물든 획으로 보여 무엇이 끝났는지 헷갈렸다(1-2 25차 심사 UX)
  var pages=[],seg=-1,clock=0,pops=[],sums=[],flights=[],puddles={},splashes={};
  function raw(k){var I=global.HapilInk;if(I&&I.raw)I.raw(k);}
  function clamp(v){return v<0?0:v>1?1:v;}
  function ease(t){t=clamp(t);return 1-(1-t)*(1-t)*(1-t);}
  function noise(n){var v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);}
  function smooth(n){var a=Math.floor(n),f=n-a;f=f*f*(3-2*f);return noise(a)*(1-f)+noise(a+1)*f;}
  function canvas(k){var c=document.createElement('canvas');c.width=Math.round(LW*k);c.height=Math.round(LH*k);var g=c.getContext('2d');g.setTransform(k,0,0,k,-X0*k,-Y0*k);return {c:c,g:g,used:false};}
  /* 본(1/10)·먹(4할)·물감(7할 반)을 한 장(mix)에 섞어 두고 화면에는 그 한 장만 얹는다. 붓이 지나간 자리만 다시 섞는다 */
  function soil(p,x,y,r){var d=p.dirt;if(!d)p.dirt=[x-r,y-r,x+r,y+r];else{if(x-r<d[0])d[0]=x-r;if(y-r<d[1])d[1]=y-r;if(x+r>d[2])d[2]=x+r;if(y+r>d[3])d[3]=y+r;}}
  function blend(p){
    var d=p.dirt,k=p.k,g,x,y,w,h;if(!d)return;p.dirt=null;if(!p.mix)p.mix=sheet(k);x=Math.max(0,Math.floor((d[0]-X0)*k));y=Math.max(0,Math.floor((d[1]-Y0)*k));w=Math.min(p.mix.c.width,Math.ceil((d[2]-X0)*k))-x;h=Math.min(p.mix.c.height,Math.ceil((d[3]-Y0)*k))-y;if(w<=0||h<=0)return;
    p.mix.used=true;g=p.mix.g;g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(x,y,w,h);
    [[p.guide,GUIDE_A],[p.ink,INK_A],[p.won,WON_A]].forEach(function(q){if(q[0]){g.globalAlpha=q[1];g.drawImage(q[0].c,x,y,w,h,x,y,w,h);}});g.restore();
  }
  function drop(p){give(p.ink);give(p.won);give(p.guide);give(p.mix);}
  var spare=[];
  function sheet(k){for(var i=0;i<spare.length;i++)if(spare[i].k===k)return spare.splice(i,1)[0];var s=canvas(k);s.k=k;return s;}
  function give(s){if(!s)return;if(s.used){s.g.save();s.g.setTransform(1,0,0,1,0,0);s.g.clearRect(0,0,s.c.width,s.c.height);s.g.restore();s.used=false;}if(spare.length<8)spare.push(s);}
  /* 획의 굵기: 눌러 찍고 들어가서 허리는 가늘고, 꺾이는 데서 다시 눌린다. 끝은 획마다 다르다: 비스듬히 빠지는 획(삐침·파임)은 뾰족하게, 곧은 획은 한 번 더 눌러 멈춘다 */
  function tailOf(T){if(T.tail)return T.tail;if(T.to-T.from<74*FINE)return T.tail='dot';G.at(T,T.to-5,Q);var ax=Math.abs(Q.ux),ay=Math.abs(Q.uy);return T.tail=ax>.34&&ay>.3?(Q.ux>0&&Q.uy>0?'press':'sweep'):'stop';}
  function thick(T,u,turn){
    var kind=tailOf(T);if(kind==='dot')return WIDE*FINE*(.42+.86*Math.pow(Math.sin(Math.PI*.5*clamp(u/.74)),1.3)); // 점: 가볍게 대고 눌러 둥글게 멈춘다
    var head=u<.09?.7+.5*Math.sin(Math.PI*.5*u/.09):1.2-.42*clamp((u-.09)/.24),end;
    if(kind==='sweep')end=u<.45?1:Math.max(.1,1-.9*Math.pow((u-.45)/.55,1.35));
    else if(kind==='press')end=u<.42?1:u<.78?1+.5*(u-.42)/.36:Math.max(.08,1.5-1.42*Math.pow((u-.78)/.22,.9));
    else end=u<.8?1:u<.93?1+.24*(u-.8)/.13:1.24-.5*Math.pow((u-.93)/.07,2);
    return WIDE*FINE*head*end*(1+.24*turn);
  }
  var P={x:0,y:0,ux:0,uy:0},Q={x:0,y:0,ux:0,uy:0};
  /* 획 그림 한 장(tools/build-glyph-brush-v43.py): 마른 먹 넷, 물감 넷(앞 둘은 끝이 갈라지며 빠지고 뒤 둘은 눌러 멈춘다), 붓끝 둘. 못 받았으면 아래 brush() 의 털 가닥으로 긋는다 */
  var SRC='media/arcade-v43-ink/glyph-brush.webp?v=20270112',CELL={dry:[[2,2,128,640],[134,2,128,640],[266,2,128,640],[398,2,128,640]],wet:[[530,2,128,640],[662,2,128,640],[794,2,128,640],[926,2,128,640]],tip:[[1058,2,116,116],[1058,122,116,116]]},art=null,strips={},kept=0;
  function load(){if(art||typeof global.Image!=='function'||typeof document==='undefined')return;art=new global.Image();art.decoding='async';art.src=SRC;}
  function ready(){return !!(art&&art.complete&&art.naturalWidth);}
  function rgb(hex){var n=parseInt(hex.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
  function css(q,f,g){return 'rgb('+Math.round(q[0]*f+(g||0))+','+Math.round(q[1]*f*.97+(g||0))+','+Math.round(q[2]*f*.92+(g||0))+')';} // 한지빛을 미리 곱한 색: 화면에는 곱하지 않고 그냥 얹는다(docs/v43/frame-cost.md)
  /* 물들인 획 그림. 속은 비치지 않게 꽉 채우고 농담은 색의 짙고 옅음으로 낸다: 잘게 썰어 붙일 때 겹친 자리가 짙어져 가로줄이 지던 것을 없앤다. 물감은 첫머리에서 끝으로 가며 그 부의 두 빛깔이 섞인다 */
  function stops(T){var k=tailOf(T);return k==='stop'||k==='dot';}
  function strip(kind,i,from,to,T){
    if(kind!=='tip')i=(i&1)+(T&&stops(T)?2:0);var key=kind+i%4+from+to;if(strips[key])return strips[key];if(!ready())return null;
    if(kept>20){strips={};kept=0;}var q=CELL[kind][i%CELL[kind].length],w=q[2],h=q[3],c=document.createElement('canvas'),d=document.createElement('canvas');c.width=d.width=w;c.height=d.height=h;var g=c.getContext('2d'),e=d.getContext('2d'),k,A=rgb(from),B=rgb(to);raw(1);
    var pale=g.createLinearGradient(0,0,0,h),deep=e.createLinearGradient(0,0,0,h);if(kind==='dry'||kind==='tip'&&from===to){[pale,deep].forEach(function(z,n){z.addColorStop(0,n?css(A,1):css(A,1,46));z.addColorStop(1,n?css(B,1):css(B,1,46));});}
    else{pale.addColorStop(0,css(A,1,14));pale.addColorStop(.35,css(A,1,14));pale.addColorStop(.85,css(B,1,14));deep.addColorStop(0,css(A,.5));deep.addColorStop(.35,css(A,.5));deep.addColorStop(.85,css(B,.5));} // 옆으로 기운 그늘은 넣지 않는다: 양옆이 짙은 띠는 고무관으로 보였다(12-31 3차 심사)
    for(k=0;k<6;k++)g.drawImage(art,q[0],q[1],w,h,0,0,w,h);g.globalCompositeOperation='source-in';g.fillStyle=pale;g.fillRect(0,0,w,h);
    e.drawImage(art,q[0],q[1],w,h,0,0,w,h);e.globalCompositeOperation='source-in';e.fillStyle=deep;e.fillRect(0,0,w,h);
    g.globalCompositeOperation='source-atop';g.globalAlpha=.94;g.drawImage(d,0,0);
    raw(-1);kept++;return strips[key]=c;
  }
  /* 길의 a~b 구간을 털 가닥으로 긋는다(그림이 없을 때) */
  function brush(S,T,a,b,color,seed,wet){
    var len=T.to-T.from,g=S.g,i,d,step=2.4;if(b<=a)return;S.used=true;raw(1);g.strokeStyle=color;g.lineCap='round';g.lineJoin='round';
    var n=Math.max(1,Math.ceil((b-a)/step)),X=[],Y=[],NX=[],NY=[],R=[],U=[];
    for(i=0;i<=n;i++){d=a+(b-a)*i/n;G.at(T,T.from+d,P);G.at(T,T.from+Math.min(len,d+9),Q);var turn=clamp((1-(P.ux*Q.ux+P.uy*Q.uy))*7),u=d/len;X.push(P.x);Y.push(P.y);NX.push(-P.uy);NY.push(P.ux);U.push(u);R.push(thick(T,u,turn));}
    for(var h=0;h<HAIR;h++){
      var o=(h+.5)/HAIR*2-1,j=noise(seed*13+h*7.3),load=(wet?1.5:1.12)-.55*Math.abs(o)-.45*j,open=false,w=2.1+1.5*noise(seed+h*3.1);
      o+=(j-.5)*.09;g.lineWidth=w;g.beginPath();
      for(i=0;i<=n;i++){
        var q=U[i],dry=smooth(seed*5+h*2.7+q*len/26),on=load-q*(wet?.62:.86)>dry*.72-.12||q<.12;
        if(q>.9&&noise(seed*3+h*1.9)<(q-.9)*6)on=false;
        if(!on){open=false;continue;}
        var x=X[i]+NX[i]*o*R[i],y=Y[i]+NY[i]*o*R[i];if(open)g.lineTo(x,y);else{g.moveTo(x,y);g.lineTo(x+.01,y);open=true;}
      }
      g.stroke();
    }
    raw(-1);
  }
  /* 기필: 붓끝을 뾰족하게 대고 눌러 들어간다. 첫머리가 네모나면 비석처럼 보인다 */
  function entry(d){var q=clamp(d/(11*FINE));return .62+.38*Math.sqrt(1-(1-q)*(1-q));}
  function exit(T,d){var K=tailOf(T);if(K!=='stop'&&K!=='dot')return 1;var q=clamp((T.to-T.from-d)/((K==='dot'?14:9)*FINE));return (K==='dot'?.4:.66)+(K==='dot'?.6:.34)*Math.sqrt(1-(1-q)*(1-q));}
  /* 길의 거리 → 그림의 줄. 첫머리(비스듬한 붓자리)와 끝(갈라지거나 멈춘 자리)은 획의 길이와 상관없이 제 크기로 놓고, 가운데만 늘인다 */
  function rowAt(T,d,h){
    var len=T.to-T.from,stop=stops(T),a=Math.min(16*FINE,len*.22),b=Math.min((stop?16:64)*FINE,len*(stop?.24:.46)),ha=.09,hb=stop?.09:.36;
    return h*(d<a?ha*d/a:d>len-b?1-hb*(len-d)/b:ha+(1-ha-hb)*(d-a)/Math.max(1,len-a-b));
  }
  function widthAt(T,d){var len=T.to-T.from;G.at(T,T.from+d,P);G.at(T,T.from+Math.min(len,d+9),Q);return thick(T,d/len,clamp((1-(P.ux*Q.ux+P.uy*Q.uy))*7))*1.14*entry(d)*exit(T,d);}
  function lay(S,T,a,b,tex,seed,wet,color){
    if(!tex)return brush(S,T,a,b,color,seed,wet);if(b<=a)return;
    var len=T.to-T.from,g=S.g,k=S.k,step=1.6,d,h=tex.height,w=tex.width,flip=seed&1?-1:1;S.used=true;raw(1); // 멈추는 획은 갈라진 꼬리 그림을 쓰지 않는다(짧은 점이 찢긴 딱지처럼 보였다). 굵기가 빨리 변하는 머리와 끝은 더 잘게 썬다(톱니처럼 계단이 졌다)
    for(d=a;d<b;d+=e){
      var e=Math.min(d<15*FINE||len-d<17*FINE?.5:step,b-d),R=widthAt(T,d),x=P.x,y=P.y,th=Math.atan2(P.uy,P.ux),sy=rowAt(T,d,h),sh=rowAt(T,Math.min(len,d+e+.8),h)-sy,i,n,t,co,si;
      G.at(T,T.from+d+e,Q);t=Math.atan2(Q.uy,Q.ux)-th;if(t>Math.PI)t-=TAU;else if(t<-Math.PI)t+=TAU;n=Math.max(1,Math.min(24,Math.ceil(Math.abs(t)*R/1.1))); // 꺾이는 곳은 각을 잘게 나눠 돌린다: 바깥쪽이 부챗살처럼 벌어지지 않게
      sh=Math.max(1,Math.min(h-sy,sh));for(i=0;i<n;i++){co=Math.cos(th+t*i/n);si=Math.sin(th+t*i/n);g.setTransform(-si*k*flip,co*k*flip,co*k,si*k,(x-X0+(Q.x-x)*i/n)*k,(y-Y0+(Q.y-y)*i/n)*k);g.drawImage(tex,0,sy,w,sh,-R,0,R*2,e/n+.8+(n>1?.5:0));}
    }
    g.setTransform(k,0,0,k,-X0*k,-Y0*k);raw(-1);
  }
  /* 붓끝: 자라는 획의 앞머리에 얹는다(잘린 단면이 보이지 않게) */
  function head(c,T,d,tex,a){if(!tex||d<3)return;var R=widthAt(T,d)*1.04;if(R<3)return;c.save();c.globalAlpha=a;c.transform(-P.uy,P.ux,P.ux,P.uy,P.x,P.y);c.drawImage(tex,-R,-R*.75,R*2,R*2.35);c.restore();}
  function smear(p,T,a,b){for(var d=Math.max(0,a);;d=Math.min(b,d+18)){G.at(T,T.from+d,P);soil(p,P.x,P.y,WIDE*2.1);if(d>=b)break;}}
  /* 글자 하나를 이 붓으로 쓴다(필살 7단계). 획이 많은 글자라 붓을 가늘게(fine) 쥔다. 돌려주는 것을 u(0~1)로 부르면 거기까지 쓴 종이를 그린다. 그은 자리는 다시 긋지 않는다 */
  function scribe(list,x,y,size,fine,from,to){
    var S=sheet(1.5),T=list.map(function(r){return G.path(r,x,y,size);}),total=0,done=[],i;for(i=0;i<T.length;i++){total+=T[i].to+size*.12;done.push(0);}
    return {free:function(){give(S);S=null;},draw:function(c,u,a){
      if(!S)return;load();var left=clamp(u)*total,tip=null,old=FINE;FINE=fine;
      for(var k=0;k<T.length&&left>0;k++){var d=Math.min(T[k].to,left);if(d>done[k]+.4){lay(S,T[k],Math.max(0,done[k]-1.2),d,strip('wet',k,from,to,T[k]),k*7+3,true,from);done[k]=d;}if(d<T[k].to-1&&d>3)tip=[T[k],d];left-=T[k].to+size*.12;}
      c.save();c.globalAlpha=a;c.drawImage(S.c,X0,Y0,LW,LH);c.restore();if(tip)head(c,tip[0],tip[1],strip('tip',0,to,to),a);FINE=old;
    }};
  }
  function hue(){return global.HapilInkHue;}
  function tint(part){var H=hue();return H&&H.PARTS?H.PARTS[part].c:['#c084b8','#86b48c'];}
  function boxOf(g,c){ // 글자가 실제로 차지하는 칸만 화면에 얹는다
    var b=[X0+LW,Y0+LH,X0,Y0];g.squads.forEach(function(q){if(q.c!==c)return;var T=G.table(q.ch,q.k);for(var i=0;i<=12;i++){G.at(T,T.from+(T.to-T.from)*i/12,P);b[0]=Math.min(b[0],P.x-WIDE*2.2);b[1]=Math.min(b[1],P.y-WIDE*2.2);b[2]=Math.max(b[2],P.x+WIDE*2.2);b[3]=Math.max(b[3],P.y+WIDE*2.2);}});
    return [Math.max(X0,Math.floor(b[0])),Math.max(Y0,Math.floor(b[1])),Math.min(X0+LW,Math.ceil(b[2])),Math.min(Y0+LH,Math.ceil(b[3]))];
  }
  function show(c,p,S){var b=p.box,k=p.k,w=b[2]-b[0],h=b[3]-b[1];if(w>0&&h>0)c.drawImage(S.c,(b[0]-X0)*k,(b[1]-Y0)*k,w*k,h*k,b[0],b[1],w,h);}
  /* 놓친 글자가 지는 모습(25차 심사 UX "획을 놓쳐도 아무 신호가 없다"): 그냥 옅어지지 않고, 마르지 못한 먹이 세로 결마다 다른 빠르기로 흘러내린다. 다 채운 글자(쿵 찍혀 핀다)와 정반대라 글 없이도 갈린다 */
  function run(c,p,S,f){var b=p.box,k=p.k,w=b[2]-b[0],h=b[3]-b[1],n=18,d=w/n,a=c.globalAlpha;if(!(w>0&&h>0))return;
    for(var i=0;i<n;i++){var v=.35+.65*noise(i*5.3+p.c*17),x=b[0]+i*d,q=clamp(f*1.25-.25*v);c.globalAlpha=a*(1-.55*q*v);c.drawImage(S.c,(x-X0)*k,(b[1]-Y0)*k,d*k,h*k,x,b[1]+74*q*q*v,d+.4,h*(1+.34*q*v));}
    c.globalAlpha=a;}
  function open(s,view){ // 새 구간: 앞 구간의 글자는 스러지게 두고 새 종이를 편다
    var g=s.glyph,i;for(i=0;i<pages.length;i++)if(pages[i].gone<0)pages[i].gone=clock;
    for(i=0;i<g.chars.length;i++)pages.push({c:i,seg:g.seg,ch:g.chars[i].ch,ink:null,won:null,guide:null,mix:null,dirt:null,todo:null,born:clock,strokes:{},gone:-1,bloom:-1,k:view.lite?1:view.scale>1.6?2:1.5,box:boxOf(g,i)});
    seg=g.seg;
  }
  function pop(x,y,z,delay){if(pops.length<40)pops.push({x:x,y:y,z:z,t:-delay});}
  /* 글자가 다 물드는 순간(1-2 19차 심사 연출 "글자 완성이 사건이 아니다"): 글자에서 물감이 종이로 크게 번지고, 도장이 찍힌 글자가 꽃잎으로 흩어져 만개 꽃으로 날아간다.
     모두 몹과 탄 아래에 깔리는 그림이다. 번지는 물감은 부마다 한 장만 굽는다 */
  function puddle(part){
    if(puddles[part])return puddles[part];var c=document.createElement('canvas'),g,T=tint(part),i,a,d,r,q,A;c.width=c.height=224;g=c.getContext('2d');raw(1);
    for(i=0;i<15;i++){a=i*2.399963;d=i?16+54*noise(i*3+part):0;r=i?24+34*noise(i*5+part):66;A=rgb(T[i%2]);q=g.createRadialGradient(112+Math.cos(a)*d,112+Math.sin(a)*d,0,112+Math.cos(a)*d,112+Math.sin(a)*d,r);
      [[0,.3],[.66,.26],[.86,.34],[.94,.2],[1,0]].forEach(function(e){q.addColorStop(e[0],'rgba('+A.join(',')+','+e[1]+')');});g.fillStyle=q;g.fillRect(0,0,224,224);} // 물감이 마른 가장자리에 짙게 고인다
    raw(-1);return puddles[part]=c;
  }
  /* 도장이 꽂히는 그 순간: 글자에서 물감 붓자국이 사방으로 튄다(1-2 21차 심사 연출 "글자 완성에 정점이 없다"). 번짐은 느리게 퍼지고 이것은 여섯 프레임 만에 뻗었다 걷힌다 */
  function splash(part){
    if(splashes[part])return splashes[part];var c=document.createElement('canvas'),g,T=tint(part),i,j,a,r0,r1,w,A;c.width=c.height=360;g=c.getContext('2d');raw(1);g.translate(180,180);
    for(i=0;i<26;i++){a=i/26*Math.PI*2+(noise(i*7+part)-.5)*.2;r0=58+22*noise(i*3+part);r1=r0+34+78*Math.pow(noise(i*5+part),1.6);w=3.2+6.5*noise(i*11+part);A=rgb(T[i%2]);
      g.save();g.rotate(a);g.fillStyle='rgba('+A.map(function(v){return Math.round(v*.74);}).join(',')+',.94)';g.beginPath();g.moveTo(r0,-w*.18);g.quadraticCurveTo(r0+(r1-r0)*.62,-w,r1,-w*.3);g.quadraticCurveTo(r1+w*.8,0,r1,w*.42);g.quadraticCurveTo(r0+(r1-r0)*.5,w*.72,r0,w*.18);g.closePath();g.fill();
      for(j=0;j<2;j++){var d=r1+w+6+16*noise(i*13+j),z=w*(.5-.18*j)*(.5+noise(i*17+j));g.beginPath();g.ellipse(d+j*9,(noise(i*19+j)-.5)*9,z*1.35,z*.8,0,0,Math.PI*2);g.fill();}
      g.globalCompositeOperation='destination-out';g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=.9;for(j=0;j<2;j++){var yy=(noise(i*23+j)-.5)*w;g.beginPath();g.moveTo(r0+(r1-r0)*(.1+.3*noise(i*29+j)),yy*.5);g.lineTo(r1*.985,yy);g.stroke();}g.restore();} // 붓털이 갈라진 결
    raw(-1);return splashes[part]=c;
  }
  function fly(x,y,goal,delay,k){if(flights.length<46)flights.push({x:x,y:y,gx:goal.x,gy:goal.y,t:-delay,life:.72+.3*noise(k*3.3),k:k,z:21+13*noise(k*1.7)});}
  function drawFlights(c,H,part,dt){
    var i,q,n=0,u,v,x,y,bx,by;for(i=0;i<flights.length;i++){q=flights[i];q.t+=dt;if(q.t>q.life)continue;flights[n++]=q;if(q.t<0)continue;
      u=q.t/q.life;v=u*u*(1.7-.7*u);bx=q.x+(q.x-G.BOX.x)*.9+(noise(q.k)-.5)*80;by=q.y-46-60*noise(q.k*2.1);x=(1-v)*(1-v)*q.x+2*v*(1-v)*bx+v*v*q.gx;y=(1-v)*(1-v)*q.y+2*v*(1-v)*by+v*v*q.gy; // 한 번 떠올랐다가 꽃 쪽으로 빨려 간다
      H.petal(c,part,q.k%6,x,y,q.k+u*(5+3*noise(q.k*4)),q.z*(1-.45*v),clamp(u/.12)*clamp((1-u)/.1)*.95);}
    flights.length=n;
  }
  function reset(){while(pages.length)drop(pages.pop());pops.length=0;sums.length=0;flights.length=0;seg=-1;}
  /* view:{part,scale,lite}. dt 는 멈춤·일시정지 때 0 */
  function draw(c,s,view,dt){
    clock+=dt;var INK=INKS[view.part]||INKS[0],g=s.glyph,i,k,q,p,tips=[];if(!G)return;load();
    if(g&&g.seg>=0&&g.seg!==seg&&g.squads.length&&s.stage==='wave'&&g.seg===s.seg)open(s,view);
    if(g&&g.seg===seg)for(i=0;i<g.squads.length;i++){
      q=g.squads[i];if(!q.state)continue;p=null;for(k=0;k<pages.length;k++)if(pages[k].seg===seg&&pages[k].c===q.c)p=pages[k];if(!p||p.gone>=0)continue;
      var T=G.table(q.ch,q.k),len=T.to-T.from,m=p.strokes[i]||(p.strokes[i]={ink:0,won:0,from:0,at:-1,seed:q.k*11+q.ch.charCodeAt(0)%97});
      // 본: 쓰일 글자를 아주 옅게 먼저 비춰 준다(습자의 본). 무엇을 쓰는지, 다음 획이 어디로 오는지 보인다
      if(!p.guide&&!view.lite){p.guide=sheet(p.k);p.todo=[];for(k=0;k<g.squads.length;k++)if(g.squads[k].c===q.c)p.todo.push(k);}
      if(p.todo&&p.todo.length&&p.told!==clock){p.told=clock;k=p.todo.shift();var N=G.table(g.squads[k].ch,g.squads[k].k);lay(p.guide,N,0,N.to-N.from,strip('dry',k,INK,INK,N),k*5+2,true,INK);for(k=0;k<=8;k++){G.at(N,N.from+(N.to-N.from)*k/8,P);soil(p,P.x,P.y,60);}} // 한 프레임에 한 획씩만 그어 멈칫하지 않게
      // 글자가 둘인 구간: 둘째 글자의 첫 획이 시작되면 앞 글자는 물러난다
      if(q.c>0&&q.n)for(k=0;k<pages.length;k++)if(pages[k].seg===seg&&pages[k].c<q.c&&pages[k].bloom<0&&pages[k].gone<0&&g.chars[pages[k].c].done)pages[k].gone=clock;
      var to=q.state===3&&!q.n?len:Math.max(0,Math.min(len,q.lead-T.from));
      if(to>m.ink+.5){if(!p.ink)p.ink=sheet(p.k);if(q.state===3&&!q.n)to=Math.min(to,m.ink+9);lay(p.ink,T,Math.max(0,m.ink-1.2),to,strip('dry',m.seed,INK,INK,T),m.seed,false,INK);smear(p,T,m.ink-2,to);m.ink=to;}
      if(q.state===1&&to>3&&to<len-2)tips.push({T:T,d:to,tex:strip('tip',m.seed&1,INK,INK),a:.36});
      var C=g.chars[q.c],full=C.done===2;
      if(q.state===2||full&&!q.n){ // 일필: 물감 붓이 단숨에. 글자를 다 채우면 처음부터 놓여 있던 먹 획까지 함께 물든다(잿빛 획이 남은 채 끝나지 않게)
        var tone=tint(view.part),A=tone[i%2],B=tone[1-i%2];
        if(m.at<0){m.at=clock;m.dur=q.n?.16+len/1500:.14+len/2200;if(q.pay&&!(full&&q.tick===C.tick)&&sums.length<8)sums.push({x:q.x,y:q.y,v:q.pay,t:-m.dur*.6,big:false});}
        var e=ease((clock-m.at)/m.dur)*len;if(e>m.won+.5||m.won===0&&dt>0){if(!p.won)p.won=sheet(p.k);lay(p.won,T,Math.max(0,m.won-1.2),Math.max(e,1),strip('wet',m.seed,A,B,T),m.seed,true,css(rgb(A),.94));smear(p,T,m.won-2,e);
          for(var z=Math.floor(m.won/54)+1;z*54<=e;z++){G.at(T,T.from+z*54,P);pop(P.x+(noise(z+i)-.5)*10,P.y+(noise(z*3+i)-.5)*10,20+noise(z*7+i)*15,0);}
          m.won=e;}
        if(e<len-2)tips.push({T:T,d:Math.max(4,e),tex:strip('tip',m.seed&1,B,A),a:.9});
      }
      if(full&&p.bloom<0){var ripe=true;for(k=0;k<g.squads.length;k++)if(g.squads[k].c===q.c){var o1=p.strokes[k],T1=G.table(g.squads[k].ch,g.squads[k].k);if(!o1||o1.won<T1.to-T1.from-1.5)ripe=false;}
        if(ripe){p.bloom=clock;view.bang=true;for(k=0;k<sums.length;k++)sums[k].t=Math.max(sums[k].t,.55);if(sums.length<8)sums.push({x:G.BOX.x,y:p.box[3]+24,v:5000+(g.last||0),t:-.06,big:true});
          for(k=0;k<g.squads.length;k++){var b=g.squads[k];if(b.c!==q.c)continue;var N1=G.table(b.ch,b.k);[0,.5,1].forEach(function(u,h){G.at(N1,N1.from+(N1.to-N1.from)*u,P);pop(P.x,P.y,h===1?34:27,.16+.05*k+.06*h);});if(view.goal&&!view.lite)for(var f1=0;f1<6;f1++){G.at(N1,N1.from+(N1.to-N1.from)*(f1+.5)/6,P);fly(P.x,P.y,view.goal,.72+.035*f1+.05*k,k*6+f1);}}}}
      // 놓친 획이 있는 글자: 물든 획만 꽃잎으로 흩어지고 먹은 배경에 스며든다
      if(C.done===1&&p.over===undefined)p.over=clock;
      if(p.over!==undefined&&p.gone<0&&clock-p.over>.9){p.gone=clock;for(k=0;k<g.squads.length;k++)if(g.squads[k].c===q.c&&g.squads[k].state===2){var N2=G.table(g.squads[k].ch,g.squads[k].k);G.at(N2,(N2.from+N2.to)/2,P);pop(P.x,P.y,24,.04*k);}}
    }
    if(s.stage!=='wave')for(i=0;i<pages.length;i++)if(pages[i].gone<0&&pages[i].bloom<0)pages[i].gone=clock;
    raw(1);var n=0;
    if(!view.lite)for(i=0;i<pages.length;i++){p=pages[i];if(!(p.bloom>=0))continue;var w=clock-p.bloom,wz=150+190*ease(w/.5)+46*w,cx=(p.box[0]+p.box[2])/2,cy=(p.box[1]+p.box[3])/2;if(w<1.55){c.globalAlpha=.8*clamp(w/.05)*clamp((1.5-w)/.95);c.save();c.translate(cx,cy);c.rotate(p.c*1.3+.16*w);c.drawImage(puddle(view.part),-wz*.5,-wz*.5,wz,wz);c.restore();}}
    if(!view.lite)for(i=0;i<pages.length;i++){p=pages[i];if(!(p.bloom>=0))continue;var y1=clock-p.bloom;if(y1>.62)continue;var z1=(.62+.72*ease(y1/.2)+.16*y1)*360,x1=(p.box[0]+p.box[2])/2,h1=(p.box[1]+p.box[3])/2;c.globalAlpha=clamp(y1/.03)*clamp((.62-y1)/.36);c.drawImage(splash(view.part),x1-z1*.5,h1-z1*.5,z1,z1);}
    for(i=0;i<pages.length;i++){
      p=pages[i];var a=1,sc=1,lift=0,lit=0;
      if(p.bloom>=0){var t=clock-p.bloom;if(t>1.55){drop(p);continue;}lit=t<.06?t/.06:clamp(1-(t-.4)/.4);a=clamp((1.55-t)/.85);sc=t<.14?1.26-.26*ease(t/.14):1+.1*Math.pow(clamp((t-.7)/.85),1.4);} // 도장처럼 한 번 쿵 찍혀 온 글자가 물든 채 머물다가, 커지며 풀린다
      else if(p.gone>=0){var f=clock-p.gone;if(f>1.1){drop(p);continue;}a=1-f/1.1;}
      pages[n++]=p;c.save();if(sc!==1){c.translate(G.BOX.x,G.BOX.y+118);c.scale(sc,sc);c.translate(-G.BOX.x,-G.BOX.y-118-lift);}
      blend(p);if(p.mix){c.globalAlpha=a*clamp((clock-p.born)/.7);if(p.over!==undefined&&p.gone>=0&&!view.lite)run(c,p,p.mix,(clock-p.gone)/1.1);else show(c,p,p.mix);if(lit>0&&p.won){c.globalAlpha=lit*.8*a;show(c,p,p.won);}}
      c.restore();
    }
    pages.length=n;for(i=0;i<tips.length;i++)head(c,tips[i].T,tips[i].d,tips[i].tex,tips[i].a);c.globalAlpha=1;c.globalCompositeOperation='source-over';
    var H=hue(),l=pops;n=0;if(H&&H.ready&&H.ready()&&H.stamp)for(i=0;i<l.length;i++){q=l[i];q.t+=dt;if(q.t<0){l[n++]=q;continue;}if(q.t>1.15)continue;var o=ease(q.t/.22);H.stamp(c,view.part,q.x,q.y+q.t*5,q.x*.7+q.t*.5,q.z*(.3+.75*o-.05*clamp(q.t*4-1)),clamp((1.15-q.t)/.45));l[n++]=q;}
    l.length=n;if(flights.length&&H&&H.petal&&H.ready&&H.ready())drawFlights(c,H,view.part,dt);c.globalAlpha=1;raw(-1);
  }
  /* 얻은 점수: 획이 끝난 자리에서 붓글씨로 떠오른다. 몹과 탄 위(탄에 가려 완성 점수가 읽히지 않았다, 1-2 27차 심사 연출). 글자는 판 윗부분에만 서고 1초 안에 사라진다 */
  function scores(c,dt){
    if(!sums.length)return;var i,q,n=0;c.save();raw(1);
    if(sums.length){c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';for(i=0;i<sums.length;i++){q=sums[i];q.t+=dt;if(q.t<0){sums[n++]=q;continue;}var life=q.big?1.2:.8;if(q.t>life)continue;
      c.save();c.globalAlpha=clamp(q.t/.08)*clamp((life-q.t)/.3);c.translate(Math.max(48,Math.min(W-48,q.x)),Math.max(74,Math.min(470,q.y))-q.t*20);var z1=1+.5*Math.pow(1-clamp(q.t/.16),2);c.scale(z1,z1);c.font='800 '+(q.big?24:16)+'px "HapilSerif","Noto Serif KR","Nanum Myeongjo",serif';
      var txt='+'+String(q.v).replace(/\B(?=(\d{3})+$)/g,',');c.lineWidth=q.big?5:4;c.strokeStyle='rgba(251,246,232,.95)';c.strokeText(txt,0,0);c.fillStyle='#2a211c';c.fillText(txt,0,0);c.restore();sums[n++]=q;}
      sums.length=n;}
    raw(-1);c.restore();
  }
  /* 글자가 막 피어난 순간(0~1). 이 동안은 다른 예고와 점수 글이 물러나 글자만 남는다(1-2 24차 심사 연출·카메라) */
  function hush(){var v=0,i,t;for(i=0;i<pages.length;i++)if(pages[i].bloom>=0){t=clock-pages[i].bloom;v=Math.max(v,clamp(t/.05)*clamp((1.2-t)/.35));}return v;}
  global.HapilInkGlyph={hush:hush,load:load,nib:function(i){return strip('tip',i&1,INK,INK);},scribe:scribe,draw:draw,scores:scores,reset:reset,pages:pages,pops:pops};
})(typeof window!=='undefined'?window:globalThis);
