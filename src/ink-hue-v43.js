/* 채색·만개의 화면(2026-12-30). 규칙은 src/arcade-hue-v43.js(엔진), 이 파일은 그리기만 한다.
 *   바탕  : 먹 배경에 담채가 스민다. 단계가 오르면 영웅 자리에서 물감이 번져 나가고, 맞으면 색이 영웅 쪽으로 빨려 들어가 마른다.
 *   길가  : 색이 짙어질수록 양옆에 그 부의 꽃이 한 송이씩 핀다(꽃이 곧 게이지다). 맞으면 오므라들며 꽃잎이 떨어진다.
 *   자국  : 탄을 스친 자리에 물감이 한 방울 번진다.
 *   영웅  : 발밑의 물감이 넓어지고, 쏘는 탄에 꽃잎이 실린다.
 *   만개  : 둘레의 탄이 꽃잎이 되어 적에게 날아간다. 고리로 두르지 않고 꽃잎이 소용돌이친다.
 * 적 탄은 늘 이 모든 것 위에 그린다. 붉은 인주색은 쓰지 않는다(위험·도움 신호 전용). 그림은 tools/build-hue-flowers-v43.py 가 만든다. */
(function(global){
  'use strict';
  var TAU=Math.PI*2,W=360,H=640,CELL=128,PET=40,BASE='media/arcade-v43-hue/',FRAMES=5;
  /* 부마다 꽃(k 주, m 곁)과 물감. c: 양옆 물감 셋, l: 가운데 길에 스미는 둘.
     길에는 분홍·주홍을 쓰지 않는다: 맞을 자리를 알리는 인주색 예고와 섞인다(12-30 첫 화면에서 23스테이지 예고 띠가 분홍 바탕에 묻혔다) */
  var PARTS=[
    {k:0,m:6,c:['#dc9bd2','#6cc3a6','#6a9ad6'],l:['#a9e0cc','#b3d6f2'],b:'#b04c8e'}, // 1 매화
    {k:1,m:0,c:['#c583d6','#9cc65c','#f0c052'],l:['#d3e8a4','#f6e3a0'],b:'#9a3f86'}, // 2 모란
    {k:2,m:5,c:['#9482e0','#5fb0e2','#c79ae0'],l:['#b8d6f6','#cfc6f6'],b:'#5f4fb8'}, // 3 도라지
    {k:3,m:0,c:['#f0b73c','#7cb886','#4fa39a'],l:['#f8e39a','#bfe3c8'],b:'#a8741a'}, // 4 국화
    {k:4,m:5,c:['#dba0d8','#43b3a2','#74bce8'],l:['#a6e4d6','#b8def4'],b:'#b3558f'}, // 5 연꽃
    {k:5,m:2,c:['#7492e8','#66c9d8','#b694e4'],l:['#b4e2ee','#c4cef8'],b:'#3f5fb8'}, // 6 수국
    {k:6,m:4,c:['#d3a5e0','#7fb0e4','#a6d284'],l:['#c0e0f6','#cdeab6'],b:'#a85a9c'}, // 7 벚꽃
    {k:7,m:6,c:['#5cc0e6','#cf94ea','#f6cc5e'],l:['#b6e6f4','#f4e6a8'],b:'#2f7fa8'}  // 8 몽환화
  ];
  var img={},want=0,got=0;
  function start(done){ // 그림 세 장. 없으면 조용히 아무것도 그리지 않는다(규칙은 그대로 돈다)
    if(want||typeof Image==='undefined')return;
    ['flowers','petals','dabs'].forEach(function(k){want++;var im=new Image();im.onload=function(){img[k]=im;got++;if(done)done();};im.src=BASE+k+'.webp?v=20270106-bloom';});
  }
  function ready(){return want>0&&got===want;}
  function make(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
  function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
  function seeded(n){var x=(n*2654435761+97)>>>0;return function(){x=(Math.imul(x,1664525)+1013904223)>>>0;return ((x>>>8)&65535)/65536;};}
  function clamp(v){return v<0?0:v>1?1:v;}
  function ease(t){t=clamp(t);return 1-(1-t)*(1-t)*(1-t);}
  function raw(k){var I=global.HapilInk;if(I&&I.raw)I.raw(k);}

  var st={stage:-1,part:0,seed:0,map:null,cur:null,curLv:-1,prev:null,wave:null,src:null,dabs:[],marks:[],flowers:[],loose:[],rush:0,shown:0,count:0,countPunch:0,countUntil:0,countAt:null,bloom:0,v:0,tall:0,hurtAt:0,readyPulse:0,wide:0,aura:56};
  function reset(){st.dabs.length=st.loose.length=st.marks.length=0;st.wave=null;st.bloom=0;st.count=0;st.countUntil=0;st.stage=-1;st.readyPulse=0;}
  function partOf(s,stages){var g=stages[s.stageIndex];return Math.max(0,Math.min(7,(g&&g.part||1)-1));}

  /* ── 바탕: 먹 배경 한 장에 단계별 담채를 입혀 둔다. 매 틱 덧칠하지 않고 단계가 바뀔 때만 한 번 굽는다 ── */
  function hueMap(index,part){
    var w=90,h=176,c=make(w,h),g=c.getContext('2d'),r=seeded(index*31+7),P=PARTS[part],side=P.c.map(rgb),lane=P.l.map(rgb),i;
    function spot(x,y,q,k,a){for(var d=-1;d<2;d++){var gr=g.createRadialGradient(x,y+d*h,0,x,y+d*h,q);gr.addColorStop(0,'rgba('+k+','+a+')');gr.addColorStop(.6,'rgba('+k+','+a*.6+')');gr.addColorStop(1,'rgba('+k+',0)');g.fillStyle=gr;g.fillRect(0,y+d*h-q,w,q*2);}} // 위아래가 이어지게 세 번
    raw(1);g.fillStyle='rgb('+lane[0]+')';g.fillRect(0,0,w,h);
    for(i=0;i<7;i++)spot(w*(.3+r()*.4),r()*h,22+r()*26,lane[i%2],.9);
    for(i=0;i<16;i++){var right=i%2,x=right?w*(1-r()*.13):w*r()*.13;spot(x,(i*.618%1)*h+r()*12,14+r()*17,side[(i>>1)%3],.85);}
    raw(-1);return c;
  }
  /* lv 0 은 물기 없는 먹, 1~4 는 차오르는 담채, 5 는 만개 */
  var STRONG=[0,.42,.68,.88,1,1.15];
  function bake(bg,lv,into){
    var c=into&&into.width===bg.width&&into.height===bg.height?into:make(bg.width,bg.height),g=c.getContext('2d'),k=STRONG[lv];
    raw(1);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);g.drawImage(bg,0,0);
    g.imageSmoothingQuality='high';
    if(lv===0){g.globalCompositeOperation='saturation';g.globalAlpha=.34;g.fillStyle='#808080';g.fillRect(0,0,c.width,c.height);}
    else{ // 색만 입힌 뒤(밝기 그대로) 옅게 한 번 곱하고, 종이를 조금 밝혀 맑은 담채로. 탄은 더 또렷해진다
      g.globalCompositeOperation='color';g.globalAlpha=Math.min(1,.16+.66*k);g.drawImage(st.map,0,0,c.width,c.height);
      g.globalCompositeOperation='multiply';g.globalAlpha=Math.min(.6,.34*k);g.drawImage(st.map,0,0,c.width,c.height);
      g.globalCompositeOperation='soft-light';g.globalAlpha=.34*k;g.fillStyle=lv===5?'#fff6dc':'#ffffff';g.fillRect(0,0,c.width,c.height);
    }
    g.globalAlpha=1;g.globalCompositeOperation='source-over';raw(-1);return c;
  }
  /* 판 밖 여백과 판 끝에 스민 자락도 같은 색을 띤다. 색을 다 입힌 그림을 한 장 겹쳐 두고 진하기만 단계에 맞춘다(단계가 바뀔 때마다 다시 굽지 않는다) */
  function wash(g,x,y,w,h,x0,x1,part){ // 왼쪽 물감 → 길 → 오른쪽 물감. x0~x1 은 이 그림 안에서 판의 왼쪽·오른쪽 끝
    var P=PARTS[part],q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,P.c[0]);q.addColorStop(.2,P.c[1]);q.addColorStop(.36,P.l[0]);q.addColorStop(.62,P.l[1]);q.addColorStop(.8,P.c[2]);q.addColorStop(1,P.c[0]);
    g.fillStyle=q;g.globalCompositeOperation='color';g.globalAlpha=.8;g.fillRect(x,y,w,h);g.globalCompositeOperation='multiply';g.globalAlpha=.3;g.fillRect(x,y,w,h);g.globalAlpha=1;
  }
  function tintSeam(c,x,w,h,part){ // 판 끝 자락 한 장 → 색 입힌 사본(투명도는 그대로)
    var o=make(c.width,c.height),g=o.getContext('2d'),k=c.width/w;raw(1);g.drawImage(c,0,0);wash(g,0,0,c.width,c.height,-x*k,(W-x)*k,part);g.globalCompositeOperation='destination-in';g.drawImage(c,0,0);raw(-1);return o;
  }
  var rim={el:null,cv:null,key:''};
  function margin(art,s,part){ // art: 여백에 깔린 먹그림. 화면이 돌아가거나 스테이지가 바뀔 때만 다시 그린다
    var bleed=document.getElementById('arcade-bleed');if(!bleed||!bleed.appendChild)return;var lv=s&&s.hue?levelShown(s):0,vw=global.innerWidth,vh=global.innerHeight,key=art?[art.width,s.stageIndex,vw,vh].join():'';
    if(!rim.cv){rim.cv=document.createElement('canvas');rim.cv.id='arcade-hue-margin';rim.cv.setAttribute('aria-hidden','true');bleed.appendChild(rim.cv);}
    if(art&&key!==rim.key&&bleed.classList.contains('washed')){
      rim.key=key;var w=vw+48,h=vh+48,land=vw>=vh;rim.cv.width=Math.round(w*.5);rim.cv.height=Math.round(h*.5);var g=rim.cv.getContext('2d'),f=Math.max(w/art.width,h/art.height)*.5,px=land?.5:.5,py=land?.38:.5;
      raw(1);g.drawImage(art,(rim.cv.width-art.width*f)*px,(rim.cv.height-art.height*f)*py,art.width*f,art.height*f);wash(g,0,0,rim.cv.width,rim.cv.height,0,rim.cv.width,part);g.globalCompositeOperation='source-over';raw(-1);
    }
    var o=art&&rim.key===key?[0,.42,.68,.88,1,1][lv]:0;if(rim.o!==o){rim.o=o;rim.cv.style.opacity=o;}
  }
  function strength(s){return s&&s.hue?[0,.42,.68,.88,1,1][levelShown(s)]:0;}
  function levelShown(s){return s.hue.until&&s.tick<s.hue.until?5:s.hue.lv;}
  /* 배경 한 장이 새로 왔거나(스테이지·그림 도착) 단계가 바뀌었는지 본다 */
  function sync(s,bg,tall,part,now){
    if(st.src!==bg||st.stage!==s.stageIndex){
      if(st.stage!==s.stageIndex){st.map=null;plant(s.stageIndex,part,tall);}
      st.stage=s.stageIndex;st.part=part;st.src=bg;st.tall=tall;st.map=st.map||hueMap(s.stageIndex,part);st.curLv=levelShown(s);st.cur=bake(bg,st.curLv,st.cur);st.wave=null;return;
    }
    var lv=levelShown(s);if(lv===st.curLv)return;
    var spare=st.prev;st.prev=st.cur;st.cur=bake(bg,lv,spare);
    st.wave={x:s.player.x,y:s.player.y,from:now,last:lv===5?.75:lv>st.curLv?1.15:.7,up:lv>st.curLv,big:lv===5};st.curLv=lv;
  }
  function blob(g,x,y,r,seed){ // 물이 번지는 가장자리: 일그러진 원
    g.beginPath();for(var i=0;i<=40;i++){var a=TAU*i/40,q=r*(1+.055*Math.sin(a*3+seed)+.04*Math.sin(a*7+seed*2.3)+.025*Math.sin(a*13+seed*.7));if(i)g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);else g.moveTo(x+q,y);}g.closePath();
  }
  function ground(g,s,view){ // view:{background,tall,part,now,roll(img,tall)}
    if(!ready()||!view.background)return false;
    sync(s,view.background,view.tall,view.part,view.now);
    var w=st.wave;if(w&&(view.lite||view.now-w.from>=w.last))w=st.wave=null; // 절전 그래픽: 번지는 물결 없이 바로 갈아 끼운다(덧그리기 0번)
    if(!w){view.roll(st.cur,view.tall);return true;}
    var t=(view.now-w.from)/w.last,far=780,r=w.up?40+far*Math.pow(t,w.big?.72:.86):far*Math.pow(1-t,1.25),under=w.up?st.prev:st.cur,over=w.up?st.cur:st.prev;
    view.roll(under,view.tall);raw(1);
    for(var k=0;k<2;k++){g.save();blob(g,w.x,w.y,Math.max(1,r*(k?1:1.09)),w.from*9%6+k);g.clip();g.globalAlpha=k?1:.45;view.roll(over,view.tall);g.restore();}
    if(w.up){var edge=PARTS[st.part].c[w.big?0:s.hue.lv%3];g.save();g.globalCompositeOperation='multiply';g.strokeStyle=edge;g.lineJoin='round';for(k=0;k<3;k++){g.globalAlpha=(1-t)*[.16,.24,.4][k];g.lineWidth=[26,13,4][k];blob(g,w.x,w.y,r*(1-.012*k),w.from*9%6+1);g.stroke();}g.restore();}
    raw(-1);return true;
  }

  /* ── 길가의 꽃: 배경과 함께 흘러내린다. 송이마다 피는 문턱(th)이 다르다 ── */
  function plant(index,part,tall){
    var r=seeded(index*17+3),list=st.flowers=[],n=34,P=PARTS[part];
    for(var i=0;i<n;i++){
      var extra=i>=26,side=i%2,size=extra?40+r()*26:32+r()*30,inset=extra?22+r()*34:-4+r()*30;
      list.push({side:side,x:side?W-inset:inset,y:(i*.618034%1)*tall*2,z:size,th:extra?1.01:.05+.93*((i*7)%26)/26,k:r()<.72?P.k:P.m,rot:r()*TAU,flip:r()<.5,o:0,ph:r()*TAU});
    }
    list.sort(function(a,b){return b.z-a.z;}); // 큰 송이가 먼저, 작은 송이가 앞에
  }
  function shed(x,y,k,n,burst){ // 떨어지는 꽃잎(그림만)
    for(var i=0;i<n&&st.loose.length<(burst?110:64);i++){var a=Math.random()*TAU,v=burst?60+Math.random()*150:10+Math.random()*26;
      st.loose.push({x:x+(Math.random()-.5)*14,y:y+(Math.random()-.5)*14,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(burst?20:0),k:k,r:Math.random()*TAU,w:(Math.random()-.5)*5,f:Math.random()*6,z:10+Math.random()*9,t:0,life:1.5+Math.random()*1.6});}
  }
  function flowers(g,s,now,dt,lite){
    var open=st.bloom>0,v=s.hue.v/100,tall=st.tall,P=tall*2,off=(now*14)%P,list=st.flowers,sheet=img.flowers,i;
    for(i=0;i<list.length;i++){
      var f=list[i],want=open||v>=f.th?1:0,was=f.o;
      f.o+=(want-f.o)*Math.min(1,dt*(want?open?9:4.2:5));if(want&&f.o>.985)f.o=1;if(!want&&f.o<.015)f.o=0;
      var y=(f.y+off)%P-60;if(f.o<=0||y>H+50)continue;
      if(!want&&was>.62&&f.o<=.62&&y>-20)shed(f.x,y,f.k,lite?1:3);
      if(want&&was<.5&&f.o>=.5&&y>0&&!lite)shed(f.x,y,f.k,1);
      var fr=Math.min(FRAMES-1,Math.floor(f.o*(FRAMES-.01))),pop=want&&f.o<1?1+.12*Math.sin(Math.PI*f.o):1,z=f.z*(.62+.38*f.o)*pop*(open?1.08:1);
      g.globalAlpha=Math.min(1,f.o*2.4)*.94;g.save();g.translate(f.x,y);g.rotate(f.rot+Math.sin(now*.9+f.ph)*.05);if(f.flip)g.scale(-1,1);g.drawImage(sheet,fr*CELL,f.k*CELL,CELL,CELL,-z*.64,-z*.64,z*1.28,z*1.28);g.restore();
    }
    g.globalAlpha=1;
  }
  function petalAt(g,k,f,x,y,rot,z,a){g.globalAlpha=a;g.save();g.translate(x,y);g.rotate(rot);g.drawImage(img.petals,(((f|0)%6+6)%6)*PET,k*PET,PET,PET,-z*.5,-z*.5,z,z);g.restore();}
  function fall(g,now,dt){
    var l=st.loose,n=0;for(var i=0;i<l.length;i++){var q=l[i];q.t+=dt;if(q.t>q.life||q.y>H+20)continue;var d=Math.pow(.18,dt);q.vx*=d;q.vy=q.vy*d+(34+Math.sin(now*3+q.f)*8)*dt*1.9;q.x+=(q.vx+Math.sin(now*2.2+q.f*2)*16)*dt;q.y+=q.vy*dt+14*dt;q.r+=q.w*dt;
      petalAt(g,q.k,q.f+q.t*7,q.x,q.y,q.r,q.z,.9*clamp((q.life-q.t)*2.2));l[n++]=q;}
    l.length=n;g.globalAlpha=1;
  }

  /* ── 물감 자국 ── */
  function tinted(part){
    if(st.marksPart===part&&st.marks.length)return st.marks;st.marksPart=part;st.marks=[];
    PARTS[part].c.forEach(function(col){for(var i=0;i<6;i++){var c=make(96,96),g=c.getContext('2d');raw(1);g.drawImage(img.dabs,i*CELL,0,CELL,CELL,0,0,96,96);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,96,96);raw(-1);st.marks.push(c);}});
    return st.marks;
  }
  function drop(x,y,z,strong){var l=st.dabs;if(l.length>=30)l.shift();l.push({x:x,y:y,z:z,i:(st.rush++*5)%18,r:Math.random()*TAU,t:0,a:strong});}
  function dabs(g,dt){
    var l=st.dabs,n=0,m=tinted(st.part);g.globalCompositeOperation='multiply';
    for(var i=0;i<l.length;i++){var d=l[i];d.t+=dt;if(d.t>1.9)continue;d.y+=14*dt;var z=d.z*(.35+.65*ease(d.t/.35)),a=d.a*(d.t<.12?d.t/.12:1)*clamp((1.9-d.t)/1.2);
      g.globalAlpha=a;g.save();g.translate(d.x,d.y);g.rotate(d.r);g.drawImage(m[d.i],-z*.5,-z*.5,z,z);g.restore();l[n++]=d;}
    l.length=n;g.globalAlpha=1;g.globalCompositeOperation='source-over';
  }

  /* 영웅·몹보다 아래: 꽃, 자국, 발밑 물감 */
  function under(g,s,now,dt,lite){
    if(!ready()||!st.cur)return;var h=s.hue,on=h.until&&s.tick<h.until,i;st.bloom=on?1:0;
    raw(1);
    flowers(g,s,now,dt,lite);
    dabs(g,dt);
    var p=s.player,z=on?150+10*Math.sin(now*6):18+34*h.v/100,m=tinted(st.part);
    if((h.v>8||on)&&s.stage!=='lost'){g.globalCompositeOperation='multiply';for(i=0;i<(on?3:1);i++){g.globalAlpha=on?.34:.20+.22*h.v/100;g.save();g.translate(p.x,p.y+(on?0:12));g.rotate(now*(i%2?-.5:.4)+i*2);var q=z*(1-.22*i);g.drawImage(m[i*6+(on?1:3)],-q*.5,-q*.5,q,q);g.restore();}g.globalAlpha=1;g.globalCompositeOperation='source-over';}
    if(on&&dt>0&&!lite){st.gust=(st.gust||0)+dt*22;while(st.gust>1){st.gust--;if(st.loose.length<90){var gx=Math.random()*(W+60)-30;st.loose.push({x:gx,y:-14,vx:(Math.random()-.5)*60,vy:120+Math.random()*170,k:Math.random()<.75?PARTS[st.part].k:PARTS[st.part].m,r:Math.random()*TAU,w:(Math.random()-.5)*7,f:Math.random()*6,z:9+Math.random()*11,t:0,life:3.4});}}}
    var openFoot=h.ready||on&&h.until-s.tick>50;st.readyPulse+=((openFoot?1:0)-st.readyPulse)*Math.min(1,dt*(openFoot?5:7));st.wide+=((on?1:0)-st.wide)*Math.min(1,dt*9); // 다 찼다: 영웅 발밑에 큰 꽃이 핀다(단추가 없는 PC 에서도 보인다)
    if(st.readyPulse>.04){var o=st.readyPulse,fz=(84+(st.aura*2.62-84)*st.wide+5*Math.sin(now*4.4))*o;st.aura+=((h.aura||56)-st.aura)*Math.min(1,dt*6);g.globalAlpha=(.92-.34*st.wide)*Math.min(1,o*1.6); // 만개 중에는 꽃 크기가 곧 탄이 꽃잎으로 바뀌는 범위다
      g.save();g.translate(p.x,p.y+6);g.rotate(now*(.55+1.5*st.wide));g.drawImage(img.flowers,Math.min(4,Math.floor(o*4.99))*CELL,PARTS[st.part].k*CELL,CELL,CELL,-fz*.64,-fz*.64,fz*1.28,fz*1.28);g.restore();g.globalAlpha=1;}
    fall(g,now,dt);
    raw(-1);
  }
  /* 영웅 탄에 실리는 꽃잎. 색이 짙을수록 크고 많다 */
  function shots(g,s,now){
    if(!ready()||!st.cur)return;var on=st.bloom,lv=on?5:s.hue.lv;if(lv<1)return;var k=PARTS[st.part].k,z=[0,12,15,19,23,29][lv],skip=lv<2?2:1,a=[0,.62,.72,.8,.86,.95][lv];
    raw(1);for(var i=0;i<s.sn;i+=skip){var y=s.sy[i];if(y<-20)continue;var vx=s.svx?s.svx[i]:0,small=s.shoming&&s.shoming[i]?.72:1;petalAt(g,(i+s.sn)%5===4?PARTS[st.part].m:k,now*16+i*2,s.sx[i],y+4,-Math.PI/2+Math.atan2(vx,15),z*small,a*(y<90?.5+.5*Math.max(0,y)/90:1));}
    g.globalAlpha=1;raw(-1);
  }
  /* 몹·영웅 위, 적 탄 아래: 날아가는 꽃잎과 만개 소용돌이 */
  function mid(g,s,now,dt,lite){
    if(!ready()||!st.cur)return;var h=s.hue,l=h.petals,k=PARTS[st.part].k,m=PARTS[st.part].m,i,q,p=s.player;raw(1);
    for(i=0;i<l.length;i++){q=l[i];var z=q.big?27:18,kk=q.k===3?m:k;
      if(!lite)for(var e=2;e>0;e--)petalAt(g,kk,q.age*.5+q.k-e,q.x-Math.cos(q.a)*q.v*1.7*e,q.y-Math.sin(q.a)*q.v*1.7*e,q.a,z*(1-.2*e),.42/e);
      petalAt(g,kk,q.age*.5+q.k,q.x,q.y,q.a,z,1);}
    if(st.bloom){
      var left=(h.until-s.tick)/60,age=(s.tick-h.from)/60,n=lite?7:15,fade=clamp(left/1.4);
      for(i=0;i<n;i++){if(i/n>.25+.75*fade)continue;var arm=i%3,back=Math.floor(i/3)/(n/3),a=now*5.2+arm*TAU/3-back*1.5,r=(30+arm*7+back*10+4*Math.sin(now*7+i))*st.aura/56;petalAt(g,arm===2?m:k,now*12+i,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.92,a+Math.PI/2+.4,19-back*6,(1-back*.55)*(.55+.45*fade));}
      if(age<.42){var o=ease(age/.42);for(i=0;i<(lite?10:26);i++){var b=TAU*i/26+.2*(i%3),rr=20+(150+28*(i%4)/3)*o;petalAt(g,i%4===3?m:k,age*30+i,p.x+Math.cos(b)*rr,p.y+Math.sin(b)*rr,b,16+(i%3)*6,1-o*o*.9);}}
    }
    g.globalAlpha=1;raw(-1);
  }
  /* 꽃송이 수: 만개 동안 바꾼 탄을 영웅 어깨에 센다. 글 대신 꽃 한 송이와 숫자라 모든 언어에서 같다 */
  function count(g,s,now,dt,font){
    if(!ready()||!st.cur)return;var h=s.hue;if(st.bloom&&h.turned>st.base){var c=h.turned-st.base;if(c!==st.count){st.count=c;st.countPunch=1;st.countUntil=now+1.3;}}
    if(now>st.countUntil||!st.count)return;st.countPunch=Math.max(0,st.countPunch-dt*6);
    var p=s.player,side=p.x>W-84?-1:1,x=p.x+side*40,y=Math.max(70,p.y-34),a=clamp((st.countUntil-now)*2.5),z=(15+Math.min(11,st.count*.12))*(1+.22*st.countPunch);
    raw(1);g.save();g.globalAlpha=a;g.font='900 '+z.toFixed(1)+'px '+font;g.textAlign=side>0?'left':'right';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='rgba(247,240,224,.96)';g.fillStyle='#2a2422';
    var icon=z*1.5;g.drawImage(img.flowers,4*CELL,PARTS[st.part].k*CELL,CELL,CELL,side>0?x-icon*.62:x-icon*.38,y-icon*.5,icon,icon);x+=side*icon*.42;g.strokeText(String(st.count),x,y);g.fillText(String(st.count),x,y);g.restore();raw(-1);
  }
  /* 엔진이 이번 틱에 남긴 스침·꽃잎 자리를 화면 자국으로 옮긴다(그리기 전용) */
  function tick(s){
    var h=s.hue,i,q;if(!ready())return;
    for(i=0;i<h.sparks.length;i++){q=h.sparks[i];if(q.k||(i&1)===0)drop(q.x,q.y,q.k===2?64:q.k?46:28,q.k?.62:.42);}
    for(i=0;i<h.hits.length;i++){q=h.hits[i];if(i%2===0)drop(q.x,q.y,q.big?54:34,.5);if(i%3===0)shed(q.x,q.y,PARTS[st.part].k,1,true);}
  }
  function onEvent(e,s){
    if(e==='hueBloom'){st.base=s.hue.turned;st.count=0;st.countUntil=0;for(var i=0;i<4;i++)shed(s.player.x,s.player.y,PARTS[st.part].k,5,true);}
    else if(e==='hueShield')shed(s.player.x,s.player.y,PARTS[st.part].k,14,true);
    else if(e==='hueEnd')shed(s.player.x,s.player.y,PARTS[st.part].k,8,true);
  }
  global.HapilInkHue={start:start,ready:ready,reset:reset,ground:ground,under:under,shots:shots,mid:mid,count:count,tick:tick,onEvent:onEvent,partOf:partOf,tintSeam:tintSeam,margin:margin,strength:strength,PARTS:PARTS,images:img,state:st};
})(typeof window!=='undefined'?window:globalThis);
