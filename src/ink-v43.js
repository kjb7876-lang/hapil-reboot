/* 수묵화풍(코드만, 새 그림 없음). 기본으로 켜진다. 주소에 ?ink=0 을 붙이면 꺼지고 옛 화풍으로 돈다. 기준: docs/v43/ink-style.md
 * 방식: 게임 코드는 그대로 두고 캔버스 그리기 길목에서 바꾼다.
 *  1) 코드로 칠하는 색(탄·광선·문양·글자): 밝기를 뒤집고 채도를 낮춰 한지 위 먹·광물 안료 색으로.
 *  2) 더하기 합성(빛 번짐) → 곱하기(먹이 겹칠수록 짙어짐).
 *  3) 그림 파일: 인물·몹은 담채(옅은 색 먹그림)로, 배경은 한지 위 먹 번짐 + 윤곽 붓선으로 한 번만 굽는다.
 *  4) 프레임 끝에 한지 결·가장자리 먹 번짐을 덮는다. */
(function(global){'use strict';
  var on=!/[?&]ink=0(&|$)/.test(global.location&&global.location.search||'');
  var monoQ=/[?&]mono=([012])(&|$)/.exec(global.location&&global.location.search||''),mono=monoQ?+monoQ[1]:2; // 기본 2 = 먹 농담에 돕는 색(하트·판정점·예고)만 인주색(사용자 11-16, 적 탄은 먹). ?mono=1 완전 흑백, ?mono=0 예전 담채
  global.HapilInk={on:on,mono:on?mono:0};
  if(!on||!global.CanvasRenderingContext2D)return;
  document.documentElement.classList.add('ink');

  var PAPER=[242,233,214],INK=[30,26,24];
  var seed=20261115;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;} // 화면 난수와 섞이지 않는 제 난수
  var hold=0; // >0 이면 색을 바꾸지 않는다(이 파일이 직접 그릴 때)
  var slow=false,still=false;global.HapilInk.setLite=function(v){slow=!!v;};
  global.HapilInk.still=function(v){still=!!v;}; // 앱이 이번 프레임을 다시 그리지 않을 때: 한지 결을 또 곱하면 화면이 점점 어두워진다 // 느린 기기(앱의 가벼운 화면): 한지 결 덧입히기·갈필을 뺀다
  global.HapilInk.release=function(){hold=0;}; // 그리다 오류가 나 짝이 어긋났을 때 되돌린다
  global.HapilInk.raw=function(d){hold=Math.max(0,hold+d);}; // 바닥 바위처럼 원래 짙은 색 그대로 둘 그림을 감쌀 때

  /* ── 색 바꾸기 ── */
  var NAMED={white:[255,255,255,1],black:[0,0,0,1],transparent:[0,0,0,0],red:[255,0,0,1]};
  function parse(v){
    var m;v=v.trim().toLowerCase();
    if(v.charAt(0)==='#'){var h=v.slice(1);if(h.length===3||h.length===4)h=h.replace(/./g,'$&$&');if(h.length!==6&&h.length!==8)return null;var n=parseInt(h.slice(0,6),16);if(n!==n)return null;
      return [n>>16&255,n>>8&255,n&255,h.length===8?parseInt(h.slice(6),16)/255:1];}
    if((m=/^rgba?\(([^)]+)\)$/.exec(v))){var p=m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);if(p.length<3)return null;return [p[0],p[1],p[2],p.length>3?p[3]:1];}
    return NAMED[v]||null;
  }
  function deepen(k){return mono&&k[0]-k[2]<40?[Math.round(k[0]*.42+INK[0]*.58),Math.round(k[1]*.42+INK[1]*.58),Math.round(k[2]*.42+INK[2]*.58)]:k;} // 12-06 심사(색채·UX: 회색 탄이 배경 선화에 묻힌다) 42%→58% 먹 // 먹 화면의 탄은 잿빛 몹·배경보다 한 단계 짙게
  function toInk(r,g,b,al){ // 밝은 색 → 짙은 먹/안료, 어두운 색 → 한지
    var mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,l=(mx+mn)/2,d=mx-mn,s=d?d/(1-Math.abs(2*l-1)):0,h=0;
    if(d){if(mx===r/255)h=((g-b)/255/d)%6;else if(mx===g/255)h=(b-r)/255/d+2;else h=(r-g)/255/d+4;h*=60;}
    var l2=.11+.82*(1-l),s2=Math.min(1,s)*.5*(l>.9?.4:1); // 거의 흰 색은 그냥 먹
    if(s>.25&&h>28&&h<75){l2=Math.min(l2,.3);s2=Math.max(s2,.6);} // 황토는 한지와 붙지 않게 짙고 진하게
    if(mono){var hn=((h%360)+360)%360;if(mono===2&&s>.3&&(hn<20||hn>330)&&!(al<.5))l2=Math.min(l2,.18);s2=0;} // 붉던 적 탄은 가장 짙은 먹("가장 검은 것 = 위험", 심사 1차), 옅은 붉은 빛은 그대로 옅게. // 흑백: 색을 빼고 먹 농담만. 붉은 탄·광선·보스 공격도 먹이다(사용자 11-16). 인주색은 아래 FIXED 의 돕는 색(하트·판정점·예고)에만
    var c=(1-Math.abs(2*l2-1))*s2,x=c*(1-Math.abs((h/60)%2-1)),m=l2-c/2,R=0,G=0,B=0;h=((h%360)+360)%360;
    if(h<60){R=c;G=x;}else if(h<120){R=x;G=c;}else if(h<180){G=c;B=x;}else if(h<240){G=x;B=c;}else if(h<300){R=x;B=c;}else{R=c;B=x;}
    // 한지·먹의 따뜻한 기운을 살짝 섞는다
    var t=l2,wr=INK[0]+(PAPER[0]-INK[0])*t,wg=INK[1]+(PAPER[1]-INK[1])*t,wb=INK[2]+(PAPER[2]-INK[2])*t;
    return [Math.round((R+m)*255*.82+wr*.18),Math.round((G+m)*255*.82+wg*.18),Math.round((B+m)*255*.82+wb*.18)];
  }
  /* 뜻이 정해진 색: 영웅 자리 고리 = 그리지 않음(사용자 11-15), 판정점 = 가라앉힌 인주 테 + 먹 점(튀지 않게), 영웅 탄 = 담묵(적 탄 안료 색과 겹치지 않게) */
  var FIXED={'#7ff3ff':'rgba(30,26,24,0)','#ff2a4a':'rgba(150,56,44,.8)','#fa800a':'rgba(44,40,42,1)','#fa800a00':'rgba(44,40,42,0)','#c9406e':'rgba(198,46,36,1)','#f7b6cc':'rgba(240,170,150,1)','#f2c46d':'rgba(30,26,24,1)'};
  /* 인주색은 돕는 색(사용자 11-16 "언주색은 하트나 아래예고처럼 … 플레이어에게 도움을 주는 그런상황"): 하트·영웅 판정점·예고(광선 예고선 #c9406e, 아래에서 솟기 전·바닥 경고 #c2362a)만 */
  if(mono===2){FIXED['#c2362a']='rgba(194,54,42,1)';FIXED['rgba(255,90,60,.35)']='rgba(194,54,42,.35)';FIXED['rgba(255,90,60,0)']='rgba(194,54,42,0)';}
  if(mono===2){FIXED['#e0a52c']='rgba(160,34,28,1)';FIXED['#fff0c0']='rgba(236,160,140,1)';FIXED['#8a5a12']='rgba(30,26,24,1)';} // 큰 하트도 인주색(조금 더 짙게)
  if(mono===1){FIXED['#c9406e']='rgba(52,46,44,1)';FIXED['#f7b6cc']='rgba(156,148,140,1)';}
  var memo={},memoN=0,VEIL=/^rgba\(5,5,14,\.(56|68)\)$/;
  function remap(v){
    if(hold||typeof v!=='string')return v;
    var hit=memo[v];if(hit!==undefined)return hit;
    if(VEIL.test(v)){memo[v]='rgba(242,233,214,.16)';return memo[v];}
    if(FIXED[v]){memo[v]=FIXED[v];return memo[v];} // 배경을 어둡게 누르던 막: 한지에서는 옅게만
    var p=parse(v),out=v;if(p){var k=toInk(p[0],p[1],p[2],p[3]);out='rgba('+k[0]+','+k[1]+','+k[2]+','+(Math.round(p[3]*1000)/1000)+')';}
    if(memoN++>4000){memo={};memoN=0;}memo[v]=out;return out;
  }
  var proto=global.CanvasRenderingContext2D.prototype;
  ['fillStyle','strokeStyle','shadowColor'].forEach(function(name){
    var d=Object.getOwnPropertyDescriptor(proto,name);if(!d||!d.set)return;
    Object.defineProperty(proto,name,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,remap(v));}});
  });
  (function(){var d=Object.getOwnPropertyDescriptor(proto,'globalCompositeOperation');if(!d||!d.set)return;
    Object.defineProperty(proto,'globalCompositeOperation',{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,!hold&&(v==='lighter'||v==='screen')?'multiply':v);}});})();
  if(global.CanvasGradient){var stop=global.CanvasGradient.prototype.addColorStop;global.CanvasGradient.prototype.addColorStop=function(o,c){return stop.call(this,o,remap(c));};}


  /* ── 굵은 선(광선·문양·고리)은 붓 획으로: 같은 길을 한지색 가는 점선으로 한 번 더 그어 갈필(마른 붓 자국)을 낸다 ── */
  var rawStroke=proto.stroke,inBrush=false;
  proto.stroke=function(){
    rawStroke.apply(this,arguments);
    if(hold||inBrush||slow||arguments.length||this.lineWidth<2.6)return;
    var dash=this.getLineDash();if(dash&&dash.length)return;
    inBrush=true;hold++;var lw=this.lineWidth,ss=this.strokeStyle,ga=this.globalAlpha,op=this.globalCompositeOperation,cap=this.lineCap;
    try{this.globalCompositeOperation='source-over';this.strokeStyle='rgba(242,233,214,.55)';this.lineCap='butt';this.lineWidth=Math.max(.6,lw*.2);this.setLineDash([lw*5,lw*2.4,lw*1.6,lw*3.2]);this.lineDashOffset=lw*1.7;rawStroke.call(this);
      this.lineWidth=Math.max(.5,lw*.12);this.setLineDash([lw*2.2,lw*6]);this.lineDashOffset=-lw*2.3;this.translate(lw*.28,lw*.28);rawStroke.call(this);this.translate(-lw*.28,-lw*.28);}catch(e){}
    this.setLineDash([]);this.lineDashOffset=0;this.lineWidth=lw;this.strokeStyle=ss;this.globalAlpha=ga;this.globalCompositeOperation=op;this.lineCap=cap;hold--;inBrush=false;
  };

  /* ── 그림 파일 굽기 ── */
  function canvasOf(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  var rawDraw=proto.drawImage;
  /* 인물·몹·소품: 담채. 색은 조금만 남기고 먹 농담으로, 바깥 윤곽에는 붓선을 두른다. 영웅은 색을 더 빼 먹그림에 가깝게. */
  function spritePx(p,w,h,hero,mob){ // 담채 굽기의 픽셀 계산(워커에서도 같은 글로 돈다: 바깥 이름은 mono·INK·PAPER만 쓴다)
    var i,x,y,v,r,gg,b,keep=mono?0:hero?.12:.14,n=w*h,A=new Uint8Array(n);
    for(i=0;i<n;i++)A[i]=p[i*4+3];
    /* 잡몹(12-31 심사 다섯 명 "먹 얼룩으로 보인다"): 원화가 어두운 몹은 위 곡선에서 통째로 먹이 됐다. 한 장마다 가장 어두운 곳·가운데·밝은 곳을 재서 농담을 고르게 펴고, 잔선은 한 번 문질러 면으로 묶는다. */
    var tone=null;if(mob){var Y=new Float32Array(n),M=new Float32Array(n),Q=new Float32Array(n),R=new Float32Array(n),T=new Float32Array(n),hs=new Uint32Array(256),tot=0,ac=0,lo=-1,mi=-1,hi=255,rd=Math.max(1,Math.round(h/75)),ps,sa,sb;
      for(i=0;i<n;i++){M[i]=R[i]=A[i]>40?1:0;Y[i]=Q[i]=M[i]*(p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114);}
      for(ps=0;ps<2;ps++){for(y=0;y<h;y++){sa=sb=0;for(x=-rd;x<w;x++){if(x+rd<w){sa+=Q[y*w+x+rd];sb+=R[y*w+x+rd];}if(x-rd-1>=0){sa-=Q[y*w+x-rd-1];sb-=R[y*w+x-rd-1];}if(x>=0){T[y*w+x]=sa;M[y*w+x]=sb;}}}
        for(x=0;x<w;x++){sa=sb=0;for(y=-rd;y<h;y++){if(y+rd<h){sa+=T[(y+rd)*w+x];sb+=M[(y+rd)*w+x];}if(y-rd-1>=0){sa-=T[(y-rd-1)*w+x];sb-=M[(y-rd-1)*w+x];}if(y>=0){Q[y*w+x]=sa;R[y*w+x]=sb;}}}
        for(i=0;i<n;i++){Q[i]=R[i]>.5&&A[i]>40?Q[i]/R[i]:0;R[i]=A[i]>40?1:0;}}
      for(i=0;i<n;i++)if(A[i]>110){hs[Math.max(0,Math.min(255,Q[i]|0))]++;tot++;}
      for(i=0;i<256;i++){ac+=hs[i];if(lo<0&&ac>=tot*.06)lo=i;if(mi<0&&ac>=tot*.5)mi=i;if(ac<=tot*.97)hi=i;}
      var span=Math.max(26,hi-lo),gm=Math.max(.35,Math.min(1.6,Math.log(.28)/Math.log(Math.max(.05,Math.min(.95,(mi-lo)/span)))));
      tone=function(at){var u=Math.pow(Math.max(0,Math.min(1,(Q[at]-lo)/span)),gm)*4,f=Math.floor(u),z=Math.max(0,Math.min(1,(u-f-.25)*2));return Math.max(0,Math.min(.97,(f+z)/4*.87+(Y[at]-Q[at])/span*.4));};}
    /* 보스도 원화가 어두우면 아래 곡선에서 몸 안쪽이 통째로 먹이 됐다(1-2): 시트마다 살의 밝기를 재서, 어두운 그림만 그만큼 들어 올린 뒤 먹을 나눈다. 밝은 그림은 그대로다 */
    var up=1;if(!mob&&!hero){var hb=new Uint32Array(256),hn=0,hc=0;for(i=0;i<n;i++)if(A[i]>110){hb[Math.min(255,(p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114)|0)]++;hn++;}for(i=0;i<256&&hc<hn*.7;i++)hc+=hb[i];if(hn)up=Math.max(.7,Math.min(1,Math.log(.38)/Math.log(Math.max(.04,Math.min(.95,i/255)))));}
    for(i=0;i<p.length;i+=4){if(!p[i+3])continue;r=p[i];gg=p[i+1];b=p[i+2];y=r*.299+gg*.587+b*.114;
      v=y/255;if(tone)v=tone(i>>2);else{if(up<1)v=Math.pow(v,up);v=v<.5?2*v*v:1-2*(1-v)*(1-v);v=Math.pow(v,hero?1.05:.78);if(!hero&&v<.34)v=.34*Math.pow(v/.34,2.1);/* 어두운 쪽만 한 번 더 눌러 먹을 가라앉힌다: 살은 읽히는데 가장 짙은 곳까지 떠서 몸이 잿빛이었다(1-2 23차 심사 조명) */var qb=v*5,qf=Math.floor(qb),qr=qb-qf;qr=qr<.25?0:qr>.75?1:(qr-.25)*2;v=(qf+qr)/5;} // 농담을 다섯 단으로 묶는다(붓으로 겹쳐 칠한 면)
      if(!tone&&v>.72){k=Math.imul(i>>2^i>>13,2654435761);k=Math.imul(k^k>>>15,1597334677);if((k^k>>>14)>>>0<429496730)v=1;} // 밝은 면의 비백(마른 붓이 남긴 흰 자리). 규칙적인 점 격자로 보이지 않게 섞는다
      var ir=INK[0]+(PAPER[0]-INK[0])*v,ig=INK[1]+(PAPER[1]-INK[1])*v,ib=INK[2]+(PAPER[2]-INK[2])*v,lift=y?v*255/y:1;
      p[i]=Math.min(255,ir*(1-keep)+r*lift*keep);p[i+1]=Math.min(255,ig*(1-keep)+gg*lift*keep);p[i+2]=Math.min(255,ib*(1-keep)+b*lift*keep);}
    // 윤곽 붓선: 투명한 곳과 맞닿은 살을 먹으로 누른다(굵기는 그림 크기에 맞춘다)
    var t=mob?Math.max(2,Math.round(h/64)):Math.max(1,Math.round(Math.min(w,h)/(hero?150:170))),o,k,q,edge;
    for(y=0;y<h;y++)for(x=0;x<w;x++){o=y*w+x;if(A[o]<110)continue;edge=0;
      for(k=1;k<=t&&!edge;k++){if(x-k<0||x+k>=w||y-k<0||y+k>=h||A[o-k]<50||A[o+k]<50||A[o-k*w]<50||A[o+k*w]<50)edge=1-(k-1)/t;}
      if(edge){q=o*4;k=.88*edge;p[q]=p[q]*(1-k)+INK[0]*k;p[q+1]=p[q+1]*(1-k)+INK[1]*k;p[q+2]=p[q+2]*(1-k)+INK[2]*k;}}
  }
  /* 잡몹 그림인가: 이름표는 앱이 알려 준다(HapilInk.mobArt=[…]) */
  function isMob(img){var m=/\/arcade-v43\/([^\/@?]+)(?:@[^\/]*)?\.webp/.exec(img.src),L=global.HapilInk.mobArt;return !!(mono&&m&&L&&L.indexOf(m[1])>=0);}
  function washSprite(img,f){
    f=f||1;var w=Math.max(1,Math.round(img.naturalWidth*f)),h=Math.max(1,Math.round(img.naturalHeight*f)),c=canvasOf(w,h),g=c.getContext('2d',{willReadFrequently:true});rawDraw.call(g,img,0,0,w,h);
    var data;try{data=g.getImageData(0,0,w,h);}catch(e){return img;}
    spritePx(data.data,w,h,/gunner/.test(img.src),isMob(img));
    g.putImageData(data,0,0);return c;
  }
  /* 배경: 한지 위 채색 수묵(12-24). 가운데 통로는 비우고(탄이 읽힌다) 양옆으로 갈수록 농묵·담채가 깊어진다. 위아래는 이어진다.
     예전 굽기는 모든 장소가 같은 잿빛 연필 선화로 보였다: 이제 원화의 자리마다 색(넓은 번짐)을 담채로 남기고, 먹의 짙은 단계를 끝까지 쓴다. */
  function paperPx(p,w,h,seed){ // 배경 한지 번짐의 픽셀 계산(워커에서도 같은 글로 돈다)
    var rnd=function(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    var n=w*h,L=new Float32Array(n),T=new Float32Array(n),hist=new Uint32Array(256),i,x,y,k,ml=0,u=Math.max(1,w/480);
    for(i=0;i<n;i++){L[i]=p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114;ml+=L[i];}ml/=n;
    // 양옆 농묵의 안쪽 가장자리: 곧은 띠로 보이지 않게 위아래로 이어지는 물결로 들쭉날쭉하게(왼쪽·오른쪽 따로)
    var EL=new Float32Array(h),ER=new Float32Array(h),f=[];for(i=0;i<8;i++)f.push(rnd()*6.283);
    for(y=0;y<h;y++){var a=y/h*6.2832;EL[y]=Math.sin(a*2+f[0])*.10+Math.sin(a*5+f[1])*.06+Math.sin(a*11+f[2])*.035+Math.sin(a*23+f[3])*.018;ER[y]=Math.sin(a*2+f[4])*.10+Math.sin(a*5+f[5])*.06+Math.sin(a*11+f[6])*.035+Math.sin(a*23+f[7])*.018;}
    if(ml>165){ // 이미 한지에 그린 밝은 그림(검은장미 성채 bg-p8-r2): 종이 색만 맞추고 붓 자국을 짙게 살린다
      for(i=0;i<n;i++)hist[Math.min(255,L[i]|0)]++;for(k=255,i=0;k>0&&i<n*.3;k--)i+=hist[k];
      var pr=0,pg=0,pb=0,pc=0;for(i=0;i<n;i+=5)if(L[i]>=k){pr+=p[i*4];pg+=p[i*4+1];pb+=p[i*4+2];pc++;}pc=pc||1;pr/=pc;pg/=pc;pb/=pc;
      for(y=0;y<h;y++)for(x=0;x<w;x++){i=(y*w+x)*4;var sd=Math.abs(x/w-.5)*2,dp=Math.max(0,Math.min(1,(sd-.6-(x<w/2?EL[y]:ER[y]))/.42)),mul=1-.2*dp*dp+(rnd()-.5)*.02;
        p[i]=PAPER[0]*Math.pow(Math.min(1,p[i]/pr),2.1)*mul;p[i+1]=PAPER[1]*Math.pow(Math.min(1,p[i+1]/pg),2.1)*mul;p[i+2]=PAPER[2]*Math.pow(Math.min(1,p[i+2]/pb),2)*mul;p[i+3]=255;}
      return;
    }
    // 번짐: 가로·세로 상자 흐림(세로는 위아래를 감아 이음매를 지킨다)
    function blur(src,dst,rad){var acc,k;for(y=0;y<h;y++){acc=0;for(k=-rad;k<=rad;k++)acc+=src[y*w+Math.min(w-1,Math.max(0,k))];for(x=0;x<w;x++){T[y*w+x]=acc/(rad*2+1);acc+=src[y*w+Math.min(w-1,x+rad+1)]-src[y*w+Math.max(0,x-rad)];}}
      for(x=0;x<w;x++){acc=0;for(k=-rad;k<=rad;k++)acc+=T[((k+h)%h)*w+x];for(y=0;y<h;y++){dst[y*w+x]=acc/(rad*2+1);acc+=T[((y+rad+1)%h)*w+x]-T[((y-rad+h)%h)*w+x];}}}
    var D=new Float32Array(n),W6=new Float32Array(n);
    /* 몰골(沒骨) 굽기(1-1): 윤곽선을 따서 긋지 않고 면으로 칠한다. 결을 지우되 경계는 남기는 흐림(guided)으로 덩어리를 만들고, 그 농담을 담묵·중묵·농묵 몇 겹으로 나눠 겹친다. 겹의 안쪽 가장자리에만 물이 고인다.
       예전에는 원화의 경계마다 선을 그어 어느 장소든 윤곽선 필터를 씌운 도면처럼 보였다(5차 심사) */
    function guided(src,dst,rad,eps){var m=new Float32Array(n),q=new Float32Array(n),j,v,a0;blur(src,m,rad);for(j=0;j<n;j++)q[j]=src[j]*src[j];blur(q,q,rad);for(j=0;j<n;j++){v=Math.max(0,q[j]-m[j]*m[j]);a0=v/(v+eps);q[j]=a0;m[j]*=1-a0;}blur(q,q,rad);blur(m,m,rad);for(j=0;j<n;j++)dst[j]=q[j]*src[j]+m[j];}
    blur(L,D,1);guided(D,D,Math.round(5*u),70);blur(L,W6,Math.round(9*u));blur(W6,W6,Math.round(9*u));
    var NG=9,NV=16,nz=new Float32Array(NG*NV);for(i=0;i<nz.length;i++)nz[i]=rnd()-.5; // 물이 번지는 얼룩: 겹의 경계를 흔든다(위아래로 이어진다)
    var Q=new Float32Array(n),QB=new Float32Array(n);
    // 넓은 색 기운: 원화를 성긴 칸(가로 30칸)으로 모아 번지게 한 뒤 부드럽게 되읽는다 = 그 자리의 담채. 칸으로 하면 여섯 번 흐리는 것보다 훨씬 빠르다
    var cw=30,ch=Math.max(4,Math.round(h/w*cw)),C=new Float32Array(cw*ch*3),N=new Float32Array(cw*ch),mr=0,mg=0,mb=0,c,q;
    for(y=0;y<h;y+=2)for(x=0;x<w;x+=2){i=(y*w+x)*4;c=Math.min(ch-1,y*ch/h|0)*cw+Math.min(cw-1,x*cw/w|0);C[c*3]+=p[i];C[c*3+1]+=p[i+1];C[c*3+2]+=p[i+2];N[c]++;mr+=p[i];mg+=p[i+1];mb+=p[i+2];}
    for(c=0;c<cw*ch;c++)for(k=0;k<3;k++)C[c*3+k]/=N[c]||1;
    var mM=Math.max(mr,mg,mb)||1;mr/=mM;mg/=mM;mb/=mM;
    for(q=0;q<2;q++){var S=C.slice();for(y=0;y<ch;y++)for(x=0;x<cw;x++)for(k=0;k<3;k++){var sum=0;for(var yy=-1;yy<=1;yy++)for(var xx=-1;xx<=1;xx++)sum+=S[(((y+yy+ch)%ch)*cw+Math.max(0,Math.min(cw-1,x+xx)))*3+k];C[(y*cw+x)*3+k]=sum/9;}}
    // 칸마다 담채 물감: 자리의 색 7 + 그림 전체의 색 3, 밝기는 같게(어둡기는 먹이 맡는다). 인주색(하트·예고)과 다투지 않게 붉은 기운은 흙빛으로 누른다
    for(c=0;c<cw*ch;c++){var m=Math.max(C[c*3],C[c*3+1],C[c*3+2],1),cr=C[c*3]/m*.7+mr*.3,cg=C[c*3+1]/m*.7+mg*.3,cb=C[c*3+2]/m*.7+mb*.3,red=Math.max(0,cr-Math.max(cg,cb)*1.05);cg+=red*.34;cb+=red*.26;C[c*3]=cr;C[c*3+1]=cg;C[c*3+2]=cb;}
    for(i=0;i<n;i++)hist[Math.min(255,D[i]|0)]++;
    var rank=new Float32Array(256),acc=0;for(i=0;i<256;i++){acc+=hist[i];rank[i]=acc/n;}
    function rankAt(v){v-=.5;var j=v<0?0:v>254?254:v|0;v=Math.max(0,v-j);return rank[j]+(rank[j+1]-rank[j])*(v>1?1:v);} // 밝기 사이를 이어 읽는다: 어두운 원화에서는 한 칸 차이가 농담 한 겹이라 면이 계단으로 깨졌다(1-2 26차 심사)
    function wash1(v,at,soft){v=(v-at)/soft+.5;return v<=0?0:v>=1?1:v*v*(3-2*v);}
    for(y=0;y<h;y++){var ny=y/h*NV,n0=ny|0,nf=ny-n0;nf=nf*nf*(3-2*nf);
      for(x=0;x<w;x++){i=y*w+x;var nx=x/w*(NG-1),m0=nx|0,mf=nx-m0,m1=Math.min(NG-1,m0+1);mf=mf*mf*(3-2*mf);var na=(n0%NV)*NG,nb=((n0+1)%NV)*NG,wv=(nz[na+m0]*(1-mf)+nz[na+m1]*mf)*(1-nf)+(nz[nb+m0]*(1-mf)+nz[nb+m1]*mf)*nf;
        var v=1-(rankAt(D[i])*.62+rankAt(W6[i])*.38)+wv*.16;
        Q[i]=.24*wash1(v,.34,.2)+.26*wash1(v,.55,.12)+.27*wash1(v,.74,.09)+.23*wash1(v,.9,.07);}}
    blur(Q,QB,Math.round(3*u));var QS=new Float32Array(n);blur(QB,QS,Math.round(8*u)); // 가운데 길에서는 겹의 계단을 풀어 쓴다: 물 고인 테가 등고선 지도처럼 보였다(1-2 17차 심사 공간)
    /* 바닥 결이 옅은 원화는 가운데 길의 선을 그만큼 더 눌러 긋는다(1-2 18차 심사 공간: 스테이지마다 바닥이 있다가 없다가 했다). 결이 이미 많은 그림은 그대로 둔다 */
    var thinSum=0,thinN=0;for(y=0;y<h;y+=3)for(x=Math.round(w*.3);x<w*.7;x+=3){i=y*w+x;thinSum+=Math.max(0,(D[i]-L[i])/(D[i]+22));thinN++;}var press=.62*Math.max(1,Math.min(2.4,.042/Math.max(.001,thinSum/Math.max(1,thinN))));
    for(y=0;y<h;y++){var gy0=y/h*ch-.5,cy=Math.floor(gy0),fy=gy0-cy,r0=((cy+ch)%ch)*cw,r1=((cy+1+ch)%ch)*cw;
      for(x=0;x<w;x++){i=y*w+x;
        var side=Math.abs(x/w-.5)*2,wob=x<w/2?EL[y]:ER[y],lane=Math.max(0,Math.min(1,(side-.40-wob*.5)/.46));lane=lane*lane*(3-2*lane); // 0 가운데 통로 → 1 양옆
        var deep=Math.max(0,Math.min(1,(side-.62-wob)/.38));deep*=deep; // 맨 가장자리로 갈수록 농묵
        var ink=QS[i]+(Q[i]-QS[i])*(.12+.88*lane),pool=Math.max(0,Q[i]-QB[i]),dry=Math.max(0,(D[i]-L[i])/(D[i]+22)); // pool: 겹 안쪽에 고인 물 · dry: 원화의 잔결은 짙은 곳에서만 옅게
        var tone=1-ink*(.34+.39*lane)-pool*(.06+.78*lane)-dry*(.47*(.35+.65*ink)+press*(1-lane))-.15*deep*(.25+.75*ink);
        tone+=(rnd()-.5)*.018;                        // 먹 입자
        tone=Math.max(.1,Math.min(1,tone));
        var gx0=x/w*cw-.5,cx=Math.floor(gx0),fx=gx0-cx,c0=Math.max(0,cx),c1=Math.min(cw-1,cx+1),w00=(1-fx)*(1-fy),w10=fx*(1-fy),w01=(1-fx)*fy,w11=fx*fy;
        var A0=(r0+c0)*3,A1=(r0+c1)*3,A2=(r1+c0)*3,A3=(r1+c1)*3,kk=.47+.24*lane;
        var ta=1-kk+kk*(C[A0]*w00+C[A1]*w10+C[A2]*w01+C[A3]*w11),tb=1-kk+kk*(C[A0+1]*w00+C[A1+1]*w10+C[A2+1]*w01+C[A3+1]*w11),tc=1-kk+kk*(C[A0+2]*w00+C[A1+2]*w10+C[A2+2]*w01+C[A3+2]*w11);
        var tl=.90/(.2126*ta+.7152*tb+.0722*tc);ta*=tl;tb*=tl;tc*=tl;
        var o=i*4,sh=Math.min(1.05,.30+.95*(1-tone));   // 담채는 짙은 곳에 더 밴다
        p[o]=(INK[0]+(PAPER[0]-INK[0])*tone)*(1-sh*(1-ta));p[o+1]=(INK[1]+(PAPER[1]-INK[1])*tone)*(1-sh*(1-tb));p[o+2]=(INK[2]+(PAPER[2]-INK[2])*tone)*(1-sh*(1-tc));p[o+3]=255;}}
  }
  function paperWide(img){return slow?Math.min(480,img.naturalWidth):720;} // 두 배 화면(휴대폰·PC)에서 1:1 로 찍히는 폭. 가벼운 화면은 원래 폭까지만
  function washPaper(img){
    var w=paperWide(img),h=Math.round(img.naturalHeight*w/img.naturalWidth),c=canvasOf(w,h),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';rawDraw.call(g,img,0,0,w,h);
    var data;try{data=g.getImageData(0,0,w,h);}catch(e){return img;}
    paperPx(data.data,w,h,rnd()*4294967296>>>0);
    g.putImageData(data,0,0);return c;
  }
  /* 보스 레이저·문양 그림(media/arcade-v43-laser): 검은 바탕에 빛만 그린 더하기용 그림(투명도 없음). 인물처럼 구우면 검은 바탕이 먹 네모가 된다
     (보스 이펙트 전수조사 11-15: 스펠마다 보스 위에 먹 네모, 광선은 검은 띠). 밝기를 투명도로 바꾸고 색은 먹·안료로: 바탕은 비고 빛만 먹 번짐으로 남는다. */
  function glowPx(p){ // 광선 그림의 픽셀 계산(워커에서도 같은 글로 돈다)
    var i,a,k;
    for(i=0;i<p.length;i+=4){a=Math.max(p[i],p[i+1],p[i+2]);a=a<14?0:Math.pow(Math.min(1,(a-14)/130),.7); // 심사 1차 6.41: 문양·광선이 옅어 스펠 시작·위협 신호가 약했다
      k=toInk(p[i],p[i+1],p[i+2]);p[i]=k[0];p[i+1]=k[1];p[i+2]=k[2];p[i+3]=Math.round(a*p[i+3]);}
  }
  function washGlow(img,f){
    f=f||1;var w=Math.max(1,Math.round(img.naturalWidth*f)),h=Math.max(1,Math.round(img.naturalHeight*f)),c=canvasOf(w,h),g=c.getContext('2d',{willReadFrequently:true});rawDraw.call(g,img,0,0,w,h);
    var data;try{data=g.getImageData(0,0,w,h);}catch(e){return img;}
    glowPx(data.data);
    g.putImageData(data,0,0);return c;
  }
  /* 보스의 그림 공격 판(media/phase2-*): 192px 칸 하나를 화면 가득 늘려 그린다. 인물처럼 구우면 가장자리가 계단이 되고
     밝은 원화(금빛 날개, 얼음 깃)는 한지처럼 희어져 위험물로 읽히지 않았다(12-24). 여기서는 늘린 크기에서 굽는다:
     윤곽을 둥글게 다듬고, 원화의 밝기 결은 농묵 안쪽의 농담으로만 남기고, 가장자리에 먹을 고이게 하고, 바깥에 한지 테를 두른다. */
  /* 두 걸음으로 굽는다(바깥 이름은 INK·PAPER 만 쓴다. 워커에서도 같은 글로 돈다).
     1) 원본 크기에서 R=다듬은 윤곽, G=넓은 번짐(가장자리·테), B=밝기 결을 만들고 2) 매끄럽게 늘린 뒤 먹으로 옮긴다. */
  function panelMap(p,w,h,cw,ch,lane,calm,join,plain,hold){
    var n=w*h,i,x,y,k,A=new Float32Array(n),B=new Float32Array(n),C=new Float32Array(n),F=new Float32Array(n),V=calm?new Float32Array(n):null,J=join?new Float32Array(n):null,J11=plain?new Float32Array(n):null,L=new Uint8Array(n),T=new Float32Array(Math.max(cw,ch)),hist=new Uint32Array(256),cnt=0,lo=0,hi=255,acc=0;
    for(i=0;i<n;i++){k=p[i*4+3];if(!k)continue;A[i]=k/255;L[i]=p[i*4]*.299+p[i*4+1]*.587+p[i*4+2]*.114;if(k>127){hist[L[i]]++;cnt++;}}
    // 원화가 칼로 자른 듯 끝나는 곳(비워 둔 길 양옆, 칸 맨 위)을 붓 끝처럼 뜯는다. 결은 자리에만 달려 있어 프레임이 넘어가도 떨리지 않는다
    function hair(i,seed){var a=i*.37+seed,b=Math.sin(Math.floor(i/2)*12.9898+seed*78.233)*43758.5453;b-=Math.floor(b);return .34+.33*Math.sin(a)*Math.sin(a*.31+seed)+.5*b*b;}
    function fray(at,dx,len,x0,y0,down){if(!len)return;for(var j=0,m=down?cw:ch;j<m;j++){var q0=down?y0*w+x0+j:(y0+j)*w+at;if(A[q0]<.35)continue;var n0=Math.min(len,Math.round(len*hair(j,down?3:dx>0?1:2)));for(k=0;k<n0;k++)A[q0+k*(down?w:dx)]*=k<n0-1?0:.45;}}
    function cutRow(x0,y0){ // 빈 줄 바로 아래에서 칸 너비의 1/4 넘게 한꺼번에 시작하는 줄 = 원화가 잘린 자리
      for(var r=0,run,m,j,was=0;r<ch*.4;r++){for(j=0,run=0,m=0;j<cw;j++){run=A[(y0+r)*w+x0+j]>.35?run+1:0;if(run>m)m=run;}if(m)return (r===0||!was)&&m>=cw*.25?r:-1;was=m;}return -1;}
    function rise(x0,y0,top){ // 잘린 윗변에서 위로 붓 털이 올라간다. 위에 자리가 없으면(칸 맨 위 = 체력 줄 밑) 영웅이 못 가는 높이까지만 깎는다
      if(top<0)return;if(top<3){fray(0,0,Math.max(0,Math.round(ch*.04)-top),x0,y0+top,true);return;}
      for(var j=0,len=Math.min(top,Math.round(ch*.05));j<cw;j++){var q0=(y0+top)*w+x0+j;if(A[q0]<.35)continue;for(var n0=Math.min(len,Math.round(len*hair(j,3))),k=1;k<=n0;k++){A[q0-k*w]=A[q0]*(k<n0?1:.45);L[q0-k*w]=L[q0];}}}
    for(y=0;y+ch<=h;y+=ch)for(x=0;x+cw<=w;x+=cw){if(cw<w||ch<h)rise(x,y,cutRow(x,y));if(lane){var len=Math.max(3,Math.round(cw*.03));fray(x+Math.floor(cw*lane[0])-1,-1,len,x,y);fray(x+Math.ceil(cw*lane[1]),1,len,x,y);}}
    // 원화의 밝기 폭을 편다. 가장 밝은 결도 한지까지 가지 않아 맞는 그림은 바탕보다 늘 짙다
    for(;lo<185&&acc<cnt*.04;lo++)acc+=hist[lo];for(acc=0;hi>lo+70&&acc<cnt*.03;hi--)acc+=hist[hi];
    function ramp(a,b,v){v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v);}
    function spread(src,dst,r,x0,y0,soft){ // 칸 하나 안에서만 번진다(옆 프레임이 묻지 않는다). soft 면 1:2:1 로 한 번
      var X=x0+cw-1,Y=y0+ch-1,a,d=r*2+1,q,u,v;
      for(y=y0;y<=Y;y++){q=y*w;if(soft){for(x=x0;x<=X;x++){u=src[q+(x>x0?x-1:x)];v=src[q+(x<X?x+1:x)];T[x-x0]=(u+v)*.25+src[q+x]*.5;}}
        else{a=0;for(k=-r;k<=r;k++)a+=src[q+Math.min(X,Math.max(x0,x0+k))];for(x=x0;x<=X;x++){T[x-x0]=a/d;a+=src[q+Math.min(X,x+r+1)]-src[q+Math.max(x0,x-r)];}}
        for(x=x0;x<=X;x++)dst[q+x]=T[x-x0];}
      for(x=x0;x<=X;x++){if(soft){for(y=y0;y<=Y;y++){u=dst[(y>y0?y-1:y)*w+x];v=dst[(y<Y?y+1:y)*w+x];T[y-y0]=(u+v)*.25+dst[y*w+x]*.5;}}
        else{a=0;for(k=-r;k<=r;k++)a+=dst[Math.min(Y,Math.max(y0,y0+k))*w+x];for(y=y0;y<=Y;y++){T[y-y0]=a/d;a+=dst[Math.min(Y,y+r+1)*w+x]-dst[Math.max(y0,y-r)*w+x];}}
        for(y=y0;y<=Y;y++)dst[y*w+x]=T[y-y0];}
    }
    for(var cy=0;cy+ch<=h;cy+=ch)for(var cx=0;cx+cw<=w;cx+=cw){
      spread(A,B,1,cx,cy,true);if(cw<=200)spread(B,B,1,cx,cy,true); // 크게 늘려 쓰는 작은 칸은 두 번 다듬는다
      spread(B,F,2,cx,cy);
      for(y=cy;y<cy+ch;y++)for(x=cx,i=y*w+cx;x<cx+cw;x++,i++)C[i]=ramp(.26,.54,B[i]); // 한지 테는 획의 몸통에만 두른다. 둘레의 옅은 얼룩까지 두르면 네 배로 늘렸을 때 각진 종이 조각이 떠 보였다
      spread(C,C,2,cx,cy);spread(C,C,2,cx,cy);
      if(J){spread(A,J,6,cx,cy);spread(J,J,4,cx,cy);} // 조각들이 모인 자리(넓게 번진 짙기): 틈까지 한 획의 몸으로 본다
    }
    // 글씨가 뭉개져 물결로 보이던 납작한 판(23스테이지 명찰): 판마다 제 왼쪽 위를 기준으로 테두리 한 줄, 줄 꿰는 구멍, 곧은 글줄을 새로 새긴다. 판이 떨어져도 함께 움직인다
    // (1-1: 물결 글줄은 화면 가득 늘어나면 검은 판에 무늬를 찍은 것처럼 보였다)
    if(V)for(var seen=new Uint8Array(n),Q=new Int32Array(n),s0=0;s0<n;s0++)if(!seen[s0]&&C[s0]>.7){
      var qa=0,qb=1,bx=s0%w,by=s0/w|0,ex=bx,ey=by,q1,nb,tw,th,row,col,cut;Q[0]=s0;seen[s0]=1;
      while(qa<qb){q1=Q[qa++];x=q1%w;y=q1/w|0;if(x<bx)bx=x;if(x>ex)ex=x;if(y>ey)ey=y;for(k=0;k<4;k++){nb=k===0?(x%cw?q1-1:-1):k===1?((x+1)%cw?q1+1:-1):k===2?(y%ch?q1-w:-1):((y+1)%ch?q1+w:-1);if(nb>=0&&nb<n&&!seen[nb]&&C[nb]>.7){seen[nb]=1;Q[qb++]=nb;}}}
      tw=ex-bx;th=ey-by;
      for(k=1;k<qb-1;k++){q1=Q[k];x=q1%w-bx;y=(q1/w|0)-by;if(C[q1]<.86)continue;
        cut=Math.min(x,tw-x,y,th-y);                                       // 테두리에서 떨어진 깊이
        if(cut===3)V[q1]=1;                                                // 눌러 새긴 테두리
        else if(cut>5&&y>=7){row=(y-7)%6;col=(y-7)/6|0;                    // 글줄: 두 점 굵기, 줄마다 길이와 끊긴 자리가 다르다
          nb=x-7;if(row<2&&nb>=0&&x<tw-7-(col%3===1?tw*.28:col%3===2?tw*.12:0)&&(nb+col*5)%(col%2?9:14)>1)V[q1]=1;}
      }}
    if(plain){ // 크게 늘리면 뭉개진 글자처럼 보이는 잔무늬(22스테이지 탑의 둥근 창)는 둘레 밝기로 눌러 붓 자국만 남긴다
      for(i=0;i<n;i++)J11[i]=L[i];for(cy=0;cy+ch<=h;cy+=ch)for(cx=0;cx+cw<=w;cx+=cw){spread(J11,J11,5,cx,cy);spread(J11,J11,3,cx,cy);}
      for(i=0;i<n;i++)L[i]=Math.min(L[i],J11[i]+3);}
    for(i=0;i<n;i++){
      var c=C[i],thin=Math.max(0,Math.min(1,(A[i]-F[i]*1.15)*1.7))*ramp(.5,.2,F[i])*.95,v=V?V[i]:(L[i]-lo)/(hi-lo);v=v<0?0:v>1?1:v; // 가는 실은 다듬다 사라지지 않게 원래 진하기로 남긴다
      thin=Math.max(thin,ramp(.2,hold?.42:.5,A[i])*(hold?.9:.75)*(1-(hold?.1:.5)*C[i])); // 몸통에서 떨어진 작은 조각도 맞는 자리면 반드시 보이게 남긴다(안 보이는 판정 1.3%→0.4%)
      p[i*4]=255*Math.max(B[i],thin>.02?.28+.24*(.5-Math.sin(Math.asin(1-2*thin)/3)):0);p[i*4+1]=255*c;p[i*4+2]=255*(V?v:Math.pow(v,1.35));p[i*4+3]=255;
      if(J)p[i*4]=Math.max(p[i*4],255*.27*ramp(.06,.5,J[i])); // 조각 사이에 번진 옅은 먹(몸으로 치는 .28 아래 값에 싣는다. panelInk 의 join)
    }
  }
  /* 12-31 4차 심사: 붓결이 가장자리에 수직으로 서면 톱니처럼 고르게 갈라졌다. 가장자리는 느린 흔들림 위주로, 속의 붓털은 덜 거세게 */
  /* 붓결의 방향(12-25 두 번째 심사: 192px 칸을 화면 가득 늘려 획 속이 뿌옇게 뭉개졌다). 4px 마다 밝기가 가장 덜 변하는 쪽을 16방향으로 적는다. panelInk 가 이 쪽으로 누운 붓털 무늬로 뿌연 농담을 또렷한 갈필로 바꾼다. */
  function panelGrain(p,w,h,cw,ch){
    var B=4,bw=Math.floor(w/B),bh=Math.floor(h/B),n=bw*bh,xx=new Float32Array(n),yy=new Float32Array(n),xy=new Float32Array(n),out=new Uint8Array(n),cb=Math.floor(cw/B),hb=Math.floor(ch/B),x,y,i,o,a,b,u,v,q,X0,Y0;
    function lum(o){var k=p[o+3]/255;return k*(60+p[o]*.299+p[o+1]*.587+p[o+2]*.114);}
    for(y=0;y<bh*B;y+=2)for(x=0;x<bw*B;x+=2){if(!(x%cw)||x%cw>=cw-1||!(y%ch)||y%ch>=ch-1)continue;o=(y*w+x)*4;a=lum(o+4)-lum(o-4);b=lum(o+w*4)-lum(o-w*4);i=(y/B|0)*bw+(x/B|0);xx[i]+=a*a;yy[i]+=b*b;xy[i]+=a*b;}
    for(y=0;y<bh;y++)for(x=0;x<bw;x++){X0=x-x%cb;Y0=y-y%hb;a=b=q=0; // 칸 안에서만 둘레와 섞어 고르게
      for(v=Math.max(Y0,y-3);v<=Math.min(Y0+hb-1,bh-1,y+3);v++)for(u=Math.max(X0,x-3);u<=Math.min(X0+cb-1,bw-1,x+3);u++){i=v*bw+u;a+=xx[i];b+=yy[i];q+=xy[i];}
      out[y*bw+x]=(Math.round((Math.atan2(2*q,a-b)*.5+Math.PI*.5)/Math.PI*16)+32)%16;}
    return {d:out,w:bw,h:bh,B:B};
  }
  // 붓털 무늬 16장(방향마다 128×128, 이어 붙는다): 흩뿌린 점을 한 방향으로 길게 끌어 만든다. 고른 분포 0..1 이라 문턱값으로 바로 쓴다
  function panelFiber(){
    if(panelFiber.tiles)return panelFiber.tiles; // 한 번만 만든다(워커 안에서도 제 이름에 달아 둔다)
    var N=128,M=N-1,src=new Float32Array(N*N),out=[],x,y,i,k,d,s;
    for(i=0;i<N*N;i++){s=Math.sin(i*12.9898+4.1)*43758.5453;src[i]=s-Math.floor(s);}
    function at(u,v){var a=Math.floor(u),b=Math.floor(v),p=u-a,q=v-b,r0=(b&M)*N,r1=(b+1&M)*N,c0=a&M,c1=a+1&M;return (src[r0+c0]*(1-p)+src[r0+c1]*p)*(1-q)+(src[r1+c0]*(1-p)+src[r1+c1]*p)*q;}
    for(d=0;d<16;d++){var c=Math.cos(d/16*Math.PI),e=Math.sin(d/16*Math.PI),t=new Float32Array(N*N),r=new Uint32Array(1024),m=new Float32Array(1024),lo=1e9,hi=-1e9;
      for(y=0;y<N;y++)for(x=0;x<N;x++){for(k=-21,s=0;k<=21;k+=1.75){var g=22-Math.abs(k);s+=(at(x+c*k,y+e*k)+.35*(at(x+c*k-e*.8,y+e*k+c*.8)+at(x+c*k+e*.8,y+e*k-c*.8)))*g;}t[y*N+x]=s;if(s<lo)lo=s;if(s>hi)hi=s;}
      for(i=0;i<N*N;i++)r[t[i]=Math.min(1023,(t[i]-lo)/(hi-lo)*1024|0)]++;for(i=0,s=0;i<1024;i++){s+=r[i];m[i]=s/(N*N);}for(i=0;i<N*N;i++)t[i]=m[t[i]];out.push(t);}
    return panelFiber.tiles=out;
  }
  function panelInk(p,w,h,S,calm,join,grain,hold){
    var N=256,D=new Float32Array(N*N),Z=new Int8Array(N*N),x,y,i,o,k,u,q,g,R=new Float32Array(256),E=new Float32Array(256),K=new Float32Array(256),v,m;
    function step(a,b,v){v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v);}
    for(i=0;i<256;i++){R[i]=step(.28,.52,i/255);E[i]=step(.1,.34,i/255);K[i]=.45+.55*step(.62,.98,i/255);}
    for(y=0;y<N;y++)for(x=0;x<N;x++){u=(x*.5-y*.86)/S;q=(x*.86+y*.5)/S;g=Math.sin(u*1.7+Math.sin(q*.06+u*.05)*2.6);k=Math.sin(q*.045+u*.021)+Math.sin(u*.037-q*.017+2);D[y*N+x]=g>.55&&k>.35?(g-.55)*.045*(k-.35):0; // 갈필: 군데군데 마른 붓이 스친 결
      k=Math.sin(x*12.9898+y*78.233)*43758.5453;k-=Math.floor(k);Z[y*N+x]=26*(k-.5)+20*Math.sin(u*1.3+Math.sin(q*.5)*1.7)*Math.sin(q*.9+u*.4);} // 획의 가장자리: 가위로 오린 듯 매끈하지 않게 붓 끝처럼 거칠게
    var hair=grain?panelFiber():null,f=.5,gx=grain?grain.w/w:0,gy=grain?grain.h/h:0;
    for(y=0,o=0;y<h;y++)for(x=0;x<w;x++,o+=4){
      if(hair){if(!p[o]&&!p[o+1])f=.5;else{q=5*Math.sin(x*.19+Math.sin(y*.11)*2)*Math.sin(y*.17+Math.sin(x*.07)*2);f=hair[grain.d[Math.min(grain.h-1,Math.max(0,(y+q)*gy|0))*grain.w+Math.min(grain.w-1,Math.max(0,(x-q)*gx|0))]][(y&127)*128+(x&127)];}}
      k=p[o];if(k>40){u=Math.abs((x+1<w?p[o+4]:k)-k)+Math.abs((y+1<h?p[o+w*4]:k)-k);k+=(hair?(f-.5)*40+Z[(y&255)*N+(x&255)]*.8:Z[(y&255)*N+(x&255)])*(u>14?1:u/14)|0;if(hold&&k<107&&p[o]>=107)k=107;} /* hold: 맞는 자리는 거친 가장자리에도 깎이지 않는다(12-25) *//* 짙기가 바뀌는 가장자리에서만 거칠게(옅은 예고 칸이 점박이가 되지 않게) */var a=p[o]?R[k<0?0:k>255?255:k]:0,rim=E[hair&&p[o+1]?Math.max(0,Math.min(255,p[o+1]+(f-.5)*12|0)):p[o+1]]*(1-a),sum=a+rim,wet=join?Math.min(1,p[o]/68):0;
      if(hair){v=p[o+2]/255;u=step(f-.42,f+.42,v*1.12-.07);p[o+2]=255*Math.min(1,v*.5+u*.5+.1*step(.9,1,f));} // 뿌연 농담 → 붓털 굵기의 또렷한 흑백. 짙은 자리에도 마른 털 몇 가닥
      if(wet>0&&a<.98){ // 번진 먹 위에 한지 테, 그 위에 몸
        wet*=.5*wet;rim*=.7;u=wet*(1-rim)+rim;m=u*(1-a)+a;v=(.05+p[o+2]*.00235294)*K[p[o+1]];
        for(k=0;k<3;k++)p[o+k]=(((INK[k]*.62+PAPER[k]*.38)*wet*(1-rim)+PAPER[k]*rim)*(1-a)+(INK[k]+(PAPER[k]-INK[k])*v)*a)/Math.max(.001,m);
        p[o+3]=255*m;continue;}
      if(sum<.004){p[o+3]=0;continue;}
      v=(calm?.12+.4*step(.7,.84,p[o+2]/255)+D[(y&255)*N+(x&255)]*3:.05+p[o+2]*.00235294+D[(y&255)*N+(x&255)])*K[p[o+1]];m=a/sum; // 가장자리로 갈수록 먹이 고인다
      for(k=0;k<3;k++)p[o+k]=(INK[k]+(PAPER[k]-INK[k])*v)*m+PAPER[k]*(1-m);
      p[o+3]=Math.min(255,(a+rim*.82)*255);
    }
  }
  function panelBake(bmp,z,make){
    var a=make(z.sw,z.sh),g=a.getContext('2d',{willReadFrequently:true}),b=make(z.w,z.h),q=b.getContext('2d',{willReadFrequently:true}),im;
    g.drawImage(bmp,0,0,z.sw,z.sh);im=g.getImageData(0,0,z.sw,z.sh);var grain=z.fiber?panelGrain(im.data,z.sw,z.sh,z.scw,z.sch):null;panelMap(im.data,z.sw,z.sh,z.scw,z.sch,z.lane,z.calm,z.join,z.plain,z.hold);g.putImageData(im,0,0);
    q.imageSmoothingQuality='high';q.drawImage(a,0,0,z.w,z.h);im=q.getImageData(0,0,z.w,z.h);panelInk(im.data,z.w,z.h,z.w/z.sw,z.calm,z.join,grain,z.hold);q.putImageData(im,0,0);return b;
  }
  // 굽는 크기: 칸 크기가 정수로 떨어지게 두 배까지(큰 원화와 가벼운 화면은 메모리에 맞춰 덜) 늘린다. 칸 크기는 불러오는 쪽이 img.inkCell=[너비,높이] 로, 늘 비워 두는 가운데 길은 img.inkLane=[왼쪽,오른쪽](칸 너비 비율)으로 알려 준다.
  function panelSize(img){
    var W=img.naturalWidth,H=img.naturalHeight,q=img.inkCell||[W,H],show=!slow&&img.inkShow,S=slow?1:show?Math.min(2.2,Math.sqrt(4.4e6/(W*H))):Math.min(2,Math.sqrt(3.6e6/(W*H)));if(S<1.35)S=1; // 조금만 늘리면 또렷해지지 않고 가는 끝만 흐려진다
    var tall=show?Math.sqrt(show[1]/show[0]*q[0]/q[1]):1,cw=Math.round(q[0]*S/tall),ch=Math.round(q[1]*S*tall); // 화면에서 세로로 더 늘어나는 판(inkShow=[너비,높이])은 세로를 더 촘촘히 구워 가로세로가 똑같이 또렷하다
    return {w:Math.round(W/q[0])*cw,h:Math.round(H/q[1])*ch,sw:W,sh:H,scw:q[0],sch:q[1],lane:img.inkLane||null,calm:!!img.inkCalm,join:!!img.inkJoin,plain:!!img.inkPlain,hold:!!img.inkHold,fiber:!!show};
  }
  function washPanel(img){try{var z=panelSize(img);z.fiber=false;return panelBake(img,z,canvasOf);}catch(e){return img;}} // 워커가 없는 기기: 그 자리에서 굽느라 화면이 멈추니 붓결 계산은 뺀다
  function isPanel(img){return !!img.inkCell&&/\/phase2-/.test(img.src);}
  var washed=typeof WeakMap==='function'?new WeakMap():null;
  /* 가벼운 화면(느린 폰): 인물·몹·광선 그림은 화면에 그릴 크기에 맞춰 줄여서 굽는다(최소 절반 = 굽는 시간·메모리 1/4).
     raw = 그릴 높이 / 그림 원본 칸 높이(0 = 원래 크기로 그림). 줄여 구운 그림을 더 크게 그리거나 보통 화면으로 돌아오면 다시 굽는다. */
  var LITE_MIN=.5,LITE_PX=40000,LITE_ROOM=1.15,LITE_GROW=1.3;
  function liteScale(img,raw,g){
    if(!slow||!raw||img.naturalWidth*img.naturalHeight<LITE_PX)return 1;
    var vs=1;try{if(g&&g.getTransform){var m=g.getTransform();vs=Math.sqrt(m.b*m.b+m.d*m.d)||1;}}catch(e){}
    var f=Math.max(LITE_MIN,raw*vs*LITE_ROOM);return f>=.9?1:f; // 1할도 못 줄이면 원래 크기로
  }
  function inkOf(img,raw,g){
    if(!washed||!img.complete||!img.naturalWidth)return img;
    var c=washed.get(img),f;
    if(c&&c.inkScale<1&&(!slow||!raw||raw>c.inkRaw*LITE_GROW)){f=liteScale(img,raw,g);if(f>c.inkScale*1.05)c=null;else c.inkRaw=raw;}
    if(!c){var bg=/\/bg-[^\/]*$/.test(img.src),glow=!bg&&/\/arcade-v43-laser\//.test(img.src),panel=!bg&&!glow&&isPanel(img);f=bg||panel?1:f||liteScale(img,raw,g);
      hold++;try{c=bg?washPaper(img):glow?washGlow(img,f):panel&&!(pending&&pending.has(img))?washPanel(img):washSprite(img,f);if(panel&&pending&&pending.has(img))c.inkTemp=true;}catch(e){c=img;}hold--; // 워커가 아직 굽는 공격 판은 가벼운 판을 잠깐 쓰고, 다 구워지면 갈아 끼운다
      if(c!==img&&!bg){c.inkScale=f;c.inkRaw=raw||0;}washed.set(img,c);}
    return c;
  }
  /* 모바일 최적화(12-22): 그림을 처음 그리는 순간 위 굽기(픽셀 계산)를 하면 그 프레임이 멈췄다(PC 측정 스테이지 진입 0.1초, 폰은 4~6배).
     prepare(img) 는 그림을 받은 직후 같은 계산을 뒤쪽 작업자(워커)에서 돌려 결과를 washed 에 넣어 둔다. 앱은 끝난 뒤에 그림을 쓴다.
     워커·OffscreenCanvas·createImageBitmap 이 없는 옛 웹뷰나 가벼운 화면에서는 바로 끝내고, 예전처럼 처음 그릴 때 굽는다. */
  /* 줄지킴이(12-26): 워커가 그림 하나를 받다가 멈추거나(끊긴 통신) 소리 없이 죽으면, 한 번에 하나씩 보내는 줄 전체가 멈춰 그 뒤의 보스·배경 그림이 게임 끝까지 오지 않았다.
     받기는 STALL, 굽기는 BAKE 밀리초를 넘기면 워커를 새로 세우고 다음 일을 보낸다. 멈춘 그림은 주 스레드가 풀어 다시 넘긴다. RESPAWN 번 넘게 죽으면 워커 없이 예전처럼 그린다. */
  var STALL=9000,BAKE=30000,RESPAWN=4,current=0,watching=0,deaths=0;
  var worker=null,workerDead=false,jobs={},jobSeq=0,queue=[],busy=0,pending=typeof WeakMap==='function'?new WeakMap():null;
  function workerSource(){
    return 'var mono='+mono+',INK='+JSON.stringify(INK)+',PAPER='+JSON.stringify(PAPER)+';\n'+toInk+'\n'+spritePx+'\n'+paperPx+'\n'+glowPx+'\n'+panelMap+'\n'+panelGrain+'\n'+panelFiber+'\n'+panelInk+'\n'+panelBake+'\n'+
      // 그림 풀기(디코딩)도 워커에서: 주 스레드의 createImageBitmap(img) 는 풀기를 그 자리에서 해 0.5초 멈췄다(12-22 측정). 받기가 안 되면(file:// 등) 주 스레드가 넘긴 bmp 를 쓴다.
      'function work(d,bmp){if(d.kind==="panel"){var b=panelBake(bmp,d.z,function(w,h){return new OffscreenCanvas(w,h);}).transferToImageBitmap();if(bmp.close)bmp.close();postMessage({id:d.id,bmp:b},[b]);return;}var c=new OffscreenCanvas(d.w,d.h),g=c.getContext("2d",{willReadFrequently:true});g.imageSmoothingQuality="high";g.drawImage(bmp,0,0,d.w,d.h);if(bmp.close)bmp.close();'+
      'var im=g.getImageData(0,0,d.w,d.h);if(d.kind==="alpha"){var A=new Uint8Array(d.w*d.h);for(var i=0;i<A.length;i++)A[i]=im.data[i*4+3];postMessage({id:d.id,alpha:A},[A.buffer]);return;}if(d.kind==="bg")paperPx(im.data,d.w,d.h,d.seed);else if(d.kind==="glow")glowPx(im.data);else spritePx(im.data,d.w,d.h,d.hero,d.mob);'+
      'g.putImageData(im,0,0);var out=c.transferToImageBitmap();postMessage({id:d.id,bmp:out},[out]);}'+
      'onmessage=function(e){var d=e.data,fail=function(err){postMessage({id:d.id,err:String(err),retry:!d.bmp});};try{if(d.bmp){work(d,d.bmp);return;}'+
      'fetch(d.url).then(function(r){if(!r.ok)throw r.status;return r.blob();}).then(function(b){return createImageBitmap(b);}).then(function(bmp){postMessage({id:d.id,got:1});work(d,bmp);}).catch(fail);}catch(err){fail(err);}};';
  }
  function getWorker(){
    if(worker||workerDead)return worker;
    try{
      if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function'||!global.Blob||!global.URL||!URL.createObjectURL)throw 0;
      var probe=new OffscreenCanvas(1,1);if(!probe.getContext('2d')||!probe.transferToImageBitmap)throw 0;
      var url=URL.createObjectURL(new Blob([workerSource()],{type:'text/javascript'}));worker=new Worker(url);
      worker.onmessage=function(e){if(e.data.got){if(e.data.id===current)watch(BAKE);return;}if(e.data.id===current){busy=0;watch(0);pump();}var j=jobs[e.data.id];if(!j)return;delete jobs[e.data.id];j(e.data);};
      worker.onerror=giveUp;
    }catch(e){workerDead=true;worker=null;}
    return worker;
  }
  function watch(ms){if(typeof global.setTimeout!=='function')return;if(watching)global.clearTimeout(watching);watching=ms?global.setTimeout(stalled,ms):0;}
  function giveUp(){workerDead=true;worker=null;busy=0;watch(0);queue.length=0;Object.keys(jobs).forEach(function(k){var j=jobs[k];delete jobs[k];j({err:'worker'});});}
  function stalled(){
    var j=jobs[current],by=busy;watching=0;busy=0;delete jobs[current];if(worker)try{worker.terminate();}catch(e){}worker=null;
    if(++deaths>RESPAWN||!getWorker())giveUp();
    if(j)j({err:'stall',retry:by===1&&!workerDead});pump();
  }
  /* 워커에는 한 번에 하나만 보낸다: 받은 차례대로 쌓이면 급한 일(2막 투명도)이 미리 굽기 뒤에 밀린다. 급한 일은 줄 앞에 선다. */
  /* 줄의 차례(12-26): 숫자가 작을수록 먼저. 지금 스테이지의 보스·배경 1, 몹 2, 동작 3, 그 밖 5, 큰 공격 판 6, 다음 스테이지 것 8, 지나간 스테이지 것 9.
     예전에는 온 차례대로라, 느린 기기나 스테이지를 건너뛴 때에 지난 그림을 굽느라 지금 보스가 먹 얼룩으로만 서 있었다. */
  function line(item){var at=queue.length;while(at&&queue[at-1].r>item.r)at--;queue.splice(at,0,item);}
  function post(m,t,rank){return new Promise(function(done){m.id=++jobSeq;jobs[m.id]=done;line({m:m,t:t||[],r:rank===undefined?m.kind==='panel'?6:5:rank});pump();});} // 큰 공격 판은 보스가 나올 때나 쓰니 배경·인물 뒤로 미룬다
  function pump(){if(busy||!worker||!queue.length)return;var it=queue.shift();busy=it.m.bmp?2:1;current=it.m.id;watch(it.m.bmp?BAKE:STALL);try{worker.postMessage(it.m,it.t);}catch(e){busy=0;watch(0);var j=jobs[it.m.id];delete jobs[it.m.id];if(j)j({err:String(e)});pump();}}
  function kindOf(img){var bg=/\/bg-[^\/]*$/.test(img.src);return bg?'bg':/\/arcade-v43-laser\//.test(img.src)?'glow':isPanel(img)?'panel':'sprite';}
  function baked(img){var c=washed.get(img);return !!c&&!c.inkTemp;}
  function rerank(url,rank){for(var i=0;i<queue.length;i++)if(queue[i].m.url===url&&queue[i].m.kind!=='alpha'){var it=queue.splice(i,1)[0];it.r=rank;line(it);return;}}
  global.HapilInk.settle=function(){queue.forEach(function(it){if(it.m.kind!=='alpha')it.r=9;});}; // 스테이지가 바뀌면 기다리던 것은 모두 뒤로. 이번에도 쓰는 것은 prepare(img,차례)로 다시 앞에 선다
  function prepare(img,rank){
    if(!washed||!pending||!img||!img.complete||!img.naturalWidth||baked(img))return Promise.resolve(img);
    var kind=kindOf(img);if(slow&&kind!=='bg'&&kind!=='panel')return Promise.resolve(img); // 가벼운 화면은 그릴 크기에 맞춰 줄여 굽는다(liteScale): 미리 원래 크기로 굽지 않는다
    var hit=pending.get(img);if(hit){if(rank!==undefined)rerank(img.src,rank);return hit;}
    var wk=getWorker();if(!wk)return Promise.resolve(img);
    var w=kind==='bg'?paperWide(img):img.naturalWidth,h=kind==='bg'?Math.round(img.naturalHeight*w/img.naturalWidth):img.naturalHeight,seed=rnd()*4294967296>>>0,z=kind==='panel'?panelSize(img):null;
    if(z){w=z.w;h=z.h;}
    var msg={w:w,h:h,kind:kind,seed:seed,z:z,hero:/gunner/.test(img.src),mob:isMob(img),url:img.src};
    function send(m,t){return post(m,t,rank);}
    var job=send(msg).then(function(r){ // 워커가 주소로 못 받으면 한 번만 주 스레드에서 풀어 넘긴다
        if(!r||!r.retry||baked(img))return r;
        return createImageBitmap(img).then(function(bmp){var m={};for(var k in msg)m[k]=msg[k];m.bmp=bmp;return send(m,[bmp]);});})
      .then(function(r){
        if(!r||r.err||!r.bmp||baked(img))return img;
        var c=canvasOf(r.bmp.width,r.bmp.height);hold++;try{rawDraw.call(c.getContext('2d'),r.bmp,0,0);}finally{hold--;}if(r.bmp.close)r.bmp.close();
        if(kind!=='bg'){c.inkScale=1;c.inkRaw=0;}c.inkSrc=img.src;washed.set(img,c);return img;
      },function(){return img;});
    job.then(function(){pending.delete(img);});pending.set(img,job);return job;
  }
  global.HapilInk.prepare=prepare;
  global.HapilInk.queue=function(){return {waiting:queue.length,busy:busy,deaths:deaths,dead:workerDead};}; // 점검용
  /* 투명도 칸(Uint8Array w*h)도 워커에서 읽는다(arcade-phase2-source-ink-v43.js 가 쓴다). 안 되면 null → 부른 쪽이 예전처럼 직접 읽는다. */
  global.HapilInk.alphaOf=function(img){
    var wk=img&&img.naturalWidth&&getWorker();if(!wk)return Promise.resolve(null);
    return post({kind:'alpha',w:img.naturalWidth,h:img.naturalHeight,url:img.src},null,0).then(function(r){return r&&r.alpha&&r.alpha.length===img.naturalWidth*img.naturalHeight?r.alpha:null;});
  };
  global.HapilInk.wash=function(img){return washed&&washed.get(img)||inkOf(img,0);}; // 플레이 칸 밖 여백(arcade-bleed)에도 같은 먹그림을 깐다
  var paperBg=false; // 배경 그림을 구운 뒤에 덮는 어두운 막(탄 읽히라고 누르던 것)은 한지에서는 필요 없다
  // 먹 변환을 꺼 둔 채(raw) 그리는 곳에서 그림 한 장만 먹으로 바꿔 쓰고 싶을 때: 구운 캔버스를 돌려준다(아직이면 원래 그림).
  global.HapilInk.picture=function(img,ratio,g){return global.HTMLImageElement&&img instanceof global.HTMLImageElement?inkOf(img,ratio||0,g):img;};
  proto.drawImage=function(src){
    if(!hold&&global.HTMLImageElement&&src instanceof global.HTMLImageElement){
      var n=arguments.length,c=inkOf(src,n===9?arguments[8]/Math.max(1,arguments[4]):n===5?arguments[4]/Math.max(1,src.naturalHeight):0,this);
      if(c!==src){var a=Array.prototype.slice.call(arguments);a[0]=c;
        if(a.length===9&&c.width!==src.naturalWidth){var kx=c.width/src.naturalWidth,ky=c.height/src.naturalHeight;a[1]*=kx;a[2]*=ky;a[3]*=kx;a[4]*=ky;}
        return trim(this,a);}
    }
    return arguments.length===9?trim(this,arguments):rawDraw.apply(this,arguments);
  };
  /* 큰 그림판에서 칸 하나만 쓸 때(12-31 렉): 휴대폰은 칸이 작아도 판 한 장을 통째로 그 프레임의 그림 메모리에 올린다. 붓·먹 튐·꽃 판이 늘면서 한 프레임이 4MB 에서 50MB 가 되어,
     그리다 말고 칩을 비우느라 프레임이 절반으로 떨어졌다. 같은 칸을 세 번째 쓰면 그 칸만 떼어 둔 작은 그림으로 찍는다(점 하나까지 같은 그림이다).
     그림 파일과 '바뀌지 않는 판'이라고 적어 둔 캔버스(inkAtlas)만. 쓰지 않는 칸은 예산을 넘을 때 버린다. */
  var CUT_FROM=200000,CUT_BUDGET=11e6,CUT_IDLE=600,cutBooks=typeof WeakMap==='function'?new WeakMap():null,cutList=[],cutPx=0,cutTick=0,cutFull=-1; // 화소 수(×4 = 바이트)
  function trim(g,a){
    var src=a[0],w=src.naturalWidth||src.width,h=src.naturalHeight||src.height,sx=a[1],sy=a[2],sw=a[3],sh=a[4],x=sx,y=sy,map,book,key,cell,i,q;
    if(!cutBooks||!(w*h>=CUT_FROM)||!(sw>0&&sh>0&&sx>=0&&sy>=0&&sx+sw<=w&&sy+sh<=h)||!(src.inkAtlas||src.inkSrc||src instanceof global.HTMLImageElement&&src.complete))return rawDraw.apply(g,a);
    map=src.inkAtlas;if(map&&map.length)for(i=0;i<map.length;i++){q=map[i];if(sx>=q[0]&&sy>=q[1]&&sx+sw<=q[0]+q[2]&&sy+sh<=q[1]+q[3]){x=q[0];y=q[1];w=q[2];h=q[3];break;}} // 칸 표가 있으면 칸 안의 일부만 쓸 때도(자라는 획) 칸째로 떼어 둔다
    if(!map||i===map.length||!map.length){if(sw*sh>=w*h*.5||sx%1||sy%1||sw%1||sh%1)return rawDraw.apply(g,a);w=sw;h=sh;}
    book=cutBooks.get(src);if(!book)cutBooks.set(src,book=new Map());
    key=((x*8192+y)*8192+w)*8192+h;cell=book.get(key);
    if(cell===undefined||typeof cell==='number'){
      if(book.size>400)book.clear(); // 폭이 매번 달라지는 칸은 떼지 않는다
      if(!(cell>1)||cutFull===cutTick){book.set(key,(cell||0)+1);return rawDraw.apply(g,a);}
      if(cutPx+w*h>CUT_BUDGET&&!spill(w*h)){cutFull=cutTick;return rawDraw.apply(g,a);}
      cell=canvasOf(w,h);hold++;try{rawDraw.call(cell.getContext('2d'),src,x,y,w,h,0,0,w,h);}finally{hold--;}
      cell.cutBook=book;cell.cutKey=key;book.set(key,cell);cutList.push(cell);cutPx+=w*h;
    }
    cell.cutAt=cutTick;return rawDraw.call(g,cell,sx-x,sy-y,sw,sh,a[5],a[6],a[7],a[8]);
  }
  function spill(need){ // 10초 동안 안 쓴 칸부터 비운다
    cutList=cutList.filter(function(c){if(cutTick-c.cutAt<CUT_IDLE)return true;if(c.cutBook.get(c.cutKey)===c)c.cutBook.delete(c.cutKey);cutPx-=c.width*c.height;c.width=c.height=0;return false;});
    return cutPx+need<=CUT_BUDGET;
  }
  global.HapilInk.cuts=function(){return {cells:cutList.length,mb:Math.round(cutPx*4/1e5)/10};}; // 점검용


  /* ── 탄: 붓으로 찍은 먹 자국 ── */
  function css(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';}
  function hexOf(color){var n=parseInt(String(color).slice(1,7),16);return [n>>16&255,n>>8&255,n&255];}
  function blob(g,r,wob,n){ // 고르지 않은 둘레(먹이 번진 가장자리)
    var k=n||14,a0=rnd()*6.283,pts=[],i;for(i=0;i<k;i++){var a=a0+i/k*6.283,rr=r*(1+(rnd()-.5)*wob);pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);}
    g.beginPath();for(i=0;i<k;i++){var p=pts[i],q=pts[(i+1)%k],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if(!i)g.moveTo(mx,my);else g.quadraticCurveTo(p[0],p[1],mx,my);}
    g.quadraticCurveTo(pts[0][0],pts[0][1],(pts[0][0]+pts[1][0])/2,(pts[0][1]+pts[1][1])/2);g.closePath();
  }
  function sprite(kind,radius,color,scale,tint){
    var reach=kind==='rice'?radius*2.6+3:kind==='bubble'?radius*1.2:radius*1.9,c=canvasOf(Math.ceil(reach*2*scale),Math.ceil(reach*2*scale)),g=c.getContext('2d');
    var rgb=hexOf(color),pig=deepen(toInk(rgb[0],rgb[1],rgb[2])),t=tint&&tint!==color?hexOf(tint):null,edge=t?toInk(t[0],t[1],t[2]):pig,r=radius,i;
    var dark=[Math.round(edge[0]*.45+INK[0]*.55),Math.round(edge[1]*.45+INK[1]*.55),Math.round(edge[2]*.45+INK[2]*.55)];
    hold++;g.translate(reach*scale,reach*scale);g.scale(scale,scale);g.lineCap='round';g.lineJoin='round';
    if(kind==='orb'){
      var mid=[Math.round(pig[0]*.7+INK[0]*.3),Math.round(pig[1]*.7+INK[1]*.3),Math.round(pig[2]*.7+INK[2]*.3)],wet=[Math.round(pig[0]*.8+PAPER[0]*.2),Math.round(pig[1]*.8+PAPER[1]*.2),Math.round(pig[2]*.8+PAPER[2]*.2)]; // 가운데 물기를 줄여 얼룩진 배경에서도 탄 몸이 짙게 읽힌다(11-18 심사: 회색 탄이 배경에 묻힘)
      // 번짐: 옅은 담묵이 둘레로 고르지 않게 퍼진다
      var haze=[Math.round(pig[0]*.55+PAPER[0]*.45),Math.round(pig[1]*.55+PAPER[1]*.45),Math.round(pig[2]*.55+PAPER[2]*.45)]; // 번짐은 물 탄 담묵(한지 쪽): 탄이 몰리면 짙은 번짐이 겹겹이 쌓여 탁한 잿빛 얼룩이 됐다(PR 118 심사) → 옅고 맑게
      g.fillStyle=css(haze,1);g.globalAlpha=.07;blob(g,Math.min(reach*.92,r*1.6),.36,9);g.fill();
      g.globalAlpha=.12;blob(g,Math.min(reach*.86,r*1.3),.3,9);g.fill();g.globalAlpha=1;
      // 몸: 붓으로 찍은 점. 가장자리에 먹이 고이고 가운데는 물기로 옅다
      var body=g.createRadialGradient(-r*.12,-r*.1,r*.05,0,0,r*1.08);body.addColorStop(0,css(wet,.95));body.addColorStop(.45,css(mid,1));body.addColorStop(.8,css(dark,1));body.addColorStop(1,css(INK,1));
      g.strokeStyle=css(dark,.55);g.lineWidth=Math.max(1.6,r*.62);blob(g,r*1.04,.3,9);g.stroke();g.strokeStyle=css(PAPER,1);g.lineWidth=Math.max(1.2,r*.42);blob(g,r*1.04,.3,9);g.stroke();g.fillStyle=body;g.fill(); // 한지색 여백 테: 몹·다른 탄과 겹쳐도 낱알로 읽힌다
      // 튄 먹 방울
      if(r>=3){g.fillStyle=css(dark,.8);for(i=0;i<3;i++){var da=rnd()*6.283,dd=r*(1.25+rnd()*.35),ds=Math.max(.45,r*(.08+rnd()*.1));g.beginPath();g.arc(Math.cos(da)*dd,Math.sin(da)*dd,ds,0,6.283);g.fill();}}
    }else if(kind==='rice'){
      // 붓 한 점: 머리는 짙고 꼬리는 갈라지며 마른다(진행 방향 = +x)
      var L=radius*2.6;
      g.fillStyle=css(pig,.2);g.beginPath();g.ellipse(0,0,L*.98,r*1.35,0,0,6.283);g.fill();
      g.fillStyle=css(dark,1);g.beginPath();g.moveTo(L*.95,0);g.bezierCurveTo(L*.7,-r*1.15,L*.1,-r*1.1,-L*.55,-r*.5);g.lineTo(-L*.95,-r*.1);g.lineTo(-L*.62,r*.12);g.lineTo(-L*.9,r*.42);g.bezierCurveTo(-L*.2,r*1.05,L*.6,r*1.2,L*.95,0);g.closePath();g.fill();
      g.fillStyle=css(pig,.95);g.beginPath();g.ellipse(L*.3,0,L*.42,r*.5,0,0,6.283);g.fill();
      g.strokeStyle=css(PAPER,.7);g.lineWidth=Math.max(.4,r*.16);for(i=0;i<2;i++){var yy=(i-.5)*r*.7;g.beginPath();g.moveTo(-L*.75,yy);g.lineTo(-L*.2,yy*.8);g.stroke();}
    }else{
      // 큰 방울: 고리 없이 번진 담묵 덩이(사용자 11-15 "감싸는 원 모두 없애줘"). 크기(판정)는 그대로, 가운데로 갈수록 짙다
      var deep=[Math.round(pig[0]*.72+INK[0]*.28),Math.round(pig[1]*.72+INK[1]*.28),Math.round(pig[2]*.72+INK[2]*.28)];
      g.fillStyle=css(deep,.13);blob(g,r*1.17,.34,11);g.fill(); // 바깥 번짐은 옅게, 겹쳐도 안개가 되지 않게
      var wash=g.createRadialGradient(0,0,r*.08,0,0,r);wash.addColorStop(0,css(dark,.97));wash.addColorStop(.3,css(dark,.9));wash.addColorStop(.5,css(deep,.8));wash.addColorStop(.9,css(deep,.74));wash.addColorStop(1,css(dark,.82));
      g.fillStyle=wash;blob(g,r*.97,.2,13);g.fill(); // 몸: 고르지 않은 둘레의 먹 덩이, 가장자리에 물 고인 짙은 기운(선이 아니라 농담)
      g.fillStyle=css(PAPER,.22);for(i=0;i<4;i++){var ba=rnd()*6.283,bd=r*(.5+rnd()*.3);g.beginPath();g.ellipse(Math.cos(ba)*bd,Math.sin(ba)*bd,r*.09,r*.03,ba,0,6.283);g.fill();} // 비백
    }
    hold--;return {image:c,half:reach};
  }
  global.HapilInk.sprite=sprite;



  /* 도형 탄(별·비늘·단검·부적): 구운 그림의 고른 테두리를 갉아 고르지 않게 하고, 가장자리에 먹이 고이게 한다. 크기·판정은 그대로 */
  function rough(sp){
    var c=sp.image,w=c.width,h=c.height,g=c.getContext('2d'),data;try{data=g.getImageData(0,0,w,h);}catch(e){return sp;}
    var p=data.data,n=w*h,A=new Float32Array(n),Bf=new Float32Array(n),i,x,y,rad=Math.max(1,Math.round(w/44)),k,acc;
    for(i=0;i<n;i++)A[i]=p[i*4+3]>150?1:0; // 몸(번짐 무리는 뺀다)
    for(y=0;y<h;y++){for(x=0;x<w;x++){acc=0;for(k=-rad;k<=rad;k++)acc+=A[y*w+Math.min(w-1,Math.max(0,x+k))];Bf[y*w+x]=acc/(rad*2+1);}}
    for(x=0;x<w;x++){for(y=0;y<h;y++){acc=0;for(k=-rad;k<=rad;k++)acc+=Bf[Math.min(h-1,Math.max(0,y+k))*w+x];A[y*w+x]=A[y*w+x]?acc/(rad*2+1):0;}}
    var gs=Math.max(3,Math.round(w/9)),gw=Math.ceil(w/gs)+2,gh=Math.ceil(h/gs)+2,N=new Float32Array(gw*gh);for(i=0;i<N.length;i++)N[i]=rnd();
    for(y=0;y<h;y++)for(x=0;x<w;x++){i=y*w+x;var inner=A[i];if(!inner)continue; // inner: 1=속, .5=가장자리
      var fx=x/gs,fy=y/gs,x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,nz=(N[y0*gw+x0]*(1-tx)+N[y0*gw+x0+1]*tx)*(1-ty)+(N[(y0+1)*gw+x0]*(1-tx)+N[(y0+1)*gw+x0+1]*tx)*ty;
      var o=i*4,e=Math.max(0,Math.min(1,(1-inner)*2.1)),bite=inner+nz*.5;
      if(bite<.78){p[o+3]=p[o+3]*Math.max(0,(bite-.62)/.16);if(bite<.62)continue;}
      var d=e*.8,l=Math.max(0,(inner-.82)/.18)*.3*(.3+nz*1.2); // 가장자리는 먹, 속은 물기로 옅게
      p[o]=p[o]*(1-d)+INK[0]*d;p[o+1]=p[o+1]*(1-d)+INK[1]*d;p[o+2]=p[o+2]*(1-d)+INK[2]*d;
      p[o]+=(PAPER[0]-p[o])*l;p[o+1]+=(PAPER[1]-p[o+1])*l;p[o+2]+=(PAPER[2]-p[o+2])*l;}
    g.putImageData(data,0,0);return sp;
  }
  global.HapilInk.rough=rough;

  /* ── 보스 발치의 먹구름: 먹 번짐 덩이 여럿이 천천히 일렁인다. 탄보다 아래에 그려 탄을 가리지 않는다 ── */
  var puff=null;
  function buildPuff(){var S=96,c=canvasOf(S,S),g=c.getContext('2d'),i;hold++;g.translate(S/2,S/2);
    for(i=0;i<7;i++){var a=rnd()*6.283,d=rnd()*S*.16,r=S*(.2+rnd()*.14),x=Math.cos(a)*d,y=Math.sin(a)*d*.6,m=g.createRadialGradient(x,y,0,x,y,r);
      m.addColorStop(0,'rgba(30,26,24,.78)');m.addColorStop(.5,'rgba(36,32,30,.46)');m.addColorStop(1,'rgba(40,36,34,0)');g.fillStyle=m;g.fillRect(x-r,y-r,r*2,r*2);}
    hold--;return c;}
  var PUFFS=[[-.42,.02,.5,.0],[-.2,-.05,.62,1.3],[.02,.03,.7,2.1],[.24,-.04,.6,3.4],[.44,.03,.5,4.2],[-.1,.1,.56,5.0],[.14,.11,.54,.7]];
  function footCloud(g,x,y,tall,time,alpha){
    puff=puff||buildPuff();var g0=g.globalAlpha;hold++;g.save();g.globalCompositeOperation='source-over';
    var cy=y+tall*.43,w=tall*.95,i;
    for(i=0;i<PUFFS.length;i++){var p=PUFFS[i],sw=Math.sin(time*.55+p[3]),s2=Math.cos(time*.4+p[3]*1.7),size=tall*p[2]*(1+.08*s2);
      g.globalAlpha=(.78+.14*sw)*(alpha||1)*g0;rawDraw.call(g,puff,x+p[0]*w+sw*tall*.05-size/2,cy+p[1]*tall+s2*tall*.025-size*.36,size,size*.72);}
    g.restore();hold--;
  }
  // 사용자 11-15: 코드로 그린 검은 구름은 별로 → 드라이브 프레임 애니메이션(독안개 12칸 루프, media/arcade-v43-fx/fx-poison-mist.webp)을 먹빛으로 바꿔 쓴다.
  // 1-3: 그 독안개에 유리알 물방울과 광택이 남아 3D 안개로 읽혔다 → 게임의 먹구름 붓 그림을 겹쳐 다시 지었다(tools/build-foot-mist-v43.py).
  var mist=null,mistInk=null,MIST={frames:12,cw:288,ch:220,fps:8};
  (function(){try{mist=new Image();mist.onload=function(){try{
      var c=canvasOf(mist.naturalWidth,mist.naturalHeight),g=c.getContext('2d',{willReadFrequently:true});rawDraw.call(g,mist,0,0);var d=g.getImageData(0,0,c.width,c.height),p=d.data,i,y,v;
      for(i=0;i<p.length;i+=4){if(!p[i+3])continue;y=(p[i]*.299+p[i+1]*.587+p[i+2]*.114)/255;v=Math.min(1,y*1.5);v=.1+.62*v; // 짙은 속은 농묵, 밝은 결은 담묵
        p[i]=INK[0]+(PAPER[0]-INK[0])*v;p[i+1]=INK[1]+(PAPER[1]-INK[1])*v;p[i+2]=INK[2]+(PAPER[2]-INK[2])*v;p[i+3]=Math.min(255,p[i+3]*1.25);}
      g.putImageData(d,0,0);mistInk=c;}catch(e){mistInk=null;}};mist.src='media/arcade-v43-ink/foot-mist.webp';}catch(e){}})();
  /* 보스 구름의 빛깔(1-1 12차 심사 조명: 어느 무대에서나 같은 회색 구름이라 보스만 다른 그림에서 오려 온 듯했다): 짙은 속은 그 부의 그늘색, 밝은 결은 그 부의 안개색. 부가 바뀔 때 한 번만 굽는다.
     dark·light = 'r,g,b', 없으면 먹빛 그대로 */
  var mistGrey=null,mistKey='';
  function mistTone(dark,light,much){ // much: 물드는 몫(0~1). 아직 색이 번지지 않은 판에서도 조금은 그 부의 빛을 띤다: 차가운 무대에서 갈색 구름으로 떠 보였다(1-2 17차 심사 조명)
    much=much===undefined?1:much;var key=dark?dark+'/'+light+'/'+much:'';if(key===mistKey||!mistInk)return;mistGrey=mistGrey||mistInk;mistKey=key;if(!key){mistInk=mistGrey;return;}
    var a=dark.split(','),b=light.split(','),c=canvasOf(mistGrey.width,mistGrey.height),g=c.getContext('2d',{willReadFrequently:true}),d,p,i,v,k;rawDraw.call(g,mistGrey,0,0);d=g.getImageData(0,0,c.width,c.height);p=d.data;
    a=a.map(function(n,k){return INK[k]*(1-.68*much)+n*.68*much;});b=b.map(function(n,k){return PAPER[k]*(1-.9*much)+n*.9*much;}); // 그늘은 그 부의 깊은 물빛, 윗면은 그 부의 빛: 초록·금빛·남색 무대 위에 늘 같은 회갈색 연기가 덮였다(1-2 20차 심사 조명)
    for(i=0;i<p.length;i+=4){if(!p[i+3])continue;v=(p[i]-INK[0])/(PAPER[0]-INK[0]);v=v<0?0:v>1?1:v;for(k=0;k<3;k++)p[i+k]=a[k]+(b[k]-a[k])*v;}
    g.putImageData(d,0,0);mistInk=c;
  }
  global.HapilInk.mistTone=mistTone;
  function mistCloud(g,x,y,tall,time,alpha){
    if(!mistInk)return;var f=Math.floor(time*MIST.fps)%MIST.frames,w=tall*1.3,h=w*MIST.ch/MIST.cw,a0=g.globalAlpha;
    hold++;g.save();g.globalCompositeOperation='source-over';g.globalAlpha=a0*(alpha||1);
    rawDraw.call(g,mistInk,f*MIST.cw,0,MIST.cw,MIST.ch,x-w/2,y+tall*.5-h*.86,w,h);g.restore();hold--; // 칸 아래쪽 덩이가 발 자리에 오게
  }
  global.HapilInk.footCloud=mistCloud;global.HapilInk.footCloudDraft=footCloud;
  /* 몸 앞을 지나는 옅은 구름 한 겹(사용자 11-16 "구름에 녹아든 느낌"): 같은 먹 안개를 뒤집어 조금 높게, 옅게 얹어 구름 윗선이 곧은 띠로 남지 않게 한다 */
  function footVeil(g,x,y,tall,time,alpha,seed){
    if(!mistInk)return;var a0=g.globalAlpha,k,sd=(seed|0)>>>0,jr=function(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/4294967296;},
      PUFF=[[-.36,.26,.78,5,-1],[.04,.31,1.12,9,1],[.38,.22,.72,2,-1],[-.12,.14,.5,7,1]]; // 넷째 덩이: 몸 앞으로 높이 솟아 윗선을 끊는다
    if(seed)for(k=0;k<PUFF.length;k++){PUFF[k]=PUFF[k].slice();PUFF[k][0]+=(jr()-.5)*.24;PUFF[k][1]+=(jr()-.5)*.14;PUFF[k][2]*=.8+jr()*.45;} // 보스마다 덩이 자리·높이·크기가 다르다 // 크기·높이가 다른 구름 덩이 셋: 구름 윗선이 한 줄로 평평하지 않게(심사 11-16)
    hold++;g.save();g.globalCompositeOperation='source-over';
    for(k=0;k<PUFF.length;k++){var P=PUFF[k],f=(Math.floor(time*MIST.fps*.8)+P[3])%MIST.frames,w=tall*P[2],h=w*MIST.ch/MIST.cw,sway=Math.sin(time*.5+k*2.1)*tall*.04,bob=Math.sin(time*.6+k)*tall*.02;
      g.save();g.globalAlpha=a0*(k===3?.36:.5)*(alpha||1);g.translate(x+P[0]*tall+sway,0);g.scale(P[4],1);rawDraw.call(g,mistInk,f*MIST.cw,0,MIST.cw,MIST.ch,-w/2,y+tall*P[1]+bob-h*.86,w,h);g.restore();}
    g.restore();hold--;
  }
  /* 보스 아랫몸 녹이기(사용자 11-16): 몸만 따로 그린 판 g 에서 아래쪽을 지운다. 지우는 경계는 곧은 선이 아니라 물이 번진 먹 가장자리처럼
     들쭉날쭉하고, 몸에서 아래로 먹이 몇 가닥 흘러내린 듯 남은 자국이 있다. 경계는 숨 쉬듯 천천히 오르내린다. 판정과는 무관(그림만). */
  var meltMask=null,MELT={w:384,h:120};
  function buildMelt(){
    // 경계가 가로 띠로 읽히지 않게(사용자 11-16 "녹는 경계가 몇몇 보스에서 여전히 가로 띠처럼"): 보스 한 몸 폭 안에서도 경계가 크게 오르내리고(촘촘한 1차 잡음),
    // 위로 치솟는 먹 혀(지움이 몸 속까지 스민다)와 아래로 남는 먹 가닥, 띠 안쪽의 얼룩진 농담(2차 잡음)을 넣는다.
    var Wd=MELT.w,Hd=MELT.h,c=canvasOf(Wd,Hd),g=c.getContext('2d',{willReadFrequently:true}),d,p,x,y,i,A=[],B=[],C=[],G=[],GW=24,GH=10;hold++;
    for(i=0;i<29;i++)A.push(rnd());for(i=0;i<61;i++)B.push(rnd());for(i=0;i<97;i++)C.push(rnd());for(i=0;i<(GW+1)*(GH+1);i++)G.push(rnd());
    function nz(T,t){var f=t*T.length,i0=Math.floor(f)%T.length,u=f-Math.floor(f);u=u*u*(3-2*u);return T[i0]*(1-u)+T[(i0+1)%T.length]*u;}
    function nz2(u,v){var fx=u*GW,fy=v*GH,x0=Math.min(GW-1,Math.floor(fx)),y0=Math.min(GH-1,Math.floor(fy)),tx=fx-x0,ty=fy-y0;tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
      var q=function(a,b){return G[b*(GW+1)+(a%GW)];};return (q(x0,y0)*(1-tx)+q(x0+1,y0)*tx)*(1-ty)+(q(x0,y0+1)*(1-tx)+q(x0+1,y0+1)*tx)*ty;}
    function ss(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);}
    d=g.getImageData(0,0,Wd,Hd);p=d.data;
    // 먹 혀·가닥은 빗살처럼 고른 간격이 아니라 자리·굵기·길이가 제각각인 몇 줄기(심사 11-16 "빗살처럼 고른 세로 막대")
    var TG=[],DR=[];for(i=0;i<9;i++)TG.push([rnd(),.006+rnd()*rnd()*.05,.12+rnd()*.42,rnd()*.012]);for(i=0;i<7;i++)DR.push([rnd(),.004+rnd()*rnd()*.03,.2+rnd()*.5]);
    function spikes(L,u,lean){var t=0,j;for(j=0;j<L.length;j++){var c=L[j],du=u-c[0]-(lean?c[3]*(lean):0);du-=Math.round(du);t=Math.max(t,c[2]*Math.exp(-du*du/(2*c[1]*c[1])));}return t;}
    for(x=0;x<Wd;x++){var u=x/Wd,tongue=spikes(TG,u,0),drip=spikes(DR,u,0), // tongue: 지움이 위로 치솟는 혀, drip: 몸이 아래로 늘어진 먹 가닥
        /* 몸 한가운데(폭의 반의반)에서는 혀가 낮고 경계가 아래에 있으며, 옆으로 갈수록 일찍 풀린다: 가랑이만 세모로 뚫리고 양옆 옷자락은 또렷이 남아 지우개 자국으로 보였다(1-2 20차 심사 미술) */
        mid=ss(.02,.17,Math.abs(u-.5)),edge=.3+.3*nz(A,u)+.16*nz(B,u)-tongue*(.16+.84*ss(.16,.3,Math.abs(u-.5)))+drip*.3-.3*mid,soft=.34+.16*nz(B,u+.37);
      for(y=0;y<Hd;y++){var v=y/Hd,m=nz2(u,v),e2=edge+(m-.5)*.22,a=ss(e2,e2+soft,v);a=Math.min(1,a*(.75+.5*m));if(v>.9)a=Math.max(a,ss(.9,1,v));a*=ss(0,.2+.16*m,v); // 맨 윗줄은 늘 0: 혀가 높이 솟은 자리에서 지움판의 윗변이 몸을 자로 자른 듯 끊었다(12-24, 7스테이지 보스의 팔)
        p[(y*Wd+x)*4+3]=Math.round(255*a);}}
    g.putImageData(d,0,0);hold--;return c;
  }
  function melt(g,x,y,tall,time){
    meltMask=meltMask||buildMelt();var w=tall*3.2,top=y-tall*.1+Math.sin(time*.7)*tall*.02,h=tall*.62;
    hold++;g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=1;
    rawDraw.call(g,meltMask,x-w/2+Math.sin(time*.23)*tall*.08,top,w,h); // 경계가 옆으로도 천천히 흐른다
    g.fillStyle='rgba(0,0,0,1)';g.fillRect(x-w/2-tall,top+h-1,w+tall*2,tall*2); // 그 아래는 모두 구름 속
    g.restore();hold--;
  }
  global.HapilInk.melt=melt;global.HapilInk.footVeil=footVeil;


  /* 영웅의 흰 구름: 한지보다 흰 뭉게구름에 먹 윤곽선(구름 문양). 발밑에서 천천히 일렁인다 */
  var hcloud=null;
  function buildHeroCloud(){var Wd=128,Hd=64,c=canvasOf(Wd,Hd),g=c.getContext('2d'),i;hold++;
    var L=[[26,40,15],[46,31,19],[68,28,21],[90,33,17],[106,41,13],[58,42,17],[80,43,16],[38,44,13]];
    g.fillStyle='rgba(40,34,30,.36)';g.beginPath();g.ellipse(64,51,58,11,0,0,6.283);g.fill();           // 아래 옅은 그늘
    g.strokeStyle='rgba(30,26,24,.95)';g.lineWidth=5;g.lineJoin='round'; // 12-06 심사(색채: 흰 구름 영웅이 한지에 묻힌다) 윤곽 먹선을 굵게
    for(i=0;i<L.length;i++){g.beginPath();g.arc(L[i][0],L[i][1],L[i][2],0,6.283);g.stroke();}            // 윤곽(안쪽은 흰색으로 덮여 바깥 선만 남는다)
    g.fillStyle='#fffdf6';for(i=0;i<L.length;i++){g.beginPath();g.arc(L[i][0],L[i][1],L[i][2],0,6.283);g.fill();}
    g.strokeStyle='rgba(30,26,24,.4)';g.lineWidth=1.4;g.lineCap='round';                                   // 소용돌이 붓선 몇 가닥
    [[46,33,9,2.4,5.2],[70,31,10,2.6,5.6],[92,36,7,2.2,5.0]].forEach(function(q){g.beginPath();g.arc(q[0],q[1],q[2],q[3],q[4]);g.stroke();});
    hold--;return c;}
  function heroCloud(g,x,y,time){
    hcloud=hcloud||buildHeroCloud();hold++;g.save();g.globalCompositeOperation='source-over';
    var w=54+Math.sin(time*1.1)*2,h=w/2,dx=Math.sin(time*.8)*1.5;rawDraw.call(g,hcloud,x-w/2+dx,y-h*.62,w,h);g.restore();hold--;
  }
  global.HapilInk.heroCloud=heroCloud;

  /* ── 한지 결과 가장자리 번짐(프레임 끝에 곱해 덮는다) ── */
  var sheet=null,fiber=null,rim=1; // fiber: 가장자리 번짐이 없는 결
  function buildSheet(){
    var W=360,H=640,c=canvasOf(W,H),g=c.getContext('2d'),i;hold++;
    g.fillStyle='#ffffff';g.fillRect(0,0,W,H);
    // 얼룩(큰 농담)
    for(i=0;i<26;i++){var x=rnd()*W,y=rnd()*H,r=60+rnd()*150,m=g.createRadialGradient(x,y,0,x,y,r),a=.035+rnd()*.045;m.addColorStop(0,'rgba(150,128,96,'+a+')');m.addColorStop(1,'rgba(150,128,96,0)');g.fillStyle=m;g.fillRect(x-r,y-r,r*2,r*2);}
    // 닥 섬유
    g.lineCap='round';
    for(i=0;i<420;i++){var fx=rnd()*W,fy=rnd()*H,ang=rnd()*Math.PI,len=4+rnd()*16,bend=(rnd()-.5)*6;g.strokeStyle=rnd()<.7?'rgba(120,98,70,'+(.05+rnd()*.09)+')':'rgba(255,252,240,'+(.25+rnd()*.3)+')';g.lineWidth=.4+rnd()*.7;
      g.beginPath();g.moveTo(fx,fy);g.quadraticCurveTo(fx+Math.cos(ang)*len/2+bend,fy+Math.sin(ang)*len/2+bend,fx+Math.cos(ang)*len,fy+Math.sin(ang)*len);g.stroke();}
    fiber=canvasOf(W,H);rawDraw.call(fiber.getContext('2d'),c,0,0);
    // 가장자리 먹 번짐: 고르지 않게 번진 테두리. 위아래는 더 옅게(아래 가운데 얼룩이 영웅 자리에서 그림자나 장판처럼 보였다)
    for(i=0;i<70;i++){var t=rnd(),side=i%4,ex=side===0?rnd()*W:side===1?rnd()*W:side===2?-8+rnd()*14:W+8-rnd()*14,ey=side===0?-8+rnd()*14:side===1?H+8-rnd()*14:rnd()*H,er=26+t*60,eg=g.createRadialGradient(ex,ey,0,ex,ey,er),ea=(.06+rnd()*.1)*(side<2?.42:.8);
      eg.addColorStop(0,'rgba(52,44,38,'+ea+')');eg.addColorStop(.6,'rgba(52,44,38,'+ea*.45+')');eg.addColorStop(1,'rgba(52,44,38,0)');g.fillStyle=eg;g.fillRect(ex-er,ey-er,er*2,er*2);}
    hold--;return c;
  }
  global.HapilInk.sheet=function(plain){return slow?null:plain?fiber:sheet;}; // 판 위아래 이음매(앱 buildSeams)가 이 결만큼 미리 밝혀 두려고 본다
  /* 판 전체가 한지 빛으로 비는 순간(보스 격파·필살기 마지막 한 방)에는 가장자리 번짐을 걷고 결만 남긴다. 어두운 테가 남으면 밝아진 여백과 만나는 자리에 가로줄이 선다.
     v: 1 평소, 0 결만. 그 프레임에만 쓰고 저절로 돌아온다 */
  global.HapilInk.rim=function(v){rim=Math.max(0,Math.min(1,v));};
  /* 곱하기 한 장을 같은 결과의 '그냥 얹기'로 바꿔 둔다(12-31 렉): 화면 전체 곱하기는 휴대폰 칩이 그린 판을 되읽어야 해서 비싸다.
     한지빛 바탕과 짙은 먹 양쪽에서 눈에 띄지 않게 맞췄다(색 차이 평균 3 안쪽). 픽셀을 못 읽으면 예전처럼 곱한다 */
  var glaze=null;
  function overOf(src){
    hold++;try{var c=canvasOf(src.width,src.height),g=c.getContext('2d',{willReadFrequently:true}),im,p,i,k,m,a;rawDraw.call(g,src,0,0);im=g.getImageData(0,0,c.width,c.height);p=im.data;
      for(i=0;i<p.length;i+=4){m=Math.min(p[i],p[i+1],p[i+2]);m+=(p[i+1]-m)*.45;a=255-m;if(a<=0){p[i+3]=0;continue;}for(k=0;k<3;k++)p[i+k]=Math.max(0,Math.min(255,PAPER[k]*(p[i+k]-m)/a));p[i+3]=a;}
      var o=canvasOf(c.width,c.height);g.putImageData(im,0,0);rawDraw.call(o.getContext('2d'),c,0,0);return o;}catch(e){return src;}finally{hold--;}
  }
  /* 판 밖으로 이어 그린 그림에도 같은 결을 얹는다. 판 끝에서 거울처럼 접어 결이 끊기지 않는다(flip 이면 아래로 이어지는 쪽) */
  global.HapilInk.grain=function(g,w,h,below){
    if(slow||!glaze||glaze.flat)return;hold++;g.save();g.globalAlpha=1;g.globalCompositeOperation='source-over';rawDraw.call(g,glaze.fiber,0,0,w,h);g.translate(0,below?h*2:0);g.scale(1,-1);rawDraw.call(g,glaze.fiber,0,0,w,h);g.restore();hold--;
  };
  var canvas=null;
  function finish(){
    if(slow||still)return;canvas=canvas||document.getElementById('arcade-canvas');if(!canvas)return;
    sheet=sheet||buildSheet();glaze=glaze||{sheet:overOf(sheet),fiber:overOf(fiber)};if(glaze.sheet===sheet)glaze.flat=true;
    var g=canvas.getContext('2d'),v=rim;rim=1;hold++;g.save();g.setTransform(1,0,0,1,0,0);g.filter='none';g.globalCompositeOperation=glaze.flat?'multiply':'source-over';
    if(v>0){g.globalAlpha=v;rawDraw.call(g,glaze.sheet,0,0,canvas.width,canvas.height);}if(v<1){g.globalAlpha=1-v;rawDraw.call(g,glaze.fiber,0,0,canvas.width,canvas.height);}g.restore();hold--;
  }
  var raf=global.requestAnimationFrame;
  if(raf)global.requestAnimationFrame=function(fn){return raf.call(global,function(t){cutTick++;fn(t);try{finish();}catch(e){}});};
  global.HapilInk.finish=finish;
})(window);
