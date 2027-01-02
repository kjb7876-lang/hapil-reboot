/* 동방식 시스템의 화면 표시층(2026-11-20, docs/v43/touhou-systems.md). 그리기와 기록만 한다. 판정·점수는 src/arcade-v43.js 가 정한다.
   - 수집선: 하트가 떠 있을 때 '이 위에서 모두 거둔다'는 선을 보인다.
   - 보스 위치 표식: 화면 맨 아래에 보스의 가로 자리를 찍는다(영웅만 보고 있어도 사격을 맞출 수 있게). 플레이어를 돕는 표시라 인주색.
   - 봉인 보너스: 이름 붙은 패턴 아래에 지금 받을 수 있는 값이 줄어드는 것을 보이고, 봉인하면 낙관(도장)이 찍힌다.
   - 받은 값: 하트를 거둔 자리에 값이 뜬다. 최대값은 금빛.
   다른 게임의 그림·글꼴·연출은 쓰지 않았다(원리만). */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilSpirit=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  function localText(source,params){
    if(global.HapilI18n&&global.HapilI18n.text)return global.HapilI18n.text(source,params);
    return params?source.replace(/\{(\w+)\}/g,function(key,k){return params[k]===undefined?key:params[k];}):source;
  }
  var W=360,H=640,TAU=Math.PI*2,VERMILION='#a8382a',GOLD='#ffd86a',PAPER='#f6ead2',INK='rgba(20,16,14,.78)';
  var SERIF='"HapilSerif","Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",serif',SANS='system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  var BOOK_KEY='hapil-arcade-v43-spellbook',POPUP_CAP=24,POPUP_TICKS=42,STAMP_TICKS=132,MISS_TICKS=84,LINE_INTRO=300;
  var book=null,popups=[],stamp=null,lineGlow=0,lineSeen=0,lineAge=0,lineReach=0,lineShows=0,noteK=0,noteSide=0,bonusShown=-1,cleanSeg=-1,lostAt=-1e9,LABEL_TICKS=150,LOST_TICKS=36;
  function finite(n,d){return typeof n==='number'&&isFinite(n)?n:d;}
  function comma(n){n=Math.max(0,Math.floor(finite(n,0)));return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
  function loadBook(){if(book)return book;book={};try{var raw=global.localStorage&&global.localStorage.getItem(BOOK_KEY),v=raw?JSON.parse(raw):null;if(v&&typeof v==='object'&&!Array.isArray(v))Object.keys(v).slice(0,400).forEach(function(k){var e=v[k];if(Array.isArray(e)&&e.length===2&&e[0]>=0&&e[1]>=0&&e[1]<=e[0])book[k]=[Math.floor(e[0]),Math.floor(e[1])];});}catch(e){book={};}return book;}
  function saveBook(){try{if(global.localStorage)global.localStorage.setItem(BOOK_KEY,JSON.stringify(book));}catch(e){}}
  function entry(name,difficulty){var b=loadBook(),k=(difficulty||'normal')+'|'+name;return b[k]||(b[k]=[0,0]);}
  /* 패턴별 봉인 기록: [도전, 봉인]. 난이도마다 따로 센다. */
  function history(name,difficulty){var b=loadBook(),e=b[(difficulty||'normal')+'|'+name];return e?[e[0],e[1]]:[0,0];}
  /* 낙관 자리: 쓰러지는 보스와 영웅을 가리지 않는 높이. 보스가 내려와 있으면 그 위, 아니면 그 아래. */
  function stampY(s){var b=s.boss||{},by=finite(b.down?b.down.y:b.y,120),y=by>236?128:by+124;if(Math.abs(y-s.player.y)<70)y=by>236?by+110:128;return Math.max(110,Math.min(H-170,y));}
  /* 낙관 그림(tools/build-seal-v43.py 가 구운 직접 그린 그림). 아직 못 받았으면 코드로 그린 네모 낙관으로 대신한다. */
  var SEAL_SRC='media/arcade-v43/seal-v43.webp',sealImg=null;
  function seal(){if(sealImg===null&&global.Image&&global.document){sealImg=new global.Image();sealImg.decoding='async';sealImg.src=SEAL_SRC;}return sealImg&&sealImg.complete&&sealImg.naturalWidth?sealImg:null;}
  var lifePop=null,LIFE_POP_TICKS=90,LIFE_POP_DELAY=16,LIFE_FLY=26;
  function reset(){seal();jack=null;lifePop=null;popups.length=0;stamp=null;lineGlow=0;lineSeen=0;lineAge=0;lineReach=0;lineShows=0;noteK=0;noteSide=0;bonusShown=-1;cleanSeg=-1;lostAt=-1e9;}
  var sound=null;function useSound(fn){sound=typeof fn==='function'?fn:null;}
  function onEvent(e,s,A){
    if(!s)return;
    if(e==='jackpot'&&s.lastJackpot){startJackpot(s,s.lastJackpot,sound);return;}
    if(e==='lifeHeart'&&s.lastLifeHeart){lifePop={got:s.lastLifeHeart.got,x:s.lastLifeHeart.x,t0:s.tick};return;} // 서하 보스 격파 큰 하트(사용자 11-20): 받은 것을 영웅 위에 크게 띄운다
    if(e==='card'){var seg=A.SEGMENTS[s.seg];if(seg&&seg.name&&!s.bossOnly&&!s.spellOnly){entry(seg.name,s.mode||s.difficulty)[0]++;saveBook();}}
    else if(e==='capture'&&s.lastCapture){var c=s.lastCapture;if(c.name&&!s.bossOnly&&!s.spellOnly){var en=entry(c.name,s.mode||s.difficulty);if(en[1]<en[0])en[1]++;saveBook();}
      stamp={ok:true,bonus:c.bonus,tick:s.tick,pieces:s.pieces,of:A.LIFE_PIECES,gift:s.pieces===0,got:c.gift||'',y:stampY(s)};}
    else if(e==='captureMiss'&&stamp&&stamp.ok)stamp=null; // 놓친 패턴은 가운데에 따로 알리지 않는다(이름 아래 줄이 이미 회색): 못한 것을 되풀이해 띄우지 않는다
  }
  /* 엔진이 쌓아 둔 '받은 값'을 화면 목록으로 옮긴다(엔진 목록은 비운다). */
  function consume(s){
    var g=s.gets;if(!g||!g.length)return;
    // 한 틱에 여럿을 거두면 한 줄로 묶는다(영웅 자리에 숫자가 겹쳐 쌓이지 않게): 합계와 개수.
    var sum=0,n=0,top=true,x=0,y=0;for(var i=0;i+3<g.length;i+=4){sum+=g[i+2];n++;x+=g[i];y+=g[i+1];if(!g[i+3])top=false;}
    g.length=0;if(!n)return;if(top)lineGlow=1;if(s.hue&&s.hue.until&&s.tick<s.hue.until)return; // 만개 중에는 꽃송이 수만 센다(점수는 그대로 오른다): 영웅 머리 위에서 숫자 둘이 다투지 않게
    var last=popups[popups.length-1];if(last&&last.t<24&&last.top===top){last.v+=sum;last.n+=n;last.t=Math.min(last.t,6);return;} // 줄줄이 빨려 오는 하트는 같은 숫자에 더한다
    if(popups.length>=POPUP_CAP)popups.shift();popups.push({x:x/n,y:y/n,v:sum,n:n,top:top,t:0});
  }
  function raw(Ink,d){if(Ink&&Ink.raw)Ink.raw(d);}
  /* 격파 잭팟(사용자 11-20 "보스를 잡으면 … 하트를 많이 주도록(잭팟느낌나게)"). 점수는 엔진이 이미 더했다(s.lastJackpot). 여기서는 그 하트 n개가
     쓰러진 자리 발치에서 분수처럼 솟구쳤다가 영웅에게 줄줄이 빨려 들어오며, 들어올 때마다 '하트 ×k'와 합계가 오른다. 하트 모양은 줍는 하트 그대로(사용자 11-14),
     둘레 빛과 숫자는 금빛(인주색은 쓰지 않는다: 돕는 예고·하트 자체의 색 몫). 쓰러지는 보스 몸을 가리지 않게 발치 아래에서 솟고, 보스가 먹으로 스미기 시작한 뒤 터진다. */
  var JACK_START=34,JACK_DROP=46,JACK_TAIL=96,JACK_LEAVE=16,jack=null;
  function rnd(i,k){var v=Math.sin(i*12.9898+k*78.233)*43758.5453;return v-Math.floor(v);}
  function startJackpot(s,j,play){var n=Math.max(0,Math.min(60,j.n|0)),mid=!!j.mid,x0=Math.max(30,Math.min(W-30,finite(j.x,W/2))),y0=Math.max(70,Math.min(H-220,finite(j.y,140)+JACK_DROP)),hs=[];
    for(var i=0;i<n;i++){var a=rnd(i,1),b=rnd(i,2),c=rnd(i,3);hs.push({d:JACK_START+i*(mid?3:1.4),x:x0+(a-.5)*18,y:y0,vx:(a-.5)*(mid?8:13)+(c-.5)*2,vy:-(1.6+b*(mid?2.4:3)),home:(mid?32:24)+(i%5)*2+c*5,st:0,age:0,k:.85+b*.3,r:(c-.5)*.5});}
    // 격파 필살기 보상(사용자 11-20): 받은 개수만큼 ✦ 별이 하트보다 조금 늦게, 더 크게 솟아 영웅에게 날아든다. 최대치라 못 받은 몫은 표에 '가득'으로만 알린다
    var bn=Math.max(0,Math.min(7,j.bombs|0)),bs=[];for(i=0;i<bn;i++){var e=rnd(i,7);bs.push({d:JACK_START+10+i*5,x:x0+(i-(bn-1)/2)*20,y:y0-6,vx:(i-(bn-1)/2)*1.6+(e-.5),vy:-(6.2+e*1.2),home:24,st:0,age:0});}
    jack={stage:s.stageIndex,n:n,mid:mid,worth:j.worth|0,total:j.total|0,x:x0,y:y0,t:0,got:0,hs:hs,last:-99,play:typeof play==='function'?play:null,done:-1,
      bs:bs,bgot:0,bwant:Math.max(0,j.bombsWanted|0),bfull:!!j.bombsFull,bkind:j.bombKind||'',bglow:0};
    if(jack.play)jack.play('seal',x0);}
  function stepJackpot(p){var J=jack;J.t++;if(J.t===JACK_START&&J.play)J.play(J.mid?'item':'charge',J.x);
    for(var i=0;i<J.hs.length;i++){var q=J.hs[i];if(q.st===2||J.t<q.d)continue;q.age++;
      if(q.age<q.home){q.vy+=.24;q.vx*=.985;q.x+=q.vx;q.y+=q.vy;if(q.x<24||q.x>W-24){q.vx=-q.vx*.6;q.x=Math.max(24,Math.min(W-24,q.x));}q.st=0;}
      else{var dx=p.x-q.x,dy=p.y-q.y,d=Math.sqrt(dx*dx+dy*dy),sp=Math.min(19,4+(q.age-q.home)*.9);q.st=1;
        if(d<=sp+6){q.st=2;J.got++;J.glow=1;if(J.play&&J.t-J.last>=3){J.last=J.t;J.play('item',p.x);}if(J.got===J.n)J.done=J.t;}
        else{q.vx=dx/d*sp;q.vy=dy/d*sp;q.x+=q.vx;q.y+=q.vy;}}}
    for(i=0;i<J.bs.length;i++){q=J.bs[i];if(q.st===2||J.t<q.d)continue;q.age++;
      if(q.age<q.home){q.vy+=.3;q.vx*=.97;q.x+=q.vx;q.y+=q.vy;q.x=Math.max(24,Math.min(W-24,q.x));}
      else{dx=p.x-q.x;dy=p.y-q.y;d=Math.sqrt(dx*dx+dy*dy);sp=Math.min(16,3+(q.age-q.home)*.8);q.st=1;
        if(d<=sp+6){q.st=2;J.bgot++;J.bglow=1;if(J.play)J.play('seal',p.x);}else{q.vx=dx/d*sp;q.vy=dy/d*sp;q.x+=q.vx;q.y+=q.vy;}}}
  }
  /* 필살기 별: 네 갈래 빛(HUD 의 ✦ 과 같은 모양·같은 옥빛). 짙은 테두리 + 밝은 속으로 한지 위에서도 또렷하게 */
  function star(ctx,x,y,r,rot,a,c){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.beginPath();for(var k=0;k<16;k++){var rr=k%2?r*.32:(k%4?r*.58:r),an=k*Math.PI/8;ctx[k?'lineTo':'moveTo'](Math.sin(an)*rr,-Math.cos(an)*rr);}ctx.closePath(); // 큰 꼭지 넷 + 짧은 대각 꼭지 넷: 작은 크기에서도 십자로 읽히지 않는 별빛(심사 11-20)
    ctx.globalAlpha=a;ctx.lineJoin='round';ctx.lineWidth=2.2;ctx.strokeStyle='#1d4f3f';ctx.stroke();ctx.fillStyle=c?c.jadeFill:'#7dffb0';ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='rgba(236,255,244,.95)';ctx.stroke();ctx.restore();}
  /* 금박 조각(12-24 AAA 점검): 하트마다 두른 금색 동그라미가 아이콘처럼 보여, 그림 재료인 금종이 조각을 하트 뒤에 붙인다.
     세 조각을 한 번만 구워 두고 돌려 쓴다. 옥빛 먹 튐(필살기 보상)도 같은 때 먹 튐 그림에서 물들여 굽는다. 못 만들면 예전 그림. */
  var foil=null,jadeArt=null;
  function bakeFoil(){
    if(foil!==null)return foil;foil=false;var d=global.document,out=[],n,k,g,c;if(!d||!d.createElement)return foil;
    /* 찢어 붙인 금박의 살결(1-1 5차 심사: 세모 면으로 접은 금색이 다면체 보석처럼 보였다): 가장자리는 잘게 찢기고, 속은 잔주름과 얼룩, 군데군데 벗겨진 자리로 이룬다 */
    var N=112,H=N/2,data,D,x,y,i,A,R,q,e,v,w,t;
    function grid(ix,iy,z){var h=Math.sin(ix*127.1+iy*311.7+z*74.7)*43758.5453;return h-Math.floor(h);}
    function field(px,py,z){var ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);var a=grid(ix,iy,z),b=grid(ix+1,iy,z),c2=grid(ix,iy+1,z),d2=grid(ix+1,iy+1,z);return a+(b-a)*fx+(c2-a)*fy+(a-b-c2+d2)*fx*fy;}
    function step(a,b,v){v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v);}
    try{for(n=0;n<3;n++){c=d.createElement('canvas');c.width=c.height=N;g=c.getContext('2d');data=g.createImageData(N,N);D=data.data;
      for(y=0;y<N;y++)for(x=0;x<N;x++){i=(y*N+x)*4;A=Math.atan2(y-H,(x-H)*(1+.16*(n-1)));R=Math.sqrt((x-H)*(x-H)*(1+.3*(n-1)*.5)+(y-H)*(y-H));
        q=N*(.3+.1*field(Math.cos(A)*1.6+9,Math.sin(A)*1.6+9,n*7+1))+N*.075*(field(x*.16,y*.16,n+11)-.5)*2+N*.03*(field(x*.55,y*.55,n+17)-.5)*2; // 찢긴 가장자리
        e=step(1.2,-1.2,R-q);if(e<=0)continue;
        v=field(x*.075+y*.03,y*.06-x*.025,n+21)*.5+field(x*.19+y*.11,y*.17-x*.09,n+31)*.32+field(x*.6,y*.6,n+41)*.18; // 얼룩
        w=1-Math.abs(field(x*.1-y*.07,x*.06+y*.11,n+51)*2-1);w=Math.pow(w,7);t=1-Math.abs(field(x*.13+y*.02,y*.14-x*.05,n+61)*2-1);t=Math.pow(t,9); // 잔주름: 밝은 등성이와 어두운 골
        v=Math.max(0,Math.min(1,(v-.24)*1.75))+.34*w-.3*t-.1*(x+y-N)/N;v=Math.max(0,Math.min(1,v));
        D[i]=150+103*v;D[i+1]=98+134*v;D[i+2]=22+138*v*v;
        D[i+3]=255*e*(1-.82*step(.7,.84,field(x*.21,y*.21,n+71))*step(q*.45,q*.95,R));} // 벗겨진 자리는 바깥쪽에만
      g.putImageData(data,0,0);
      for(k=0;k<9;k++){var fa=rnd(k,n+80)*TAU,fr=N*(.42+rnd(k,n+90)*.06),fs=.8+rnd(k,n+95)*1.7;g.globalAlpha=.85;g.fillStyle=k%3?'#d9a531':'#f2d77c';g.beginPath();g.ellipse(H+Math.cos(fa)*fr,H+Math.sin(fa)*fr,fs*1.4,fs*.7,fa*2.3,0,TAU);g.fill();} // 둘레로 떨어진 부스러기
      out.push(c);}foil=out;}catch(e){foil=false;}
    return foil;
  }
  function leaf(ctx,x,y,size,i,turn,a){var F=bakeFoil();if(!F)return;ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.rotate(i*1.7+turn*.35);ctx.scale(.72+.28*Math.abs(Math.cos(turn+i)),1);ctx.drawImage(F[i%3],-size/2,-size/2,size,size);ctx.restore();} // 얇은 조각이 뒤집히며 반짝인다
  function bloom(ctx,x,y,r,rot,a,c){ // 필살기 보상: 옥빛 먹 튐(폭탄 단추와 같은 색)
    var F=global.HapilInkFx;
    if(!jadeArt&&c.paper&&F&&F.ready&&F.ready()&&global.document&&global.document.createElement){try{
      var k=global.document.createElement('canvas'),g=k.getContext('2d');k.width=k.height=128;F.put(g,'splat~',64,64,106,{alpha:.9});var t=global.document.createElement('canvas'),q=t.getContext('2d');t.width=t.height=128;F.put(q,'burst',64,64,96);F.put(q,'splat',64,64,62);
      q.globalCompositeOperation='source-atop';q.globalAlpha=.9;q.fillStyle=c.jadeFill;q.fillRect(0,0,128,128);g.drawImage(t,0,0);jadeArt=k;}catch(e){}}
    if(!jadeArt||!c.paper){star(ctx,x,y,r,rot,a,c);return;}
    ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.rotate(rot);ctx.drawImage(jadeArt,-r*1.5,-r*1.5,r*3,r*3);ctx.restore();
  }
  function drawJackpot(ctx,s,c,heart,playing){
    var J=jack,p=s.player;if(!J)return;if(playing)stepJackpot(p);
    if(J.done>=0&&s.stageIndex!==J.stage)J.done=Math.min(J.done,J.t-JACK_TAIL+JACK_LEAVE); // 다음 스테이지가 시작되면 표는 바로 걷힌다: 새 맵에 앞 스테이지의 쪽지가 남아 있었다(12-25 심사)
    if(J.done>=0&&J.t-J.done>JACK_TAIL){jack=null;return;}
    var i,q,z=J.mid?24:30,gold=c.paper&&bakeFoil();
    // 들어올 때마다 영웅 둘레가 금빛으로 한 번씩 부푼다(줄줄이 들어오면 빛이 이어진다)
    if(J.glow>0){var gl=J.glow;if(gold){for(i=0;i<5;i++){var ga=i*2.4+J.t*.03,gd=20+(1-gl)*26;leaf(ctx,p.x+Math.cos(ga)*gd,p.y-4+Math.sin(ga)*gd*.8,5+7*gl,i,J.t*.2,gl);}}else{ctx.globalAlpha=gl*.8;ctx.strokeStyle='#e8b530';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,18+(1-gl)*20,0,TAU);ctx.stroke();}var gg=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,30+gl*16);gg.addColorStop(0,'rgba(255,232,150,.85)');gg.addColorStop(1,'rgba(255,216,106,0)');ctx.globalAlpha=gl*.7;ctx.fillStyle=gg;ctx.fillRect(p.x-48,p.y-48,96,96);if(playing)J.glow=Math.max(0,gl-.07);}
    // 터지는 순간: 발치에서 금빛 고리가 퍼지고 빛이 번진다
    var ft=J.t-JACK_START;if(ft>=0&&ft<44){var u=ft/44;ctx.globalAlpha=(1-u)*.55;var gr=ctx.createRadialGradient(J.x,J.y,0,J.x,J.y,30+u*70);gr.addColorStop(0,'rgba(255,226,140,.9)');gr.addColorStop(1,'rgba(255,216,106,0)');ctx.fillStyle=gr;ctx.fillRect(J.x-110,J.y-110,220,220);
      if(gold){for(i=0;i<(J.mid?12:20);i++){var fa=i*2.399+.4,fd=(24+(J.mid?70:120)*(.45+.55*rnd(i,11)))*(1-(1-u)*(1-u));leaf(ctx,J.x+Math.cos(fa)*fd,J.y+Math.sin(fa)*fd*.62-26*Math.sin(u*Math.PI)+u*u*30,(7+9*rnd(i,12))*(1-u*.45),i,J.t*.16,Math.min(1,(1-u)*1.7));}}
      else{var rx=14+u*(J.mid?70:110),ry=6+u*(J.mid?24:40);ctx.globalAlpha=(1-u)*.9;ctx.strokeStyle='#6e4a10';ctx.lineWidth=5*(1-u)+1.4;ctx.beginPath();ctx.ellipse(J.x,J.y,rx,ry,0,0,TAU);ctx.stroke();ctx.strokeStyle='#ffe08a';ctx.lineWidth=2.4*(1-u)+.6;ctx.beginPath();ctx.ellipse(J.x,J.y,rx,ry,0,0,TAU);ctx.stroke();}} // 두 겹 금빛(짙은 테두리+밝은 속): 한지 위에서도 탁해지지 않게
    for(i=0;i<J.hs.length;i++){q=J.hs[i];if(q.st===2||J.t<q.d)continue;
      var vs=Math.sqrt(q.vx*q.vx+q.vy*q.vy)||1,beat=1+Math.sin(J.t*.35+i)*.08,zz=z*q.k*beat*(q.age<6?.5+q.age/12:1)*(q.st===1?1:1);
      // 꼬리: 날아온 쪽으로 옅은 금빛 잔상 둘(곧게 날아오는 탄과 다르게 빛 알갱이로)
      var tl=q.st===1?4:2;ctx.fillStyle='#e8b530';for(var k=1;k<=tl;k++){if(gold){if(k%2)leaf(ctx,q.x-q.vx/vs*k*9,q.y-q.vy/vs*k*9,zz*.4/k+3,i+k,J.t*.18,.8/k);continue;}ctx.globalAlpha=.34/k;ctx.beginPath();ctx.arc(q.x-q.vx/vs*k*7,q.y-q.vy/vs*k*7,zz*.22/k+1.2,0,TAU);ctx.fill();}
      ctx.globalAlpha=gold?.35:.5;var hg=ctx.createRadialGradient(q.x,q.y,zz*.2,q.x,q.y,zz*.62);hg.addColorStop(0,'rgba(255,236,160,.95)');hg.addColorStop(.8,'rgba(255,220,110,.55)');hg.addColorStop(1,'rgba(255,216,106,0)');ctx.fillStyle=hg;ctx.fillRect(q.x-zz,q.y-zz,zz*2,zz*2);
      if(gold)leaf(ctx,q.x,q.y,zz*1.5,i,J.t*.07,1);else{ctx.globalAlpha=.85;ctx.strokeStyle='#8a5a12';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(q.x,q.y,zz*.5,0,TAU);ctx.stroke();} // 잭팟 하트만 금박을 입는다: 평소 줍는 하트와 구분
      ctx.globalAlpha=1;if(heart){ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r+Math.sin(J.t*.12+i)*.15);ctx.drawImage(heart,-zz*.4,-zz*.4,zz*.8,zz*.8);ctx.restore();}else{ctx.fillStyle='#c9406e';ctx.beginPath();ctx.arc(q.x,q.y,zz*.4,0,TAU);ctx.fill();}}
    // 필살기 별(하트 위에 그린다): 옥빛 꼬리 + 둘레 빛
    for(i=0;i<J.bs.length;i++){q=J.bs[i];if(q.st===2||J.t<q.d)continue;var sv=Math.sqrt(q.vx*q.vx+q.vy*q.vy)||1,sr=(q.age<8?.5+q.age/16:1)*(J.mid?14:17);
      ctx.fillStyle=c.jadeFill;for(k=1;k<=3;k++){ctx.globalAlpha=.3/k;ctx.beginPath();ctx.arc(q.x-q.vx/sv*k*8,q.y-q.vy/sv*k*8,sr*.3/k+1.4,0,TAU);ctx.fill();}
      var sg=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,sr*2.2);sg.addColorStop(0,c.jadeGlow);sg.addColorStop(1,'rgba(90,190,150,0)');ctx.globalAlpha=.6;ctx.fillStyle=sg;ctx.fillRect(q.x-sr*2.2,q.y-sr*2.2,sr*4.4,sr*4.4);
      bloom(ctx,q.x,q.y,sr,J.t*.025*(i%2?-1:1)+i*.4,1,c);}
    if(J.bglow>0){var bgl=J.bglow,big=J.bkind==='chapter'&&J.bgot===J.bs.length?1.5:1;if(c.paper)bloom(ctx,p.x,p.y,(13+(1-bgl)*20)*big,.6,bgl*.8,c);else{ctx.globalAlpha=bgl*.85;ctx.strokeStyle=c.jadeFill;ctx.lineWidth=1+bgl*2;ctx.beginPath();ctx.arc(p.x,p.y,(10+(1-bgl)*24)*big,0,TAU);ctx.stroke();}if(bgl>.6)bloom(ctx,p.x,p.y-26,9,0,(bgl-.6)*2.5,c);if(playing)J.bglow=Math.max(0,bgl-.075);} // 도착: 옥빛 고리가 퍼지고 머리 위에 별이 한 번 번쩍인다. 챕터 막보스의 마지막 별은 고리가 더 크다
    // 영웅 쪽 숫자: 하트가 하나 들어올 때마다 오른다. 영웅 머리 위(받은 값 줄보다 한 칸 위)
    if(J.got>0&&!J.mid&&c.paper){ // 보스의 하트는 결산 쪽지 마지막 줄에 적힌다(haul). 영웅 곁에는 들어오는 개수만 작게
      if(J.done<0){ctx.save();ctx.font='700 14px '+SERIF;ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle=c.halo;var tx2=Math.min(W-40,p.x+20),ty2=p.y-16;ctx.strokeText('×'+J.got,tx2,ty2);ctx.fillStyle=c.text;ctx.fillText('×'+J.got,tx2,ty2);ctx.restore();}
    }else if(J.got>0&&!(J.mid&&c.paper)){var fade=J.done>=0?Math.max(0,Math.min(1,(JACK_TAIL-(J.t-J.done))/24)):1,pop=J.done>=0&&J.t-J.done<10?1+.25*(1-(J.t-J.done)/10):1,
      side=p.x<W/2?1:-1,py=Math.max(118,Math.min(H-150,p.y-22)),title=localText(J.mid?'하트 보상':J.bkind==='chapter'?'챕터 잭팟':'잭팟'),cnt=localText('하트 ×{n}',{n:J.got}),sum='+'+comma(J.got*J.worth),
      bl=J.bwant>0?(J.bs.length?localText(J.bfull?'필살기 +{n} (가득)':'필살기 +{n}',{n:J.bs.length}):localText('필살기 가득')):'',ex=bl?16:0;
      ctx.save();ctx.globalAlpha=fade;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.lineJoin='round';
      ctx.font='700 '+Math.round((J.mid?17:23)*pop)+'px '+SERIF;var w1=ctx.measureText(title).width;ctx.font='700 '+Math.round((J.mid?13:15)*pop)+'px '+SERIF;var w2=ctx.measureText(cnt).width,w3=bl?ctx.measureText(bl).width+18:0,bw=Math.max(w1,w2,w3)+28,px=Math.max(bw/2+6,Math.min(W-bw/2-6,p.x+side*(bw/2+34))); // 하트는 위에서 영웅 머리로 내려온다: 표는 영웅 옆, 넓은 쪽에 둔다
      ctx.globalAlpha=fade*(ex?.96:.9);py-=ex;plate(ctx,px-bw/2,py-(J.mid?36:42),bw,(J.mid?58:66)+ex,8,c);ctx.globalAlpha=fade;
      ctx.font='700 '+Math.round((J.mid?17:23)*pop)+'px '+SERIF;ctx.lineWidth=3;ctx.strokeStyle=c.halo;ctx.strokeText(title,px,py-(J.mid?18:20));ctx.fillStyle=c.gold;ctx.fillText(title,px,py-(J.mid?18:20));
      ctx.font='700 '+Math.round((J.mid?13:15)*pop)+'px '+SERIF;ctx.fillStyle=c.text;ctx.fillText(cnt,px,py);
      ctx.font='700 '+(J.mid?11:12)+'px '+SERIF;ctx.fillStyle=c.gold;ctx.fillText(sum,px,py+(J.mid?14:16));
      if(bl){ctx.font='700 '+(J.mid?12:13)+'px '+SERIF;ctx.lineWidth=3;ctx.strokeStyle=c.halo;var by2=py+(J.mid?30:33);var bw3=ctx.measureText(bl).width,bx=px-9;ctx.strokeText(bl,bx,by2);ctx.fillStyle=c.jade;ctx.fillText(bl,bx,by2);bloom(ctx,bx+bw3/2+11,by2-4.5,7.5,0,fade,c);} // 글자 ✦ 대신 그린 별(글꼴에 따라 십자로 읽히지 않게)
      ctx.restore();}
  }
  /* 중간보스 보상 쪽지: 결산 쪽지와 같은 자리(위쪽 한가운데)에 한 장으로, 탄보다 위에 그린다. 영웅 곁에 두니 남은 탄과 겹치고 시선이 갈라졌다(12-31 4차 심사 네 분야) */
  function drawMid(ctx,s,Ink,playing){
    var J=jack,c=tone(Ink),A=global.HapilArcade;if(!J||!J.mid||!c.paper||J.t<36)return; // 하트가 퍼지고 나면 적는다. 다 모은 뒤에 적으면 곧바로 보스 등장이 덮고(1-1 7차 심사), 터지는 순간에 적으면 불꽃을 덮는다(8차)
    if(A&&A.entrancePhase&&A.entrancePhase(s))J.out=(J.out||0)+(playing?.14:0);if(J.out>=1)return; // 보스가 들어서면 쪽지는 먼저 걷힌다
    var end=J.done>=0?J.t-J.done:-1,fade=end>=0?Math.max(0,Math.min(1,(JACK_TAIL-end)/20)):1,pop=end>=0&&end<10?1+.16*(1-end/10):1,B=global.HapilInkBrush,x,w,a,b,w1,w2,w3,y=92;if(fade<=0)return; // 체력 막대 바로 아래: 불꽃이 핀 자리를 비켜 선다
    J.show=Math.min(1,(J.show||0)+(playing?.12:0));var land=1-Math.pow(1-J.show,3),n='×'+J.n,sum='+'+comma(J.n*J.worth),gift=J.bwant>0?(J.bs.length?localText(J.bfull?'필살기 +{n} (가득)':'필살기 +{n}',{n:J.bs.length}):localText('필살기 가득')):'',title=localText('하트 보상');
    raw(Ink,1);ctx.save();ctx.globalCompositeOperation='source-over';ctx.textBaseline='alphabetic';ctx.textAlign='left';
    ctx.font='700 15px '+SERIF;w1=ctx.measureText(title).width;w2=ctx.measureText(n).width;ctx.font='700 13px '+SERIF;w3=ctx.measureText(sum).width;a=w1+w2+w3+18;b=gift?ctx.measureText(gift).width+26:0;w=Math.min(W-40,Math.max(a,b)+40);x=W/2-w/2;var h=gift?54:36,k=Math.min(1,(w-28)/Math.max(a,b));
    fade*=1-(J.out||0);ctx.globalAlpha=fade*land;ctx.translate(W/2,y-12*(1-land));ctx.rotate(-.012);ctx.scale(pop,pop);plate(ctx,-w/2,-h/2,w,h,5,c);ctx.scale(k,k);
    x=-a/2;var ty=gift?-5:5;ctx.font='700 15px '+SERIF;ctx.fillStyle=c.text;ctx.fillText(title,x,ty);ctx.fillStyle='#8a2f22';ctx.fillText(n,x+w1+9,ty);ctx.font='700 13px '+SERIF;ctx.fillStyle=c.gold;ctx.fillText(sum,x+w1+w2+18,ty);
    if(gift){ctx.fillStyle=c.jade;ctx.fillText(gift,-b/2,17);bloom(ctx,b/2-7,12.5,7,0,fade*land,c);}
    ctx.restore();raw(Ink,-1);
  }
  /* 판 위에 그리는 것(흔들림을 같이 탄다): 수집선 · 받은 값 · 보스 위치 표식 */
  /* 수묵화풍(Ink 있음)에서는 한지 바탕에 먹 글씨·짙은 금빛, 예전 어두운 화면(?ink=0)에서는 어두운 바탕에 밝은 글씨. */
  function tone(Ink){return Ink?{paper:1,plate:'rgba(244,236,218,.9)',edge:'rgba(40,32,26,.55)',text:'rgba(30,24,20,.95)',dim:'rgba(30,24,20,.72)',gold:'#9a6400',halo:'rgba(246,238,220,.95)',jade:'#1d6e50',jadeFill:'#2e8a6a',jadeGlow:'rgba(214,246,228,.85)'}:{plate:INK,edge:'rgba(246,234,210,.4)',text:PAPER,dim:'rgba(246,234,210,.8)',gold:GOLD,halo:'rgba(20,16,14,.9)',jade:'#7dffb0',jadeFill:'#7dffb0',jadeGlow:'rgba(200,255,228,.8)'};}
  function plate(ctx,x,y,w,h,r,c){var B=c.paper&&global.HapilInkBrush;if(B&&B.note){B.note(ctx,x,y,w,h,{seed:r});return;}ctx.fillStyle=c.plate;ctx.strokeStyle=c.edge;ctx.lineWidth=1;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();ctx.stroke();}
  function drawWorld(ctx,s,A,Ink,playing,opt){
    opt=opt||{};var p=s.player,y0=A.AUTO_COLLECT_Y,i,c=tone(Ink);
    raw(Ink,1);ctx.save();ctx.globalCompositeOperation='source-over';
    // 수집선: 하트가 있을 때, 그리고 여정 첫 구간에서 잠깐. 붓글씨 대형이 켜진 판에서는 첫 잡몹 구간에 획·스침·만개만 겪고, 선은 중간보스 다음 구간에서 알려 준다: 첫 30초에 배울 것이 한꺼번에 몰렸다(12-31, 1-1 심사)
    var first=s.stageIndex===0&&!s.results.length&&!!s.glyph,early=first&&(s.stage!=='wave'||s.seg===A.STAGES[0].first)&&lineGlow<=0&&p.y>=y0,intro=s.started!==false&&s.stageIndex===0&&!s.results.length&&!early&&(first?s.stageTick:s.tick)<LINE_INTRO,want=s.itemCount>0||intro||lineGlow>0;
    if(playing){lineSeen+=((want?1:0)-lineSeen)*.12;if(want&&!lineAge&&!early)lineShows++;lineAge=want?lineAge+1:lineSeen<.05?0:lineAge;}
    if(lineSeen>.02&&s.stage!=='lost'&&s.stage!=='won'&&!stamp){ // 낙관이 떠 있는 동안에는 선을 감춘다(낙관 쪽지 뒤로 점선이 지나가지 않게)
      var above=p.y<y0,on=above||lineGlow>0,a=lineSeen*(on?.95:.7)*(opt.dim?.25:1); // dim: 보스가 모습을 바꾸는 동안은 선을 물린다(보스 몸 위로 안내선이 지나가지 않게)
      var bo=s.boss,under=!above&&bo&&bo.present&&s.stage==='card'&&Math.abs(bo.y-y0)<120&&bo.x<300; // 보스 몸이 글을 덮는 자리면 글은 다음 기회로 미룬다
      var la=opt.quiet||opt.dim||stamp||under||early?0:above?1:intro?1:lineShows>2||s.stageIndex>0?0:Math.max(0,Math.min(1,(LABEL_TICKS-lineAge)/30)); // 안내 글은 한 판에 두 번까지만 잠깐. 알림 띠·낙관이 떠 있는 동안에는 숨긴다
      /* 12-24 AAA 점검: 하트가 있는 내내 화면을 가로지르던 검은 점선을 걷었다. 쉬는 동안에는 양 끝에 짧은 붓 자국만 남고,
         영웅이 선 가까이 올라오면 두 획이 가운데로 자라 이어진다. 안내 글이 떠 있을 때와 선이 켜졌을 때는 끝까지 긋는다. */
      var near=on||la>0?1:Math.max(0,Math.min(1,(y0+150-p.y)/90)),B=Ink&&ctx.canvas&&global.HapilInkBrush;
      if(playing)lineReach+=(near-lineReach)*.14;
      if(B&&B.ready&&B.ready()){
        var len=34+(W/2-38)*lineReach;ctx.globalAlpha=a*.95*lineReach; // 멀리 있을 때는 끝동도 남기지 않는다(12-31 심사: 글이 지워진 뒤 남은 찌꺼기로 읽혔다)
        
        B.seg(ctx,5,y0,5+len,y0,2.7,{tone:'ink',under:.7,seed:2,one:true});B.seg(ctx,W-5,y0,W-5-len,y0,2.7,{tone:'ink',under:.7,seed:4,one:true});
        if(on){ctx.globalAlpha=a*.95;ctx.strokeStyle=c.gold;ctx.lineWidth=1.3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(9,y0-.4);ctx.lineTo(9+(W-18)*lineReach,y0-.4);ctx.stroke();}
      }else{
      ctx.lineCap='round';
      if(on){ctx.globalAlpha=a*.5;ctx.strokeStyle=c.text;ctx.lineWidth=1;ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(10,y0+1.6);ctx.lineTo(W-10,y0+1.6);ctx.stroke();} // 금빛 선 아래 가는 먹 밑선: 한지 위에서도 선이 끝까지 보인다
      ctx.globalAlpha=a;ctx.strokeStyle=on?c.gold:c.text;ctx.lineWidth=1.5;ctx.setLineDash([3,6]);ctx.lineDashOffset=on?-(s.tick%18)*.5:0; // 켜진 동안 점선이 흐른다
      ctx.beginPath();ctx.moveTo(10,y0);ctx.lineTo(W-10,y0);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0;
      }
      /* 첫 안내 글은 몹과 탄 위에 얹는다(1-2 14차 심사 UX: 몹과 탄에 가려 못 읽었다). 영웅이 선 위로 올라온 뒤의 글은 제 층에 둔다: 그때는 그 높이에서 탄을 피한다 */
      /* 글자리를 탄이나 몹이 지나면 글이 비켜선다(1-2 17차 심사 UX: 안내 글의 종이가 탄과 몹을 덮었다). 처음에는 덜 붐비는 쪽에 서고, 지나가고 나면 다시 짙어진다 */
      if(la>0&&!above){var busy=[0,0],wide=190,j;for(j=0;j<s.n;j++)if(s.by[j]>y0-36&&s.by[j]<y0+12){if(s.bx[j]<wide)busy[0]++;if(s.bx[j]>W-wide)busy[1]++;}for(j=0;j<s.mobs.length;j++)if(s.mobs[j].y>y0-48&&s.mobs[j].y<y0+26){if(s.mobs[j].x<wide+16)busy[0]++;if(s.mobs[j].x>W-wide-16)busy[1]++;}
        if(playing){if(noteK<.06&&busy[1-noteSide]<busy[noteSide])noteSide=1-noteSide;noteK+=((busy[noteSide]?0:1)-noteK)*(busy[noteSide]?.3:.1);if(noteK<.05)lineAge=Math.max(1,lineAge-1);}la*=noteK;} // 가려 둔 동안은 보여 준 시간으로 치지 않는다
      if(la>.02){var right=!above&&noteSide===1,write=function(ctx){ctx.save();raw(Ink,1);ctx.font='700 11px '+(Ink?SERIF:SANS);ctx.textAlign='left';ctx.textBaseline='alphabetic';var label=localText(above?'모두 거두는 중 · 최대값':'선 위에 위치하는 자, 소소한 행복이 있으리.');
          if(B&&B.note&&B.ready&&B.ready()){ctx.globalAlpha=Math.min(1,a*1.2)*la;var nw=Math.min(W-12,ctx.measureText(label).width+14),nx=right?W-6-nw:6;B.note(ctx,nx,y0-21,nw,20,{seed:3,alpha:.95});} // 몹과 꽃 위에서도 읽히게 찢은 종이를 깐다(1-1 11차 심사: 첫 안내 글이 몹에 묻혔다)
          ctx.globalAlpha=Math.min(1,a*1.3)*la;ctx.lineWidth=3;ctx.strokeStyle=c.halo;var tx=right?W-12-ctx.measureText(label).width:12;ctx.strokeText(label,tx,y0-6);ctx.fillStyle=above?c.gold:c.text;ctx.fillText(label,tx,y0-6);
          if(!B){ctx.textAlign='right';ctx.strokeText('▲',W-12,y0-6);ctx.fillText('▲',W-12,y0-6);}raw(Ink,-1);ctx.restore();};if(opt.late&&!above)opt.late.push(write);else write(ctx);}
    }
    if(playing&&lineGlow>0)lineGlow=Math.max(0,lineGlow-.03);
    if(jack&&opt.hold)jack.t=JACK_START-3;else drawJackpot(ctx,s,c,opt.heart||null,playing); // hold: 보스의 마지막 큰 먹 불꽃을 기다렸다가 그 자리에서 튀어나온다
    // 받은 값: 영웅 머리 위로 띄운다(영웅 그림에 가리지 않게)
    ctx.textAlign='center';ctx.textBaseline='alphabetic';
    for(i=popups.length-1;i>=0;i--){var q=popups[i],u=q.t/POPUP_TICKS;if(playing)q.t++;if(q.t>POPUP_TICKS){popups.splice(i,1);continue;}if(opt.hush)continue;
      ctx.globalAlpha=u<.7?1:(1-u)/.3;ctx.font=(q.top?'800 14px ':'700 12px ')+(Ink?SERIF:SANS);var txt='+'+comma(q.v),sub=q.n>1?' '+localText('{n}개',{n:q.n}):'',half=(ctx.measureText(txt).width+(sub?ctx.measureText(sub).width*.8:0))/2+4;
      var py=Math.max(54,Math.min(q.y,p.y)-46-16*Math.sqrt(u)),px=Math.max(half,Math.min(W-half,q.x));
      ctx.lineJoin='round';ctx.lineWidth=Ink?3:2.6;ctx.strokeStyle=Ink?c.halo:'rgba(44,30,14,.9)';ctx.textAlign='left';var x0=px-half+4,tw=ctx.measureText(txt).width;ctx.strokeText(txt,x0,py);ctx.fillStyle=Ink?(q.top?c.gold:c.text):q.top?'#e8b530':PAPER;ctx.fillText(txt,x0,py);
      if(sub){ctx.font='600 10px '+(Ink?SERIF:SANS);ctx.strokeText(sub,x0+tw,py);ctx.fillStyle=Ink?c.text:PAPER;ctx.fillText(sub,x0+tw,py);}ctx.textAlign='center';} // 합계를 크게, 개수는 작게(합계×개수로 읽히지 않게)
    if(lifePop){var la=s.tick-lifePop.t0-LIFE_POP_DELAY; // 게임 시간 기준(일시정지·느린 기기에서도 같은 박자)
      if(la>LIFE_POP_TICKS)lifePop=null;else if(la>=0){
      /* 서하 보스 격파 큰 하트 = 목숨 +1(심사 1차 7.49 반영): 잭팟 판이 먼저 뜨고 LIFE_POP_DELAY 뒤, 영웅 머리 바로 위에 인주 도장처럼 '찍힌다'
         (1.25배에서 눌려 .92 → 잠깐 멈춤 → 1), 찍히는 순간 인주 점이 튄다. 마지막 LIFE_FLY 틱은 아래 목숨 칸(◆) 쪽으로 작아지며 날아가 스민다.
         돕는 순간이라 인주색(사용자 11-16 규칙), 앞에 목숨 칸과 같은 하트를 붙여 같은 '목숨'으로 읽힌다(먹 화면이 아니면 ◆). 글씨는 화면의 다른 글처럼 명조다 */
      var lt=localText(({life:'목숨 +1',bomb:'목숨 가득 · 필살 +1',score:'목숨·필살 가득 · +10,000'})[lifePop.got]||'목숨 +1'),
        lk=la<5?1.25-.33*(la/5):la<11?.92:la<16?.92+.08*((la-11)/5):1,fly=Math.max(0,(la-(LIFE_POP_TICKS-LIFE_FLY))/LIFE_FLY),fe=fly*fly,
        hx=Math.max(70,Math.min(W-70,p.x-16)),hy=Math.max(78,p.y-46),tx=s.compact?W-50:60,ty=s.compact?8:H-100,lx=hx+(tx-hx)*fe,ly=hy+(ty-hy)*fe,sc=lk*(1-.55*fe);
      ctx.save();ctx.translate(lx,ly);ctx.scale(sc,sc);ctx.globalAlpha=fly>.7?(1-fly)/.3:1;ctx.textAlign='center';ctx.textBaseline='middle';
      if(la>=5&&la<20&&fly===0){var sp=(la-5)/15;ctx.fillStyle='rgba(176,42,28,'+(.55*(1-sp)).toFixed(3)+')';for(var d=0;d<6;d++){var an=d*1.047+.4,rr=22+sp*18+(d%2)*6;ctx.beginPath();ctx.arc(Math.cos(an)*rr*1.6,Math.sin(an)*rr*.55,2.2-(d%3)*.5,0,Math.PI*2);ctx.fill();}} // 찍힐 때 튀는 인주 점(가로로 납작하게)
      var face=(Ink?'700 16px '+SERIF:'800 17px '+SANS),pip=Ink&&opt.heart;ctx.font=face;var tw=ctx.measureText(lt).width;ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='rgba(250,244,230,.92)';ctx.fillStyle='#b02a1c';
      if(pip)ctx.drawImage(pip,-tw/2-13,-9,18,18);else{ctx.font='800 14px '+SANS;ctx.strokeText('◆',-tw/2-6,1);ctx.fillText('◆',-tw/2-6,1);ctx.font=face;}ctx.strokeText(lt,8,0);ctx.fillText(lt,8,0);ctx.restore();}}
    ctx.restore();ctx.globalAlpha=1;raw(Ink,-1);
  }
  /* 화면 고정 표시: 봉인 보너스 줄 · 낙관 */
  function drawHud(ctx,s,A,Ink,opt){
    opt=opt||{};var seg=A.SEGMENTS[s.seg],c=tone(Ink);
    raw(Ink,1);ctx.save();ctx.globalCompositeOperation='source-over';ctx.textBaseline='alphabetic';
    if(s.stage==='card'&&seg&&seg.spell&&!opt.hideBonus){
      var y=opt.bonusY||68,hist=history(seg.name,s.mode||s.difficulty),clean=!!s.spellClean,val=clean?A.spellBonus(s):0;
      if(clean)cleanSeg=s.seg;else if(cleanSeg===s.seg){cleanSeg=-1;lostAt=s.tick;} // 보너스를 잃는 순간 한 번 깜박인다
      var lost=s.tick-lostAt<LOST_TICKS&&((s.tick-lostAt)>>2)%2===0;
      var down=!!(s.cardDown||s.cardEnding); // 체력을 다 깎았다: 값이 굳었고, 남은 공격을 버티면 받는다(외부 심사 11-20)
      var text=clean?localText(down?'봉인 확정 +{n}':'봉인 +{n}',{n:comma(val)}):localText('봉인 놓침'),tail=clean&&down?'  '+localText('버티면 지급'):hist[0]>0&&!s.bossOnly?'  '+localText('기록 {n}/{total}',{n:hist[1],total:hist[0]}):'';
      ctx.font='700 12px '+SANS;var w1=ctx.measureText(text).width;ctx.font='600 10px '+SANS;var w2=ctx.measureText(tail).width,w=w1+w2+16;
      ctx.globalAlpha=down&&clean?.9:.62;plate(ctx,W-12-w,y-13,w,18,9,c);
      ctx.globalAlpha=1;ctx.textAlign='right';ctx.font='600 10px '+SANS;ctx.fillStyle=c.dim;ctx.fillText(tail,W-20,y);
      ctx.font='700 12px '+SANS;ctx.fillStyle=clean?c.gold:lost?c.text:c.dim;ctx.fillText(text,W-20-w2,y);
      bonusShown=val;
    }
    drawDown(ctx,s,c);
    if(!opt.hidePractice&&s.spellOnly&&s.stage!=='won'&&s.stage!=='lost'){ctx.font='700 11px '+SANS;var pt=localText('스펠 연습 · 기록에 넣지 않음'),pw2=ctx.measureText(pt).width+16;ctx.globalAlpha=.92;plate(ctx,12,(opt.bonusY||68)+10,pw2,18,9,c);ctx.globalAlpha=1;ctx.textAlign='left';ctx.fillStyle=c.text;ctx.fillText(pt,20,(opt.bonusY||68)+23);} // 연습 중임을 위쪽 봉인 줄 아래 왼편에 늘 보인다(영웅이 머무는 아래를 가리지 않게, 심사 2차)
    // 보스 위치 표식: 맨 아래 가장자리 눈금(바닥 안개·영웅 빛보다 위에 그려 묻히지 않게 화면 고정층에서). 맞는 동안 옅어지고, 체력이 20% 아래면 깜박인다.
    var b=s.boss;
    if(s.stage==='card'&&b&&b.present&&!s.cardEnding){
      var bx=Math.max(18,Math.min(W-18,finite(b.x,W/2))),hit=s.tick-finite(b.hitTick,-99)<5,low=b.maxHp>0&&b.hp/b.maxHp<=.2,al=hit?.6:1;if(low&&(s.tick>>3)%2)al*=.45;
      ctx.globalAlpha=al;ctx.fillStyle='#b02a1c';ctx.strokeStyle='rgba(250,244,230,.95)';ctx.lineWidth=1.6;ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(bx,H-30);ctx.lineTo(bx+8,H-18);ctx.lineTo(bx+2.2,H-18);ctx.lineTo(bx+2.2,H-1);ctx.lineTo(bx-2.2,H-1);ctx.lineTo(bx-2.2,H-18);ctx.lineTo(bx-8,H-18);ctx.closePath();ctx.fill();ctx.stroke(); // 아래 테두리에 붙은 눈금: 세로 획 + 작은 세모(기존 겹화살 경고와 모양이 다르다)
    }
    if(stamp){
      var age=s.tick-stamp.tick-(stamp.wait||0),life=STAMP_TICKS;
      if(age>life)stamp=null;
      else if(age>=0){
        // 쪽지(한지 띠)가 먼저 깔리고, 낙관이 크게 내려와 그 모서리에 찍힌다(8틱). 찍히는 순간 인주가 튄다. 끝에 옅어진다.
        var k=age<8?1.9-.9*(age/8):age<14?1-.06*(1-(age-8)/6):1,fade=age>life-24?(life-age)/24:1,cx=W/2-62,cy=opt.toast?Math.max(stamp.y,208):stamp.y,sz=50*k,art=seal(),tx=cx+38,pw=stamp.gift?(stamp.got==='score'?200:162):128;
        ctx.globalAlpha=fade*Math.min(1,age/6)*.94;plate(ctx,cx+8,cy-25,pw+26,50,4,c);
        ctx.globalAlpha=fade*Math.min(1,age/6);ctx.textAlign='left';ctx.font='700 17px '+SERIF;ctx.fillStyle=c.text;var sealLabel=localText('봉인');ctx.fillText(sealLabel,tx,cy-4);var labelWidth=ctx.measureText(sealLabel).width;ctx.font='700 17px '+SANS;ctx.fillStyle=c.gold;ctx.fillText('+'+comma(stamp.bonus),tx+labelWidth+8,cy-4);
        ctx.font='600 11px '+SANS;ctx.fillStyle=c.dim;ctx.fillText(stamp.gift?localText('조각이 모였다 · {reward}',{reward:localText({life:'목숨 +1',bomb:'필살 +1',score:'목숨·필살 가득 · 10,000점'}[stamp.got]||'목숨 또는 필살 +1')}):localText('봉인 조각 {n} / {total}',{n:stamp.pieces,total:stamp.of}),tx,cy+14,Math.min(pw-12,W-tx-8));
        if(age>=8&&age<34){var su=(age-8)/26;ctx.fillStyle='#b02a1c';ctx.globalAlpha=fade*(1-su)*.85;for(var d=0;d<9;d++){var an=d*2.399+.6,rr=30+su*16+(d%3)*5;ctx.beginPath();ctx.arc(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr*.9,1.2+(d%3)*.9,0,TAU);ctx.fill();}}
        ctx.globalAlpha=fade*(age<8?.4+.6*age/8:1);ctx.translate(cx,cy);ctx.rotate(-.1);
        if(art)ctx.drawImage(art,-sz*.62,-sz*.62,sz*1.24,sz*1.24);
        else{ctx.fillStyle=VERMILION;if(ctx.roundRect){ctx.beginPath();ctx.roundRect(-sz/2,-sz/2,sz,sz,sz*.14);ctx.fill();}else ctx.fillRect(-sz/2,-sz/2,sz,sz);
        ctx.strokeStyle='rgba(246,234,210,.9)';ctx.lineWidth=1.4*k;ctx.strokeRect(-sz/2+3*k,-sz/2+3*k,sz-6*k,sz-6*k);
        ctx.fillStyle=PAPER;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.round(28*k)+'px '+SERIF;ctx.fillText('封',0,1.5*k);}
        ctx.rotate(.1);ctx.translate(-cx,-cy);ctx.textBaseline='alphabetic';
      }
    }
    ctx.restore();ctx.globalAlpha=1;raw(Ink,-1);
  }
  /* 체력 소진 알림(외부 심사 11-20 "보스 체력을 다 깎은 순간을 명확히"): 소진한 틱부터 1.6초 동안 보스 아래에 먹 붓 띠와 '격파'를 띄운다.
     감싸는 원은 쓰지 않는다(사용자 11-15). 띠는 가로 붓질 한 획 + 글씨. 뒤 1초에 걸쳐 옅어지고, 그 뒤에는 위쪽 봉인 줄('봉인 확정')이 이어 알린다. */
  var DOWN_TICKS=96;
  function drawDown(ctx,s,c){
    var b=s.boss;if(s.stage!=='card'||!s.cardDown||!b||!b.present||global.HapilArcade&&global.HapilArcade.finalPhase&&!global.HapilArcade.finalPhase(s))return;var age=s.tick-s.cardDown;if(age<0||age>DOWN_TICKS)return;
    var by=finite(b.y,120),y=Math.max(96,Math.min(H-200,by+(by>236?-118:132))),k=age<6?age/6:1,fade=age>DOWN_TICKS-36?(DOWN_TICKS-age)/36:1,wide=Math.min(1,age/8);
    ctx.save();ctx.globalAlpha=fade*.96;ctx.fillStyle=c.plate;ctx.strokeStyle=c.edge;ctx.lineWidth=1.4; // 붓 띠: 가운데가 두껍고 양끝이 가는 한 획
    var half=128*wide;ctx.beginPath();ctx.moveTo(W/2-half,y+4);ctx.quadraticCurveTo(W/2,y-24,W/2+half,y+2);ctx.quadraticCurveTo(W/2,y+38,W/2-half,y+4);ctx.fill();ctx.stroke();
    ctx.globalAlpha=fade*.55;ctx.fillStyle=c.text;for(var q=0;q<5;q++){var qx=W/2-half+q*half*.5,qy=y+30-Math.abs(q-2)*4;ctx.fillRect(qx-1,qy,2+((q*7)%3),1.4);} // 붓 끝 비백 몇 점
    if(age<20){var bx2=finite(b.x,W/2);ctx.globalAlpha=(1-age/20)*.7;for(var d=0;d<7;d++){var an=d*2.399+.3,rr=20+age*2.2+(d%3)*6;ctx.beginPath();ctx.ellipse(bx2+Math.cos(an)*rr,by+Math.sin(an)*rr*.7,2.4-(d%3)*.5,1.6,an,0,TAU);ctx.fill();}} // 소진 순간 보스 둘레로 먹물이 튄다(고리 아님, 흩어진 점)
    ctx.globalAlpha=fade*k;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.round(20+6*(1-k))+'px '+SERIF;ctx.lineWidth=3;ctx.strokeStyle=c.halo;ctx.fillStyle=c.text;
    var clean=!!s.spellClean&&s.bonusLock>0,t1=localText('격파 · 마지막 공격');ctx.strokeText(t1,W/2,y-1);ctx.fillText(t1,W/2,y-1);
    ctx.font='700 12px '+SANS;ctx.lineWidth=2.4;var t2=clean?localText('끝까지 버티면 봉인')+' ':localText('남은 공격이 끝나면 쓰러진다'),t3=clean?'+'+comma(s.bonusLock):'',w2=ctx.measureText(t2).width,w3=ctx.measureText(t3).width,x2=W/2-(w2+w3)/2;ctx.textAlign='left';ctx.strokeText(t2,x2,y+19);ctx.fillStyle=c.text;ctx.fillText(t2,x2,y+19);if(t3){ctx.strokeText(t3,x2+w2,y+19);ctx.fillStyle=c.gold;ctx.fillText(t3,x2+w2,y+19);}
    ctx.restore();ctx.textBaseline='alphabetic';
  }
  /* 스테이지 결산 한 줄(알림 띠 아래 줄) */
  function tally(result){if(!result)return '';var out=[];if(result.spells>0)out.push(localText('봉인 {n}/{total}',{n:result.captures||0,total:result.spells}));if(result.graze>=0)out.push(localText('스침 {n}',{n:result.graze}));if(result.bonus>0)out.push(localText('결산 +{n}',{n:comma(result.bonus)}));return out.join(' · ');}
  function haul(){return jack&&!jack.mid&&jack.got>0?{got:jack.got,n:jack.n,sum:jack.got*jack.worth,bombs:jack.bs.length,full:jack.bwant>0&&!jack.bs.length,busy:jack.done<0}:null;}
  return {SEAL_SRC:SEAL_SRC,haul:haul,useSound:useSound,onEvent:onEvent,consume:consume,drawWorld:drawWorld,drawMid:drawMid,drawHud:drawHud,reset:reset,history:history,tally:tally,comma:comma,BOOK_KEY:BOOK_KEY,
    state:function(){return {jackpot:jack?{n:jack.n,got:jack.got,t:jack.t,bombs:jack.bs.length,bombsGot:jack.bgot,bombsWanted:jack.bwant}:null,popups:popups.length,stamp:stamp?{ok:stamp.ok,bonus:stamp.bonus}:null,line:lineSeen,bonus:bonusShown};}};
});
