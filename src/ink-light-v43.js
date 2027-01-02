/* 부마다 다른 빛 (12-31): 여덟 부의 배경이 모두 같은 고른 한지빛이라 '어디에 와 있는지'가 색조로만 갈렸다.
 *  - 빛은 한지보다 밝은 종이빛, 그늘은 옅은 먹. 부마다 방향과 모양이 다르다: 숲의 빗살, 불길의 밑불, 하늘문 한 줄기, 달, 높은 창, 촛불, 새벽 골목, 일식.
 *  - 배경 바로 위(몹·탄·예고 아래)에만 깐다. 탄이 검은 먹이므로 밝히는 쪽은 언제나 안전하고, 그늘은 위쪽 구석과 양옆에만 둔다.
 *  - 보스가 서면 빛이 보스에게 모이고 구석 그늘이 짙어진다. 그 보스의 장판이 깔리는 동안에는 물러선다.
 *  - 두 장을 한 번만 구워 두고 작은 판에서 섞어 프레임마다 한 번 얹는다. 가벼운 그림(lite)에서는 그리지 않는다. 판정·수치는 모른다. */
(function(root,factory){var api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.HapilInkLight=api;})(typeof globalThis!=='undefined'?globalThis:this,function(global){
  'use strict';
  var GROUND_LIT=.56,W=360,H=640,K=.5,PAD=160,TALL=H+PAD*2,TAU=Math.PI*2,baked={},level=0,focus=0,quiet=1;
  /* lit: 빛의 색(한지보다 밝게, 온도만 다르게) · dim: 그늘의 색 · a: [빛, 그늘] 세기 · sway: 흔들리는 폭 */
  var PARTS=[null,
    {name:'숲의 빗살',lit:'255,250,212',dim:'38,58,40',a:[.95,.48],sway:9,slow:.21},
    {name:'밑불',lit:'255,228,184',dim:'82,42,28',a:[.92,.48],sway:4,slow:1.7},
    {name:'하늘문',lit:'230,243,252',dim:'22,42,66',a:[1,.48],sway:3,slow:.16},
    {name:'달',lit:'240,246,250',dim:'26,36,62',a:[.95,.5],sway:2,slow:.1},
    {name:'높은 창',lit:'255,241,200',dim:'62,48,22',a:[.95,.48],sway:7,slow:.13},
    {name:'촛불',lit:'255,232,198',dim:'70,32,38',a:[.92,.5],sway:4,slow:1.3},
    {name:'새벽 골목',lit:'228,241,255',dim:'20,40,68',a:[.95,.48],sway:6,slow:.12},
    {name:'일식',lit:'244,234,250',dim:'40,22,60',a:[.92,.52],sway:3,slow:.18},
    {name:'절정',lit:'255,222,142',dim:'24,16,64',a:[1,.62],sway:5,slow:.4}]; // 마지막 스테이지 하나: 쪽빛 어둠 속에서 금빛 해무리가 터진다(1-2 20차 심사 조명: 52스테이지가 절정답지 않게 잿빛이었다)
  function canvas(){var c=document.createElement('canvas');c.width=W*K;c.height=TALL*K;return c;} // 판 위아래 여백(PAD)까지 한 장으로 굽는다: 거울처럼 접어 이었더니 비스듬한 빛줄기가 '>' 모양으로 꺾였다(1-1 8차 심사)
  function glow(g,x,y,rx,ry,tone,a,core){g.save();g.translate(x,y);g.scale(rx,ry);var q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba('+tone+','+a+')');q.addColorStop(core||.35,'rgba('+tone+','+a*.62+')');q.addColorStop(1,'rgba('+tone+',0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();}
  /* 한 줄기 빛: 위(x0,w0)에서 아래(x1,w1)로 벌어지고 끝에서 스러진다. 옆 가장자리는 겹쳐 그어 부드럽다 */
  function shaft(g,x0,y0,w0,x1,y1,w1,tone,a){
    if(y0<=0){var far=(y0+PAD+10)/(y1-y0);x0-=(x1-x0)*far;w0=Math.max(w0*.5,w0-(w1-w0)*far);y0=-PAD-10;} // 하늘에서 드는 빛은 여백 맨 위에서부터
    for(var k=0;k<5;k++){var f=1-k*.17,q=g.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,'rgba('+tone+','+a*.24+')');q.addColorStop(.5,'rgba('+tone+','+a*.2+')');q.addColorStop(1,'rgba('+tone+',0)');g.fillStyle=q;
      g.beginPath();g.moveTo(x0-w0*f/2,y0);g.lineTo(x0+w0*f/2,y0);g.lineTo(x1+w1*f/2,y1);g.lineTo(x1-w1*f/2,y1);g.closePath();g.fill();}
  }
  function fall(g,x,y,x1,y1,tone,a){var q=g.createLinearGradient(x,y,x1,y1);q.addColorStop(0,'rgba('+tone+','+a+')');q.addColorStop(.55,'rgba('+tone+','+a*.32+')');q.addColorStop(1,'rgba('+tone+',0)');g.fillStyle=q;g.fillRect(-40,-PAD-40,W+80,TALL+80);}
  function disc(g,x,y,r,tone,a){g.fillStyle='rgba('+tone+','+a+')';g.beginPath();for(var i=0;i<=72;i++){var t=TAU*i/72,q=r*(1+.012*Math.sin(t*3+1)+.008*Math.sin(t*7));if(i)g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q);else g.moveTo(x+Math.cos(t)*q,y+Math.sin(t)*q);}g.fill();}
  /* 달: 물에 번진 둥근 자국. 한쪽 가장자리만 또렷하고 속에는 옅은 얼룩이 있다. 고르게 칠한 원은 조명 스티커처럼 보였다(12-31) */
  function moon(g,x,y,r,tone){
    var q=g.createRadialGradient(x+r*.16,y-r*.12,r*.55,x,y,r*1.12),i,a,d;q.addColorStop(0,'rgba('+tone+',.6)');q.addColorStop(.62,'rgba('+tone+',.5)');q.addColorStop(.86,'rgba('+tone+',.2)');q.addColorStop(1,'rgba('+tone+',0)');g.fillStyle=q;g.beginPath();g.arc(x,y,r*1.12,0,TAU);g.fill();
    g.save();g.globalCompositeOperation='destination-out';for(i=0;i<7;i++){a=i*2.4+.7;d=r*(.18+.09*i);q=g.createRadialGradient(x+Math.cos(a)*d,y+Math.sin(a)*d,0,x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.34-.025*i));q.addColorStop(0,'rgba(0,0,0,.3)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*2.4);}g.restore();
  }
  function pane(g,x,y,w,h,skew,tone,a){ // 바닥에 비친 높은 창 한 짝: 위가 둥글고 창살이 비어 있다
    for(var c=0;c<2;c++)for(var r=0;r<3;r++){var pw=w*.44,ph=h*.29,px=x+c*w*.53,py=y+r*h*.34,sx=(py-y)*skew;
      g.fillStyle='rgba('+tone+','+a*(1-r*.22)+')';g.beginPath();g.moveTo(px+sx,py+(r?0:ph*.4));if(!r)g.quadraticCurveTo(px+sx+(c?pw:0),py-ph*.05,px+sx+(c?pw*.2:pw*.8)+(c?pw*.8:pw*.2),py+(c?ph*.4:0));g.lineTo(px+pw+sx,py+(r?0:c?ph*.4:0));g.lineTo(px+pw+sx+ph*skew,py+ph);g.lineTo(px+sx+ph*skew,py+ph);g.closePath();g.fill();}
  }
  var LIT=[null,
    function(g,t){shaft(g,40,-30,46,250,560,120,t,.95);shaft(g,120,-30,30,330,470,80,t,.8);shaft(g,-30,30,34,130,600,90,t,.7);[[92,150,20],[168,262,26],[226,208,16],[140,392,24],[262,356,30],[206,470,20]].forEach(function(p){glow(g,p[0],p[1],p[2]*1.5,p[2],t,.5);});},
    function(g,t){glow(g,60,H+20,300,330,t,.95);glow(g,310,H+40,230,250,t,.7);glow(g,180,300,130,220,t,.4);},
    function(g,t){shaft(g,180,-30,96,180,620,190,t,1.1);shaft(g,180,-30,40,180,560,86,t,.9);glow(g,180,20,150,70,t,.8);glow(g,180,560,150,46,t,.5);},
    function(g,t){moon(g,262,112,66,t);glow(g,262,112,190,190,t,.7);shaft(g,262,120,120,96,640,210,t,.62);},
    function(g,t,v){ // 창의 수·크기·기울기가 자리마다 다르다(34와 35스테이지가 같은 창이었다, 12-31 4차 심사)
      if(v===1){pane(g,70,60,84,420,.2,t,.6);shaft(g,60,-30,70,170,520,150,t,.5);glow(g,240,520,120,90,t,.45);}
      else if(v===2){pane(g,150,90,190,170,.5,t,.5);pane(g,20,330,120,150,.5,t,.42);pane(g,190,400,100,130,.5,t,.36);shaft(g,120,-30,120,300,360,230,t,.45);}
      else{pane(g,56,150,150,250,.34,t,.62);pane(g,176,330,150,230,.34,t,.46);shaft(g,-20,-30,90,190,420,210,t,.6);}},
    function(g,t){[[16,170],[344,300],[16,470],[344,60]].forEach(function(p){glow(g,p[0],p[1],150,150,t,.85,.3);});glow(g,180,330,120,260,t,.4);},
function(g,t,v){ // 골목 사이로 드는 새벽빛: 줄이 고르면 창살 무늬가 된다. 넓은 한 줄에 가는 줄 하나둘만, 간격도 기울기도 다르게
      [[[60,96,.8,-.2],[330,30,.4,-.14]],[[210,132,.75,-.12]],[[20,40,.6,-.26],[128,74,.8,-.2],[430,22,.34,-.1]]][v].forEach(function(p){g.save();g.translate(0,p[0]);g.transform(1,p[3],0,1,0,40);
        for(var k=0,n=9;k<n;k++){var q=g.createLinearGradient(W,0,0,0),in_=p[1]*.34*k/n;q.addColorStop(0,'rgba('+t+','+p[2]*.24+')');q.addColorStop(.6,'rgba('+t+','+p[2]*.13+')');q.addColorStop(1,'rgba('+t+',0)');g.fillStyle=q;g.fillRect(-20,in_,W+40,p[1]-in_*2);}g.restore();});glow(g,W+10,200,220,320,t,.6);},
    function(g,t){glow(g,180,120,230,230,t,.95,.42);g.save();g.globalCompositeOperation='destination-out';disc(g,180,120,58,'0,0,0',.55);g.restore();for(var i=0;i<9;i++){var a=.35+i*.3+.08*Math.sin(i*5);shaft(g,180+Math.cos(a)*62,120+Math.sin(a)*62,6,180+Math.cos(a)*420,120+Math.sin(a)*420,64,t,.42);}},
    function(g,t){glow(g,180,130,300,290,t,1,.5);glow(g,180,130,120,120,'255,246,214',.95,.5);for(var i=0;i<13;i++){var a=.12+i*.243+.07*Math.sin(i*5),w=i%3?46:96;shaft(g,180+Math.cos(a)*44,130+Math.sin(a)*44,i%3?5:10,180+Math.cos(a)*520,130+Math.sin(a)*520,w,t,i%3?.5:.72);}glow(g,180,600,170,70,t,.6);}];
  var DIM=[null,
    function(g,t){fall(g,W,0,120,330,t,.9);fall(g,0,H,120,470,t,.5);},
    function(g,t){fall(g,180,0,180,330,t,.95);},
    function(g,t){fall(g,0,0,130,60,t,.95);fall(g,W,0,230,60,t,.95);},
    function(g,t){fall(g,0,0,190,290,t,1);fall(g,W,H,240,470,t,.5);},
    function(g,t){fall(g,W,0,190,220,t,.95);fall(g,W,H,260,520,t,.55);},
    function(g,t){fall(g,180,0,180,220,t,.8);fall(g,180,H,180,500,t,.55);},
    function(g,t){fall(g,0,0,190,200,t,.95);fall(g,0,H,130,540,t,.6);},
    function(g,t){fall(g,0,0,150,170,t,1);fall(g,W,0,210,170,t,1);fall(g,180,H,180,470,t,.6);},
    function(g,t){fall(g,0,0,170,230,t,1);fall(g,W,0,190,230,t,1);fall(g,0,H,120,430,t,.85);fall(g,W,H,240,430,t,.85);}];
  var SHIFT=[[0,0,1],[64,-24,1.12],[-46,58,.9]]; // 같은 부 안에서도 자리마다 빛이 드는 곳과 크기가 다르다. 창과 골목은 모양부터 다르다
  function bake(part,v){
    var key=part+'-'+v;if(baked[key])return baked[key];for(var k in baked)if(k.charAt(0)!==String(part))delete baked[k];
    var p=PARTS[part],own=part===5||part===7,out=[LIT,DIM].map(function(set,i){var c=canvas(),g=c.getContext('2d'),q=own||i?SHIFT[0]:SHIFT[v];g.scale(K,K);g.translate(0,PAD);g.translate(180+q[0],300+q[1]);g.scale(q[2],q[2]);g.translate(-180,-300);set[part](g,i?p.dim:p.lit,v);
      /* 빛은 하늘 쪽에서 진하고 땅에 닿으면 바닥의 금과 포석을 비춰 준다(1-2 18차 심사 공간·구도: 가운데 바닥이 비었다). 종이빛으로 덮어 버리면 그려 둔 바닥이 절반 넘게 지워졌다 */
      if(!i){g.setTransform(K,0,0,K,0,PAD*K);g.globalCompositeOperation='destination-out';q=g.createLinearGradient(0,170,0,400);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,'+GROUND_LIT+')');g.fillStyle=q;g.fillRect(0,-PAD,W,TALL);}
      return c;});
    if(own){var small=document.createElement('canvas'),sg;small.width=W*K/3|0;small.height=TALL*K/3|0;sg=small.getContext('2d');sg.imageSmoothingQuality='high';sg.drawImage(out[0],0,0,small.width,small.height);sg=out[0].getContext('2d');sg.setTransform(1,0,0,1,0,0);sg.clearRect(0,0,W*K,TALL*K);sg.imageSmoothingQuality='high';sg.drawImage(small,0,0,W*K,TALL*K);} // 가장자리를 물에 푼다: 곧은 금은 빛이 아니라 띠로 읽혔다
    var c=canvas(),g=c.getContext('2d');g.scale(K,K);g.translate(0,PAD);var q=g.createRadialGradient(180,230,120,180,300,430);q.addColorStop(0,'rgba('+p.dim+',0)');q.addColorStop(.5,'rgba('+p.dim+',.2)');q.addColorStop(1,'rgba('+p.dim+',.95)');g.fillStyle=q;g.fillRect(0,-PAD,W,TALL);out.push(c);
    out.push(part===4?dusk():dusk(p.dim));return baked[key]=out;
  }
  /* 밤: 위쪽 하늘과 양옆이 남빛 담묵으로 잠기고, 영웅이 다니는 가운데 아래는 달빛에 남는다(1-1 5차 심사 "밤 스테이지가 밤 같지 않다"). 검은 탄은 한지빛 테를 두르고 밝은 가운데로 내려온다 */
  /* 깊은 곳: 같은 모양을 그 부의 그늘빛으로(tone). 부의 마지막 스테이지와 마지막 부 */
  function dusk(tone){
    var c=canvas(),g=c.getContext('2d'),q,i,A=tone||'22,38,102',B=tone||'27,44,110',C=tone||'36,54,118',D=tone||'18,30,92';g.scale(K,K);g.translate(0,PAD);
    q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'rgba('+A+',.78)');q.addColorStop(.3,'rgba('+B+',.5)');q.addColorStop(.62,'rgba('+C+',.2)');q.addColorStop(1,'rgba('+C+',.3)');g.fillStyle=q;g.fillRect(0,-PAD,W,TALL);
    for(i=0;i<2;i++){q=g.createLinearGradient(i?W:0,0,i?W-110:110,0);q.addColorStop(0,'rgba('+D+',.6)');q.addColorStop(.5,'rgba('+D+',.22)');q.addColorStop(1,'rgba('+D+',0)');g.fillStyle=q;g.fillRect(0,-PAD,W,TALL);}
    return c;
  }
  /* 세 장을 작은 판(180×320)에서 먼저 섞고 화면에는 한 번만 얹는다: 판 전체를 덮는 덧칠은 한 번이라도 줄인다(docs/v43/frame-cost.md). 빛은 천천히 움직이므로 네 프레임(보스전에는 여덟 프레임)에 한 번만 다시 섞는다. 열쇠를 판에 달지 않는다: canvas.part 는 브라우저가 이미 쓰는 이름이라 값이 남지 않아 매 프레임 다시 섞고 있었다(12-31) */
  var mix=null,mixFor='',turn=0,out={image:null,alpha:0};
  /* 같은 부라도 스테이지가 바뀌면 빛이 반대쪽에서 온다(flip). o: part 부 · now 초 · boss 보스가 서 있나 · calm 장판이 깔렸나 · edge(판, 세기) 양옆 그늘을 같은 판에 그려 주는 함수 · raw 색 바꾸기를 끄는 함수. {image, alpha} 를 돌려준다 */
  function mixed(o){
    var p=PARTS[o.part],m;if(!p||typeof document==='undefined')return null;
    focus+=((o.boss?1:0)-focus)*.03;quiet+=((o.calm?o.part===9?.68:.25:1)-quiet)*.07;
    if(o.raw)o.raw(1);var v=(o.spot|0)%3,art=bake(o.part,v);
    var side=o.flip?-1:1,key=o.part+':'+side+':'+v+':'+(o.night||0)+':'+(o.deep||0);if(!mix||mixFor!==key||!(turn++%(o.boss?8:4))){
      if(!mix)mix=canvas();mixFor=key;m=mix.getContext('2d');m.save();if(side<0)m.setTransform(-1,0,0,1,W*K,0);m.globalCompositeOperation='copy';m.globalAlpha=Math.min(1,p.a[1]*(1-.25*focus)*(1+.5*(o.deep||0)));m.drawImage(art[1],0,0);m.globalCompositeOperation='source-over';
      var deep=o.night?0:Math.max(0,((o.deep||0)-.45)/.55)*.82;if((o.night||deep)&&art[3]){m.globalAlpha=(o.night||deep)*(1-.3*focus);m.drawImage(art[3],0,0);}
      var shade=Math.max((.34+.2*(o.near||0))*focus,(o.night?.3:.8)*(o.deep||0)*(.72+.28*focus));if(shade>.01){m.globalAlpha=shade;m.drawImage(art[2],0,0);} // deep: 부의 끝으로 갈수록 가장자리가 그 부의 그늘빛으로 깊어진다. 영웅이 다니는 가운데는 그대로 밝다(1-1 11차 심사 "52스테이지가 1스테이지와 밝기가 같다")
      m.globalAlpha=Math.min(1,p.a[0]*(1+.07*Math.sin(o.now*p.slow*2.3+1)));m.drawImage(art[0],Math.sin(o.now*p.slow)*p.sway*K-3,0,W*K+6,TALL*K);m.restore();m.globalAlpha=1;
      if(o.edge)o.edge(m,W*K,TALL*K,1/Math.max(.25,quiet));
    }
    if(o.raw)o.raw(-1);out.image=mix;out.alpha=quiet;return out;
  }
  function reset(){focus=0;quiet=1;}
  /* 판 좌표로 얹는다. pad: 판을 조금 넘겨 늘려 그리는 폭 · all: 판 위아래 여백까지(false 면 판 안만) */
  function lay(g,image,pad,all){var k=(H+pad*2)/H;if(all)g.drawImage(image,-pad,-pad-PAD*k,W+pad*2,TALL*k);else g.drawImage(image,0,PAD*K,W*K,H*K,-pad,-pad,W+pad*2,H+pad*2);}
  return Object.freeze({PARTS:PARTS,mixed:mixed,lay:lay,reset:reset});
});
