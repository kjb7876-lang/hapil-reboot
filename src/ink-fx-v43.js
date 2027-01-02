/* 합일 v43 · 먹 효과 그림(12-24 AAA 점검)
 * 시계 폭풍·영웅 탄·맞는 순간의 튐이 코드로 그은 선과 삼각형이라 판화 같은 보스 그림 옆에서 도형으로 읽혔다.
 * 시계판·시곗바늘·톱니·먹 튐·번개·붓 화살·파편·연기를 원화에서 구운 fx-kit.webp 한 장(tools/build-fx-kit-v43.py)으로 바꾼다.
 * 여기서는 색을 입혀 축에 맞춰 찍기만 한다. 그림을 아직 못 받았으면 ready() 가 false 라서 부르는 쪽이 예전 선 그림을 그대로 쓴다. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilInkFx=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  var SRC='media/arcade-v43-ink/fx-kit.webp',TAU=Math.PI*2;
  // 이름:[x,y,너비,높이,축x,축y]. 이름 뒤 ~ 는 그 그림의 한지 테(반 크기로 구웠다). 표는 tools/build-fx-kit-v43.py 가 쓴다.
  var CELLS=/* cells */{bolt:[873,4,125,236,62.5,118],'bolt~':[56,618,70,126,35,63],burst:[203,4,305,250,152.5,125],dial:[4,364,255,250,127.5,125],gear:[263,364,243,236,121.5,118],hour:[788,4,81,250,40.5,228.8],'hour~':[4,618,48,133,24,118.4],lance:[136,4,63,260,31.5,78],'lance~':[973,364,39,138,19.5,43],minute:[4,4,62,356,31,329.3],'minute~':[732,364,39,186,19.5,168.7],needle:[70,4,62,285,31,142.5],'needle~':[930,364,39,150,19.5,75],shard0:[130,618,83,84,41.5,42],shard1:[217,618,82,84,41,42],shard2:[376,618,45,84,22.5,42],shard3:[512,618,84,78,42,39],shard4:[303,618,69,84,34.5,42],slash:[512,4,272,250,136,125],smoke:[510,364,218,200,109,100],splat:[775,364,151,150,75.5,75],'splat~':[425,618,83,83,41.5,41.5]}/* end */,SIZE=[1024,760];
  var PAPER='#f6efde',PLATE='#f3ecdc';
  var img=null,sheets={};
  function raw(n){var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(n);}
  function load(){
    if(img||typeof root.Image!=='function'||typeof root.document==='undefined')return;
    img=new root.Image();img.decoding='async';img.src=SRC;
    fin=new root.Image();fin.decoding='async';fin.src=FINISH_SRC;fin.inkAtlas=rects(FINISH);
    big=new root.Image();big.decoding='async';big.src=BIG_SRC;big.inkAtlas=rects(BIG);
    strokes=new root.Image();strokes.decoding='async';strokes.src=STROKE_SRC;strokes.onload=function(){if(wanted)prime(wanted);};
  }
  function ready(){return !!(img&&img.complete&&img.naturalWidth>=SIZE[0]&&SIZE[0]>0);}
  /* 색을 입힌 판. tone 이 없으면 구운 먹 그대로, 있으면 그 색을 얹되 쇠의 결은 남긴다. 색마다 한 번만 만든다.
     한지 테 칸은 물들이지 않는다(어느 색 탄이든 받침은 종이다). */
  function sheet(tone){
    var key=tone||'ink';if(sheets[key]||!ready())return sheets[key]||null;
    var c=root.document.createElement('canvas');c.width=SIZE[0];c.height=SIZE[1];
    var g=c.getContext('2d');if(!g)return null;
    raw(1);
    try{
      g.drawImage(img,0,0);
      if(tone){
        g.globalCompositeOperation='source-atop';g.globalAlpha=.84;g.fillStyle=tone;
        for(var k in CELLS)if(k.slice(-1)!=='~'){var q=CELLS[k];g.fillRect(q[0],q[1],q[2],q[3]);}
      }
    }finally{raw(-1);}
    c.inkAtlas=rects(CELLS);return sheets[key]=c;
  }
  function rects(map){return Object.keys(map).map(function(k){return map[k].slice(0,4);});} // 칸 표: 먹 화풍(ink-v43.js trim)이 큰 판 대신 쓰는 칸만 떼어 찍는다
  function opt(o,k,d){return o&&o[k]!=null?o[k]:d;}
  /* 한 점을 찍는다. 축이 (x,y)에 놓이고 h 는 그림 높이(화면 px).
     rot 돌림 · alpha · tone 색 · flip 좌우 뒤집기 · wide 가로 배율 · mid 그림 한가운데를 축으로 · rim 한지 테의 진하기(0 이면 없음) */
  function put(c,name,x,y,h,o){
    var S=sheet(opt(o,'tone',null)),q=CELLS[name];if(!S||!q||!(h>0))return;
    var k=h/q[3],kx=k*opt(o,'wide',1)*(opt(o,'flip',false)?-1:1),rot=opt(o,'rot',0),a=c.globalAlpha*opt(o,'alpha',1),r=opt(o,'rim',0),edge=r>0&&CELLS[name+'~'],down=opt(o,'mid',false)?q[5]-q[3]/2:0;
    c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(kx,k);
    if(edge){c.globalAlpha=a*r;c.drawImage(S,edge[0],edge[1],edge[2],edge[3],-edge[4]*2,down-edge[5]*2,edge[2]*2,edge[3]*2);}
    c.globalAlpha=a;c.drawImage(S,q[0],q[1],q[2],q[3],-q[4],down-q[5],q[2],q[3]);
    c.restore();
  }
  /* 긴 시곗바늘: 끝 장식과 축은 제 비율대로 두고 가운데 자루만 늘인다(길게 늘여도 장식이 뭉개지지 않는다).
     ang 은 바늘이 가리키는 쪽, len 은 축에서 끝까지, fat 은 장식 크기(1 = 구운 크기의 절반) */
  var TIP=.36,HUB=.18;
  function hand(c,x,y,ang,len,o){
    var S=sheet(opt(o,'tone',null)),q=CELLS.minute;if(!S||!q||!(len>4))return;
    var reach=q[5],fat=opt(o,'fat',1)*.5,tip=q[3]*TIP,hub=q[3]*HUB,over=q[3]-reach;
    var top=tip*fat,low=hub*fat,down=over*fat;if(top+low-down>len){fat*=len/(top+low-down);top=tip*fat;low=hub*fat;down=over*fat;}
    var w=q[2]*fat,left=-q[4]*fat,shaft=len-top-low+down;
    c.save();c.translate(x,y);c.rotate(ang+Math.PI/2);c.globalAlpha*=opt(o,'alpha',1);
    c.drawImage(S,q[0],q[1],q[2],tip,left,-len,w,top);
    if(shaft>.5)c.drawImage(S,q[0],q[1]+tip,q[2],q[3]-tip-hub,left,-len+top-.4,w,shaft+.8);
    c.drawImage(S,q[0],q[1]+q[3]-hub,q[2],hub,left,down-low,w,low);
    c.restore();
  }
  /* 시계 하나: 옅은 한지 판 + 숫자 새긴 테 + 두 바늘(긴 바늘은 지나간 잔상 몇 겹).
     long·short 는 바늘이 가리키는 각, blur 는 잔상이 벌어지는 각(0 이면 없음), plate 는 판의 진하기 */
  function clock(c,x,y,r,long,short,o){
    if(!(r>2)||!ready())return;
    var a=opt(o,'alpha',1),tone=opt(o,'tone',null),blur=opt(o,'blur',0),plate=opt(o,'plate',.5),turn=opt(o,'turn',0),i;
    c.save();c.globalAlpha*=a;
    if(plate>0){c.save();c.globalAlpha*=plate;c.fillStyle=PLATE;c.beginPath();c.arc(x,y,r*.95,0,TAU);c.fill();c.restore();}
    put(c,'dial',x,y,r*2,{tone:tone,rot:turn});
    put(c,'hour',x,y,r*.72,{tone:tone,rot:short+Math.PI/2});
    if(blur)for(i=3;i>0;i--)put(c,'minute',x,y,r*.93,{tone:tone,rot:long-blur*i+Math.PI/2,alpha:.36/i});
    put(c,'minute',x,y,r*.93,{tone:tone,rot:long+Math.PI/2});
    c.restore();
  }
  /* 필살기 마지막 한 방의 붓 획(12-25): 번개와 시침 베기를 마른 붓 한 획으로 구운 finish-ink.webp(tools/build-finish-ink-v43.py).
     칸마다 젖은 획과 마른 획 두 장이다. FINISH_BASE 는 그림 속 시작점과 끝점이고, 그 둘이 (x0,y0)과 (x1,y1)에 놓인다.
     head 0~1 = 그어진 만큼(앞머리는 가운데가 앞선 붓끝 모양) · dry 0~1 = 젖은 획에서 마른 획으로 · fat 굵기 배율 · flip 위아래 뒤집기
     back 가는 끝에서 시작해 굵게 눌러 끝낸다(꿰뚫고 나가는 획) · gray 인주 결도 먹빛으로 */
  var FINISH_SRC='media/arcade-v43-ink/finish-ink.webp',FINISH=/* finish */{bolt:[0,0,1024,330],'bolt-dry':[0,330,1024,330],slash:[0,660,1024,170],'slash-dry':[0,830,1024,170],bloom:[0,1000,512,512],'bloom-dry':[512,1000,512,512],pop:[0,1512,256,256],'pop-dry':[256,1512,256,256],spray:[512,1512,256,256],'spray-dry':[768,1512,256,256],splash:[0,1768,256,256],'splash-dry':[256,1768,256,256],clump:[512,1768,256,256],'clump-dry':[768,1768,256,256]},FINISH_SIZE=[1024,2024],FINISH_BASE={bolt:[6,206,1016,146],slash:[8,82,1024,82]},SPRAY_Y=220,SPLASH_Y=215,fin=null,pale=null,dyed={};
  /* 보스 크기로 터지는 불꽃은 따로 구운 큰 판에서(1-1 5차 심사: 작은 칸을 두 배로 늘이니 붓털마다 톱니가 서고 줄무늬로 보였다). tools/build-big-burst-v43.py. 아직 못 받았으면 작은 칸을 쓴다 */
  var BIG_SRC='media/arcade-v43-ink/burst-ink.webp',BIG=/* big */{bloom:[0,0,800,800],'bloom-dry':[800,0,800,800],splash:[0,800,400,400],'splash-dry':[400,800,400,400],clump:[800,800,400,400],'clump-dry':[1200,800,400,400]},BIG_SIZE=[1600,1200],BIG_FROM=130,big=null;
  function bigReady(){return !!(big&&big.complete&&big.naturalWidth>=BIG_SIZE[0]&&big.naturalHeight>=BIG_SIZE[1]);}
  function finishReady(){return !!(fin&&fin.complete&&fin.naturalWidth>=FINISH_SIZE[0]&&fin.naturalHeight>=FINISH_SIZE[1]);}
  /* 화면을 가르는 번개와 베기는 한 배 반 크기로 따로 그은 판에서(1-2 23차 심사: 작은 판을 두 배로 늘이니 가장자리가 깨지고 면이 납작했다). 자리는 작은 판의 위쪽과 같고 K 배다. tools/build-stroke-ink-v43.py */
  var STROKE_SRC='media/arcade-v43-ink/stroke-ink.webp',STROKE_K=1.5,STROKE_SIZE=[1536,1500],strokes=null,wanted='';
  function strokeReady(){return !!(strokes&&strokes.complete&&strokes.naturalWidth>=STROKE_SIZE[0]&&strokes.naturalHeight>=STROKE_SIZE[1]);}
  function finish(c,name,x0,y0,x1,y1,o){
    var q=FINISH[name],base=FINISH_BASE[name],dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy);if(!q||!base||!finishReady()||!(L>8))return false;
    var bx=base[2]-base[0],by=base[3]-base[1],k=L/Math.sqrt(bx*bx+by*by),fat=opt(o,'fat',1),head=Math.min(1,opt(o,'head',1)),dry=Math.max(0,Math.min(1,opt(o,'dry',0))),a=c.globalAlpha*opt(o,'alpha',1),paper=opt(o,'paper',false),blood=!paper&&opt(o,'blood',false)&&bloodStroke(name),src=paper?paperStroke(name):blood||(strokeReady()?strokes:fin),z=src?src===strokes?STROKE_K:src.scale||1:1,j,r;
    if(!(head>0)||!(a>0)||!src)return true;
    c.save();c.translate(x0,y0);c.rotate(Math.atan2(dy,dx));c.scale(k,k*fat*(opt(o,'flip',false)?-1:1));if(by)c.rotate(-Math.atan2(by,bx));
    if(opt(o,'back',false)){c.translate(bx,-base[1]);c.scale(-1,1);c.translate(-base[0],0);}else c.translate(-base[0],-base[1]);
    if(opt(o,'gray',false)&&'filter' in c)c.filter='grayscale(1)';raw(1);
    try{for(j=0;j<(paper?1:2);j++){ // 젖은 획 위로 마른 획이 드러난다
      r=paper?[0,0,q[2],q[3]]:blood?[0,j*q[3],q[2],q[3]]:j?FINISH[name+'-dry']:q;c.globalAlpha=a*(j?Math.min(1,dry*1.6):1-dry);if(!(c.globalAlpha>.01))continue;
      if(head>=1){c.drawImage(src,r[0]*z,r[1]*z,r[2]*z,r[3]*z,0,0,r[2],r[3]);continue;}
      c.save();tipClip(c,name,r[2],r[3],head,opt(o,'back',false));c.drawImage(src,r[0]*z,r[1]*z,r[2]*z,r[3]*z,0,0,r[2],r[3]);c.restore();
    }}finally{raw(-1);}
    c.restore();return true;
  }
  /* 그어지는 중의 붓끝: 획의 가운데 줄(FINISH_LINE, 64칸마다 자리와 반폭)을 따라 그 자리의 방향으로 기울고, 가운데가 앞서며 가장자리는 털마다 뾰족하게 갈라져 뒤처진다.
     가로줄로 네모나게 잘랐더니 꺾인 번개의 머리가 계단으로 깨졌다(1-1 6차 심사) */
  var FINISH_LINE={bolt:[198,18,198,18,194,17,188,18,183,24,198,40,258,42,232,61,176,38,148,50,101,59,130,76,188,38,189,36,166,20,156,20,150,20],slash:[73,43,73,43,84,52,90,56,93,54,94,52,96,52,96,52,96,50,94,50,102,39,102,35,99,33,98,30,83,20,90,20,90,20]},HAIRS=42;
  function tipClip(c,name,W,H,head,back){
    var T=FINISH_LINE[name],X=W*head,u=Math.min(T.length/2-1.001,Math.max(0,(back?W-X:X)/64)),n=Math.floor(u),f=u-n,mid=T[n*2]+(T[n*2+2]-T[n*2])*f,half=T[n*2+1]+(T[n*2+3]-T[n*2+1])*f,ease=Math.min(1,(1-head)*4),
      lean=Math.max(-.7,Math.min(.7,Math.atan2(T[n*2+2]-T[n*2],64)*(back?-1:1))),C=Math.cos(lean),S=Math.sin(lean),i,v,d,t;
    function at(side,behind){var x=X-S*side-C*behind;c.lineTo(back?W-x:x,mid+C*side-S*behind);}
    c.beginPath();c.moveTo(back?W:0,-H);at(-half*2.5,half*3.8*ease);
    for(i=0;i<=HAIRS;i++){d=(i/HAIRS*2-1)*2.4;v=d*half;d=Math.abs(d);t=i%2?0:half*.35+(half*.55+14)*((i*7+3)%17)/17;at(v,ease*(half*1.1*Math.pow(d,1.4)+t));}
    at(half*2.5,half*3.8*ease);c.lineTo(back?W:0,H*2);c.closePath();
    t=Math.max(0,X-ease*(half*1.7+16));c.moveTo(back?W:0,0);for(i=0;i<=HAIRS;i++){d=Math.max(0,t-(i%2?0:10+34*((i*5+2)%11)/11));c.lineTo(back?W-d:d,H*i/HAIRS);}c.lineTo(back?W:0,H);c.closePath();c.clip(); // 붓끝 뒤로 이미 그은 자리는 통째로 남긴다(기울어진 붓끝이 지나온 획을 끊지 않게)
  }
  /* 같은 획을 한지 빛으로: 먹으로 채운 몸 위에서는 먹 획이 보이지 않는다 → 종이가 드러난 자국으로 긋는다(paper) */
  function paperStroke(name){
    var K=strokeReady()?STROKE_K:1,from=K>1?strokes:fin;if(pale&&pale.name===name&&pale.scale===K)return pale;
    var q=FINISH[name],c=root.document&&root.document.createElement?root.document.createElement('canvas'):null,g;if(!c)return null;
    c.width=q[2]*K;c.height=q[3]*K;g=c.getContext('2d');if(!g)return null;raw(1);
    try{g.drawImage(from,q[0]*K,q[1]*K,q[2]*K,q[3]*K,0,0,c.width,c.height);g.globalCompositeOperation='source-in';g.fillStyle=PAPER;g.fillRect(0,0,c.width,c.height);}finally{raw(-1);}
    c.name=name;c.scale=K;return pale=c;
  }
  /* 영웅의 마지막 한 획은 인주색이다(12-31 심사: 먹색이라 적의 공격으로 읽혔다). 먹 → 짙은 인주, 속의 붉은 결 → 달군 종이빛, 흰 결은 그대로. 젖은 획 아래에 마른 획을 붙여 한 장으로 굽는다. 획마다 한 번 */
  var bloods={};
  function bloodStroke(name){
    var K=strokeReady()?STROKE_K:1,from=K>1?strokes:fin;if(bloods[name]!==undefined&&!(bloods[name]&&bloods[name].scale<K))return bloods[name];
    var q=FINISH[name],dry=FINISH[name+'-dry'],c=root.document&&root.document.createElement?root.document.createElement('canvas'):null,g,d,D,i,l,k;if(!c)return null;
    c.width=q[2]*K;c.height=q[3]*2*K;g=c.getContext('2d',{willReadFrequently:true});if(!g)return null;raw(1);
    try{g.drawImage(from,q[0]*K,q[1]*K,q[2]*K,q[3]*K,0,0,q[2]*K,q[3]*K);g.drawImage(from,dry[0]*K,dry[1]*K,dry[2]*K,dry[3]*K,0,q[3]*K,q[2]*K,q[3]*K);d=g.getImageData(0,0,c.width,c.height);D=d.data;
      for(i=0;i<D.length;i+=4){if(!D[i+3])continue;k=Math.max(0,Math.min(1,(D[i]-D[i+1]-30)/70));l=Math.min(1,Math.max(0,(D[i+1]-34)/190));
        D[i]=(158+92*l)*(1-k)+255*k;D[i+1]=(44+200*l)*(1-k)+236*k;D[i+2]=(34+194*l)*(1-k)+214*k;}
      g.putImageData(d,0,0);}catch(e){c=null;}finally{raw(-1);}
    if(c)c.scale=K;return bloods[name]=c;
  }
  /* 필살에 쓸 붉은 획을 미리 굽는다(긋는 순간에 구우면 그 프레임이 멈칫한다). 큰 판을 아직 못 받았으면 받는 대로 */
  function prime(name){wanted=name;if(finishReady()&&strokeReady()&&FINISH[name])bloodStroke(name);}
  /* 기억사수 필살의 광선 한 줄기(1-1 8차 심사: 번진 붉은 기둥이라 적의 예고와 헷갈린다). 마른 붓 한 획을 밝은 주홍으로 물들이고 붓털의 결을 넣어 한 장으로 굽는다.
     (x,y)에서 ang 쪽으로 len 만큼 뻗는다. wide 는 가장 굵은 자리의 굵기, head 는 뻗은 만큼(0~1), dry 는 마른 만큼(0~1) */
  var RAY=[900,60],RAY_BODY=40,rays=[null,null],RAY_INK=[['#b02a1c','#cf3a24','#e2553a','#7e1c14','#f6a27c','#f3b48e'],['#57504a','#6b635b','#857c72','#3f3a35','#b9b0a3','#c9c0b2']]; // 붉은 결과, 적의 예고에 길을 비켜 식은 먹 결
  function rayStroke(cold){
    if(rays[cold])return rays[cold];var C=RAY_INK[cold],w=RAY[0],h=RAY[1],c=root.document&&root.document.createElement?root.document.createElement('canvas'):null,g,j,q,l,i,y,a;if(!c)return null;
    c.width=w;c.height=h*2;g=c.getContext('2d');if(!g)return null;raw(1);
    try{for(j=0;j<2;j++){q=FINISH[j?'slash-dry':'slash'];g.save();g.beginPath();g.rect(0,j*h,w,h);g.clip();g.drawImage(fin,q[0],q[1],q[2],q[3],-6,j*h,w+6,h);
        g.globalCompositeOperation='source-atop';l=g.createLinearGradient(0,0,w,0);l.addColorStop(0,C[0]);l.addColorStop(.3,C[1]);l.addColorStop(1,C[2]);g.fillStyle=l;g.fillRect(0,j*h,w,h);
        for(i=0;i<16;i++){y=j*h+h*(.24+.5*((i*7)%16)/16);a=((i*37)%23)/23*w*.5;g.globalAlpha=.55+.4*((i*5)%7)/7;g.fillStyle=i%4===3?C[3]:i%3?C[4]:'#fff0d8';g.beginPath();g.moveTo(a,y);g.lineTo(a+w*(.1+.05*(i%4)),y-.5-.5*(i%3));g.lineTo(a+w*(.3+.07*(i%5)),y+.2);g.lineTo(a+w*.14,y+.7+.4*(i%2));g.fill();}
        /* 속은 달군 한지빛, 인주는 테두리에만(1-1 15차 심사 UX·조명 "붉은 예고와 영웅의 붉은 필살이 한 색으로 섞인다"): 예고는 고르게 붉은 면, 영웅의 광선은 밝은 속. 곧은 심이 아니라 길이와 자리가 다른 털 마흔 가닥이라 유리관으로 보이지 않는다 */
        for(i=0;i<40;i++){var v=((i*23)%40)/40*2-1,e=1-Math.abs(v);a=((i*29)%37)/37*w*.62-w*.06;y=j*h+h*(.49+.17*v);q=w*(.2+.3*e+.05*(i%3));g.globalAlpha=(j?.5:.82)+.16*((i*3)%4)/3;g.fillStyle=i%5===4?C[5]:i%2?'#fff6e2':'#fbe6c8';g.beginPath();g.moveTo(a,y+.3);g.lineTo(a+q*.3,y-1.1-1.5*e);g.lineTo(a+q,y-.3);g.lineTo(a+q*.5,y+1+1.3*e);g.closePath();g.fill();} // 붓털이 지나간 결: 밝은 줄과 짙은 줄이 엇갈린다. 속에 곧은 흰 심을 넣으면 유리관으로 보인다
        g.restore();}}finally{raw(-1);}
    return rays[cold]=c;
  }
  function ray(c,x,y,ang,len,wide,o){
    if(!finishReady())return false;var cold=Math.max(0,Math.min(1,opt(o,'cold',0))),src=rayStroke(0),chill=cold>.02?rayStroke(1):null,m;if(!src)return false;
    var head=Math.max(.02,Math.min(1,opt(o,'head',1))),dry=Math.max(0,Math.min(1,opt(o,'dry',0))),a=opt(o,'alpha',1),w=RAY[0],h=RAY[1],k=wide/RAY_BODY*h,j;
    c.save();c.translate(x,y);c.rotate(ang);if(opt(o,'flip',false))c.scale(1,-1);raw(1);
    try{for(m=0;m<(chill?2:1);m++)for(j=0;j<2;j++){c.globalAlpha=Math.max(0,Math.min(1,a*(chill?m?cold:1-cold:1)*(j?Math.min(1,dry*1.6):1-dry)));if(c.globalAlpha>.01)c.drawImage(m?chill:src,0,j*h,w,h,0,-k*.485,len*head,k);}}finally{raw(-1);}
    c.restore();return true;
  }
  /* 먹 불꽃(12-25): 한 점에서 터진 마른 붓 획의 다발. (x,y)가 터진 자리, size 는 그림의 한 변. 둥근 고리가 아니라 길이가 제각각인 획이다 */
  function bloom(c,x,y,size,o){return pair(c,'bloom',x,y,size,o,.5);}
  /* 잡몹이 터지는 먹 다발. 한지 테가 없다 */
  function pop(c,x,y,size,o){return pair(c,'pop',x,y,size,o,.5);}
  /* 맞은 자리의 먹 튐: (x,y)가 맞은 점이고 rot 0 이면 위로 튄다. tone 을 주면 그 색 먹으로 */
  function spray(c,x,y,size,o){return pair(c,'spray',x,y,size,o,SPRAY_Y/256);}
  /* 몸 곳곳에서 튀는 먹: splash 는 (x,y)에서 한쪽으로(rot 0 이면 위로) 뿜고, clump 는 네 갈래로 몰려 터진다 */
  function splash(c,x,y,size,o){return pair(c,'splash',x,y,size,o,SPLASH_Y/256);}
  function clump(c,x,y,size,o){return pair(c,'clump',x,y,size,o,.5);}
  /* 젖은 칸 위로 마른 칸이 드러나는 한 점. down 은 축의 세로 자리(0 위 ~ 1 아래) */
  function pair(c,name,x,y,size,o,down){
    if(!finishReady()||!(size>4))return false;
    var dry=Math.max(0,Math.min(1,opt(o,'dry',0))),a=c.globalAlpha*opt(o,'alpha',1),tone=opt(o,'tone',null),large=!tone&&!!BIG[name]&&size>=BIG_FROM&&bigReady(),cells=large?BIG:FINISH,k=size/cells[name][2],src=tone?dye(tone):large?big:fin,j,r;if(!(a>.01)||!src)return true;
    c.save();c.translate(x,y);c.rotate(opt(o,'rot',0));c.scale(k*(opt(o,'flip',false)?-1:1),k);raw(1);
    try{for(j=0;j<2;j++){r=cells[j?name+'-dry':name];c.globalAlpha=a*(j?Math.min(1,dry*1.6):1-dry);if(c.globalAlpha>.01)c.drawImage(src,r[0]-(tone?DYE[0]:0),r[1]-(tone?DYE[1]:0),r[2],r[3],-r[2]/2,-r[3]*down,r[2],r[3]);}}
    finally{raw(-1);}
    c.restore();return true;
  }
  /* 다발 칸들(bloom 아래로 모두)만 다른 색으로 물들인 판. 색마다 한 번 */
  var DYE=[0,1000,1024,1024];
  function dye(tone){
    if(dyed[tone])return dyed[tone];
    var c=root.document&&root.document.createElement?root.document.createElement('canvas'):null,g;if(!c)return null;
    c.width=DYE[2];c.height=DYE[3];g=c.getContext('2d');if(!g)return null;raw(1);
    try{g.drawImage(fin,DYE[0],DYE[1],DYE[2],DYE[3],0,0,DYE[2],DYE[3]);g.globalCompositeOperation='source-atop';g.globalAlpha=.9;g.fillStyle=tone;g.fillRect(0,0,DYE[2],DYE[3]);}finally{raw(-1);}
    c.inkAtlas=rects(FINISH).map(function(q){return [q[0]-DYE[0],q[1]-DYE[1],q[2],q[3]];}).filter(function(q){return q[1]>=0;});return dyed[tone]=c;
  }
  function reset(){sheets={};dyed={};}
  load();
  return {load:load,ready:ready,sheet:sheet,put:put,hand:hand,clock:clock,finish:finish,prime:prime,ray:ray,bloom:bloom,pop:pop,spray:spray,splash:splash,clump:clump,finishReady:finishReady,reset:reset,CELLS:CELLS,SIZE:SIZE,PAPER:PAPER,SRC:SRC,FINISH:FINISH,FINISH_SIZE:FINISH_SIZE,FINISH_SRC:FINISH_SRC,STROKE_SRC:STROKE_SRC,STROKE_K:STROKE_K,STROKE_SIZE:STROKE_SIZE,BIG:BIG,BIG_SIZE:BIG_SIZE};
});
