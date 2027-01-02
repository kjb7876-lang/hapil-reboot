/* 합일 v43 · 보스의 마지막 순간(12-25 AAA 점검)
 * 보스를 쓰러뜨린 순간 화면에서 일어나는 일이 마법진이 꺼지는 것뿐이었다 → 세 박으로 끝낸다.
 *   1) 멈춘 한 장: 판이 한지로 비고 보스가 먹 그림자로 선다. 큰 붓 한 획이 몸을 가르고(윤서하는 비스듬히 베고, 기억사수는 총구에서 꿰뚫는다), 두 쪽이 어긋난다.
 *   2) 느린 시간: 종이가 벽 쪽부터 보스에게로 걷힌다. 갈라진 그림자가 기울어지고, 먹이 터질 때마다 그 자리가 뜯겨 나간다.
 *   3) 큰 먹 불꽃 하나가 몸을 덮어 지우고, 마른 결로 갈라지며 걷힌다. 바닥에는 먹 얼룩이 잠깐 남는다.
 * 게임 틱이 아니라 실제 시간으로 움직인다(판이 멈춘 동안에도 획은 그어져야 한다). 그림일 뿐이고 판정·점수·탄에는 손대지 않는다.
 * 감싸는 고리·핏빛·십자가는 쓰지 않는다. 붓 그림(finish-ink.webp)을 아직 못 받았으면 start 가 false 라서 앱이 예전 번짐을 그대로 그린다. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.HapilFinale=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this,function(root){
  'use strict';
  // still 한 장으로 멈춰 있는 시간 · fade 종이가 걷히는 시간(초) · wash 판을 비우는 진하기 · rays 뒤로 뻗는 결 · last 마지막 불꽃(둘 다 보스 키의 배수) · back,far,fat 획이 몸 앞뒤로 뻗는 길이(키의 배수)와 굵기 · extra 마지막 불꽃 둘레에서 뒤따라 터지는 갈래 수
  // beats 작은 불꽃이 터지는 때(간격이 점점 좁아진다) · end 큰 불꽃 · gone 몸이 다 지워지는 때 · loot 큰 불꽃 뒤 하트가 나오기까지 · clear 결산 쪽지가 떠도 되는 때 · rest 바닥 얼룩까지 걷히는 때(초)
  var KIND={boss:{still:.2,fade:.52,wash:.92,rays:3.1,last:2.7,back:1.5,far:1.85,fat:.9,extra:5,relics:7,beats:[.38,.53,.66,.77],end:.95,gone:1.12,loot:.26,clear:1.98,rest:2.7},
    mid:{still:.13,fade:.3,wash:.62,rays:2.1,last:1.8,back:1.05,far:1.15,fat:.5,extra:2,relics:4,beats:[.28,.41],end:.55,gone:.7,loot:.14,clear:1.15,rest:1.7}};
  // 작은 불꽃: 자리 x,y 와 크기(보스 키의 배수), 생김새(splash 는 획을 따라 한쪽으로, clump 는 사방으로). 획의 양쪽을 오가며 무너지는 몸을 따라 내려가고, 뒤로 갈수록 크다
  var SPOT=[[-.22,.04,.74,'splash'],[.26,-.17,.76,'clump'],[-.17,.22,.92,'splash'],[.21,.15,1.04,'clump']],LOW=.12; // LOW: 큰 불꽃은 주저앉은 몸 위
  var GATHER=.72,GATHER_FOR=.13,HITCH=.05; // 모으는 크기와 시간, 터지는 첫 프레임에 멈추는 시간(초)
  var CUT_AT=.075,LIFE=.62,LAST_LIFE=1.05,MAX_T=4,FLECKS=13,EDGE=22,TAU=Math.PI*2;
  var show=null,blooms=[],due=[];

  function kit(){var k=root.HapilInkFx;return k&&k.bloom&&k.finishReady&&k.finishReady()?k:null;}
  function clamp(v){return v<0?0:v>1?1:v;}
  function ease(v){v=clamp(v);return v*v*(3-2*v);}
  function out(v){v=1-clamp(v);return 1-v*v*v;}
  function stop(){show=null;blooms.length=due.length=0;if(layer){layer.width=layer.height=1;layer=null;}}
  function on(){return !!show;}
  function isMid(){return !!show&&show.mid;}
  /* o: x,y 쓰러진 자리 · tall 그림 키 · dir 넘어지는 쪽(1 오른쪽) · from 꿰뚫는 획이 시작되는 총구(없으면 비스듬히 벤다) · mid 중간보스(작고 짧게) · hero 비스듬히 베는 영웅이 선 자리 · seed 보스마다 다른 수(불꽃의 윤곽) · calm 화면 흔들림을 껐으면 판을 비우는 섬광 없이 */
  /* 큰 불꽃의 생김새(1-3 28차 심사 VFX "어느 보스나 같은 둥근 폭발이다"): [벤 방향으로 늘리기, 그 가로 방향, 위로 솟기]. 벤 쪽으로 길게 찢기거나, 둥글게 피거나, 위로 솟구치거나, 옆으로 눌려 퍼진다 */
  var FORMS=[[1.32,.86,0],[1,1,0],[.9,1.08,.34],[1.18,.94,0],[1.06,.84,-.5]];
  function shape(c,b){ // 불꽃 한가운데를 축으로 판을 늘인다. [2]가 있으면 벤 방향 대신 곧추선 축(양수: 위로, 음수: 옆으로)
    var f=show.form,g,a;if(!f||f[0]===1&&f[1]===1)return;g=line();a=f[2]?(f[2]>0?-Math.PI/2:0):Math.atan2(g.uy,g.ux);
    c.translate(b.x,b.y-(f[2]>0?b.size*.05:0));c.rotate(a);if(f[2]>0)c.scale(f[1]*(1+f[2]*.5),f[0]);else if(f[2])c.scale(1-f[2]*.5,f[1]);else c.scale(f[0],f[1]);c.rotate(-a);c.translate(-b.x,-b.y);
  }
  function start(o){
    stop();if(!kit()||!o||!(o.tall>0))return false;
    show={x:o.x,y:o.y,w:o.w||360,tall:o.tall,dir:o.dir<0?-1:1,from:o.from&&o.from.y>o.y+o.tall*.5?o.from:null,mid:!!o.mid,calm:!!o.calm,make:o.make||'hard',piece:o.piece||null,relic:o.relic||null,k:KIND[o.mid?'mid':'boss'],t:0,beat:0,hitch:0,hero:o.hero||null,turn:(o.x*.013+o.tall*.07+(o.seed||0)*1.7)%6.28,form:FORMS[(o.seed||0)%FORMS.length]};return true;
  }
  function tick(dt){
    if(!show)return;if(show.hitch>0){var wait=Math.min(dt,show.hitch);show.hitch-=wait;dt-=wait;if(!(dt>0))return;}show.t+=dt;
    for(var i=blooms.length-1;i>=0;i--)if((blooms[i].t+=dt)>=blooms[i].life)blooms.splice(i,1);
    var k=show.k,q;while(show.beat<k.beats.length&&show.t>=k.beats[show.beat]){q=SPOT[show.beat%SPOT.length];burst(show.x+q[0]*show.dir*show.tall,show.y+q[1]*show.tall,++show.beat,q);}
    if(show.beat===k.beats.length&&show.t>=k.end){show.beat++;burst(show.x,show.y+show.tall*LOW,show.beat,null);show.hitch=HITCH;}
    if(show.t>MAX_T)stop();
  }
  /* 이번 프레임에 터진 불꽃 하나씩(없으면 null). 앱이 같은 박에 소리와 흔들림을 붙이고, 그 자리를 그림자에서 뜯어낸다 */
  function next(){return due.shift()||null;}
  /* q 가 없으면 마지막 하나: 몸 전체를 덮는 크기로 두 겹 */
  function burst(x,y,step,q){
    var h=show.tall,k=show.k,g,out;due.push({x:x,y:y,step:step,last:!q,size:q?h*q[2]:h*k.last});
    if(q){g=line();out=step>2?-1:1;blooms.push({kind:q[3],x:x,y:y,size:h*q[2],rot:q[3]==='splash'?Math.atan2(g.uy*out+.15,g.ux*out)+Math.PI/2:step*2.39,flip:step%2===1,t:0,life:LIFE,small:true});return;}
    /* 보스의 재질마다 다르게 터진다(12-31 4차 심사: 서른 몇 보스가 다 같은 검은 가시 다발로 터졌다). hard 쇠·뼈는 사방으로 곧게 쪼개지고, wet 살·풀은 물먹은 덩이로 철썩 튀고, soft 불·깃·종이는 한쪽으로 휩쓸려 흩날린다 */
    var make=show.make,a=show.turn*1.9;
    if(make==='wet'){
      for(g=0;g<k.extra+2;g++){out=a+g*2.39996;blooms.push({kind:g%3===2?'clump':'splash',x:x+Math.cos(out)*h*(.12+.07*(g%3)),y:y+Math.sin(out)*h*(.1+.06*((g+1)%3)),size:h*(1.95-.17*(g%4)),rot:g%3===2?out*1.7:out+Math.PI/2,flip:g%2>0,t:-.018*g,life:LAST_LIFE*(1-.05*(g%3))});}
      blooms.push({kind:'clump',x:x,y:y,size:h*k.last*.74,rot:show.turn,flip:false,t:0,life:LAST_LIFE,last:true});return;
    }
    if(make==='soft'){
      out=line();a=Math.atan2(out.uy,out.ux); // 벤 쪽으로 바람이 분다
      blooms.push({kind:'bloom',x:x,y:y,size:h*k.last*.78,rot:show.turn+.6,flip:true,t:-.04,life:LAST_LIFE}); // 가운데에서 먼저 터지고, 그 둘레를 바람이 쓸고 간다: 쏠린 획만 있으니 터진 자리가 비었다(1-1 8차 심사)
      for(g=0;g<k.extra+3;g++){out=a+(g%2?-1:1)*(.2+.36*g);blooms.push({kind:'splash',x:x+Math.cos(out)*h*(.04+.055*g),y:y+Math.sin(out)*h*(.04+.045*g),size:h*(1.7-.1*g),rot:out+Math.PI/2,flip:g%2>0,t:-.03*g,life:LAST_LIFE*1.05});}
      blooms.push({kind:'bloom',x:x,y:y,size:h*k.last*.92,rot:show.turn,flip:false,t:0,life:LAST_LIFE,last:true,wind:a});return;
    }
    blooms.push({kind:'bloom',x:x,y:y,size:h*k.last*.8,rot:show.turn+1.1,flip:true,t:-.04,life:LAST_LIFE});
    for(g=0;g<k.extra;g++){out=a+g*2.39996;blooms.push({kind:g%2?'splash':'clump',x:x+Math.cos(out)*h*(.34+.09*(g%3)),y:y+Math.sin(out)*h*(.28+.08*((g+1)%3)),size:h*(1.32-.13*(g%3)),rot:g%2?out+Math.PI/2:out*2.3,flip:g%4>1,t:-.03-.022*g,life:LAST_LIFE*.8});} // 둘레에서 뒤따라 터지는 갈래: 보스마다 다른 윤곽이 되고, 불꽃이 바깥으로 한 번 더 자란다
    blooms.push({kind:'bloom',x:x,y:y,size:h*k.last,rot:show.turn,flip:false,t:0,life:LAST_LIFE,last:true});
  }
  /* 몸을 가르는 획의 자리: 영웅 쪽 아래에서 위로. (cx,cy)를 지나는 방향 (ux,uy) */
  function line(){
    var q=show,h=q.tall,ux=.79*q.dir,uy=-.613,cx=q.x,cy=q.y-h*.06,d,f=q.from;
    if(f){ux=cx-f.x;uy=cy-f.y;d=Math.sqrt(ux*ux+uy*uy);ux/=d;uy/=d;}
    d=h*q.k.far;if(f)d=Math.max(h*.72,Math.min(d,(cy-EDGE)/Math.max(.01,-uy),ux>0?(show.w-EDGE-cx)/ux:ux<0?(cx-EDGE)/-ux:d)); // 꿰뚫은 획은 굵게 눌러 끝난다 → 그 붓끝이 판 안에 남게
    return {cx:cx,cy:cy,ux:ux,uy:uy,x0:f?f.x:cx-ux*h*q.k.back,y0:f?f.y:cy-uy*h*q.k.back,x1:cx+ux*d,y1:cy+uy*d};
  }
  function aim(){if(!show)return null;var g=line();return {x:g.ux,y:g.uy};} // 획이 지나간 방향: 앱이 판을 그쪽으로 민다
  function fall(){return show?clamp(show.t/show.k.rest):1;} // 쓰러진 자리에 그릴 것이 남아 있는 동안 0~1
  function body(){return show?1-ease((show.t-show.k.end-.03)/(show.k.gone-show.k.end-.03)):0;} // 몸 그림자의 진하기: 큰 불꽃이 덮는 사이에 사라진다
  /* 큰 불꽃 직전: 뜯기고 남은 몸이 한 점으로 끌려 들어간다(빈자리에서 터지면 무엇이 터졌는지 알 수 없다). 앱이 몸 그림을 이 배율로 그린다. 1 → GATHER */
  function gather(){if(!show)return 1;var v=clamp((show.t-show.k.end+GATHER_FOR)/GATHER_FOR);return 1-(1-GATHER)*v*v;}
  function stain(){if(!show)return 0;var t=show.t,k=show.k;return ease((t-k.end+.06)/.22)*(1-ease((t-k.end-.35)/(k.rest-k.end-.35)));} // 바닥 먹 얼룩의 진하기
  /* 갈라진 두 쪽이 저마다 옮겨 앉은 자리. a 는 법선 (uy,-ux) 쪽, b 는 (-uy,ux) 쪽이고 x,y 는 옮긴 거리, turn 은 (cx,cy)에서 돌아간 각.
     벤 몸은 위쪽 반이 획의 비탈을 타고 미끄러져 내리고, 꿰뚫린 몸은 대나무처럼 양옆으로 벌어진다. 앱이 몸 그림을 이 선의 양쪽으로 나눠 그린다 */
  function cut(){
    if(!show||show.t<CUT_AT)return null;
    var g=line(),k=show.k,h=show.tall,j=out((show.t-CUT_AT)/.1),f=Math.pow(clamp((show.t-k.still)/(k.end-k.still)),1.5),i,s,nx,ny,up,run,gap,p;
    for(i=0;i<2;i++){
      s=i?1:-1;nx=-g.uy*s;ny=g.ux*s;up=ny<0;
      if(show.from){run=-h*.03*(j+f)*(nx*show.dir<0?1:-1);gap=h*(.03*j+.155*f);p={x:nx*gap,y:g.uy*run+h*.08*f,turn:(nx<0?-1:1)*(.015*j+.24*f)};}
      else{run=up?-h*(.13*j+.23*f):h*(.05*j+.05*f);gap=h*(.062*j+.08*f);p={x:g.ux*run+nx*gap,y:g.uy*run+ny*gap+(up?0:h*.05*f),turn:(up?-1:.35)*show.dir*(.045*j+.3*f)};} // 비스듬히 벤 몸도 획이 지나간 순간 눈에 띄게 어긋난다: 조금만 밀리니 한 덩어리로 남아 베인 줄 몰랐다(1-1 10차 심사)
      g[i?'b':'a']=p;
    }
    return g;
  }
  /* 획: 몸 뒤로 긴 먹 획이 지나가고(under), 몸 위에는 한지 빛의 가는 자국만 남는다. 먹 그림자 위에 먹 획을 얹으면 한 덩어리로 뭉쳐 무엇이 잘렸는지 읽히지 않는다 */
  function stroke(c,K,under){
    var q=show,g=line(),t=q.t,h=q.tall,a,d,back=!!q.from;
    if(under){a=1-ease(back?(t-.4)/.45:(t-.2)/.24);if(a>0)K.finish(c,'slash',g.x0,g.y0,g.x1,g.y1,{head:t/CUT_AT,dry:clamp((t-.16)/.42),fat:q.k.fat,alpha:a,flip:q.dir<0,back:back});return;}
    a=1-ease(back?(t-.12)/.24:(t-.33)/.13);if(a>0)d=back?Math.max(h*.86,Math.sqrt((g.x1-g.cx)*(g.x1-g.cx)+(g.y1-g.cy)*(g.y1-g.cy))+EDGE+8):h*.86;K.finish(c,'slash',g.cx-g.ux*h*.74,g.cy-g.uy*h*.74,g.cx+g.ux*d,g.cy+g.uy*d,{head:(t-.015)/.05,fat:(back?.34*a:.4+.1*ease((t-.1)/.25))*h*1.6/(h*.74+d),dry:back?undefined:clamp((t-.3)/.5),alpha:back?undefined:a,flip:q.dir<0,paper:true,back:back}); // 비스듬히 벤 틈은 두 쪽이 기우는 동안 종이빛으로 열려 있다: 뒤로 지나간 먹 획이 틈을 메워 안 갈라진 듯 보였다(1-1 10차 심사)
     // 꿰뚫은 자국은 붓머리까지 가르고 나간다(안에서 끝나면 머리핀처럼 막혀 보인다)
  }
  /* 비스듬히 베는 영웅: 서 있던 자리에서 획의 시작까지 스쳐 지나간 마른 자국. 누가 베었는지 한 장 안에서 읽힌다 */
  function trail(c,K){var q=show,g=line(),a=ease(q.t/.03)*(1-ease((q.t-.1)/.2));if(q.from||!(a>.02))return;c.globalAlpha=1;K.finish(c,'slash',q.hero.x,q.hero.y,g.x0,g.y0,{head:.4+q.t/.05,dry:.62,fat:.42,alpha:.62*a,back:true,flip:q.dir>0});}
  function stillOn(){return !!show&&show.t<show.k.still+show.k.fade;}
  function clear(hex){var n=parseInt(hex.slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+',0)';}
  /* 판이 지금 얼마나 한지로 비었나(0~1). 앱이 판 바깥 여백도 같은 박자로 밝힌다 */
  function light(){return stillOn()&&!show.calm?show.k.wash*(1-ease((show.t-show.k.still)/show.k.fade)):0;}
  /* 멈춘 한 장의 종이. 휴대폰에서는 앱이 판 위아래 여백에도 같은 종이를 이어 깐다(top 부터 tall 만큼) */
  function wash(c,W,H,paper,top,tall){
    if(!stillOn()||show.calm)return;var q=show,v=clamp((q.t-q.k.still)/q.k.fade),far,g;
    if(v>0){far=q.tall*.5+(Math.sqrt(W*W+H*H)*1.5-q.tall*.5)*Math.pow(1-v,1.6);g=c.createRadialGradient(q.x,q.y,far*.4,q.x,q.y,far);g.addColorStop(0,paper);g.addColorStop(1,clear(paper));} // 종이는 벽에서부터 보스 쪽으로 걷힌다
    c.globalAlpha=q.k.wash*(1-v*v*v);c.fillStyle=g||paper;c.fillRect(-24,top,W+48,tall);c.globalAlpha=1;
  }
  /* 멈춘 한 장. paint(진하기, 늘 1) 는 앱이 보스의 먹 그림자를 두 쪽으로 그리는 함수. 그렸으면 true(앱은 영웅과 피격점을 그 위에 다시 그린다) */
  function still(c,W,H,paper,paint){
    var K=kit(),q=show;if(!K||!stillOn())return false;
    var v=clamp((q.t-q.k.still)/q.k.fade),o=1-ease(v),ink=root.HapilInk;
    c.save();
    if(!q.calm){if(ink&&ink.raw)ink.raw(1);wash(c,W,H,paper,-24,H+48);if(ink&&ink.raw)ink.raw(-1);}
    c.globalAlpha=1;K.bloom(c,q.x,q.y,q.tall*q.k.rays*(.86+.2*out(q.t/.2)),{dry:1,alpha:.42*o,rot:q.turn+2});
    if(q.hero)trail(c,K);stroke(c,K,true);c.globalAlpha=1;paint(1);c.globalAlpha=1;stroke(c,K,false);c.restore();return true; // 몸은 종이와 함께 옅어지지 않는다(옅어졌다 다시 까매지면 깜박인 그림으로 보인다)
  }
  /* 몸 위에서 터지는 먹 불꽃. 아이템·영웅보다 아래 층에 그린다(하트가 가려지지 않게) */
  /* 큰 불꽃은 통째로 옅어지지 않는다(1-2 24차 심사 VFX·미술): 활짝 핀 뒤 가운데부터 같은 붓 갈래 모양으로 찢겨 비고, 먹은 바깥으로 밀려나 끝만 남았다가 마른다.
     하트는 그 빈 가운데에서 튀어나온다. 먹 다발만 따로 모은 판(layer)에 그려 가운데를 지우고 한 번에 얹는다 */
  var HOLLOW_AT=.15,HOLLOW_TO=.72,LAYER_K=1.25,layer=null;
  function pool(R){
    var d=root.document,n=Math.ceil(R*2*LAYER_K),c=layer;if(!d||!d.createElement)return null;
    if(!c){c=layer=d.createElement('canvas');}if(c.width!==n||c.height!==n){c.width=c.height=n;}
    var g=c.getContext&&c.getContext('2d');if(!g||!g.setTransform)return null;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,n,n);return g;
  }
  function spread(c,K,b,hollow){var g=b.t/b.life;c.globalAlpha=1;
    K[b.kind](c,b.x,b.y+b.size*.05*g*g,b.size*(.34+.62*out(b.t/.17)+(b.kind==='bloom'?.2:.12)*g),{rot:b.rot,flip:b.flip,dry:clamp((g-(hollow?.3:.14))/(hollow?.5:.36)),alpha:1-ease(hollow?(g-.6)/.4:(g-(b.last?.34:.42))/(b.last?.46:.58))});}
  function draw(c){
    var K=kit(),i,b,g=0,big=null,L=null,R,u;if(!K||!show)return;
    c.save();c.globalAlpha=1;
    for(i=0;i<blooms.length;i++)if(blooms[i].last&&blooms[i].t>=0){big=blooms[i];relics(c,big);}
    if(big){g=big.t/big.life;if(g>HOLLOW_AT&&!show.calm){R=show.tall*show.k.last*(show.form&&show.form[1]!==1?1.02:.8);L=pool(R);}}
    if(big)for(i=0;i<blooms.length;i++)if(blooms[i].small&&blooms[i].t>=0)spread(c,K,blooms[i],false);
    if(L){L.setTransform(LAYER_K,0,0,LAYER_K,(R-big.x)*LAYER_K,(R-big.y)*LAYER_K);shape(L,big);}else if(big){c.save();shape(c,big);}
    for(i=0;i<blooms.length;i++)if(blooms[i].t>=0&&!(big&&blooms[i].small))spread(L||c,K,blooms[i],!!L);
    if(big&&!L)c.restore();
    if(L){
      u=clamp((g-HOLLOW_AT)/(HOLLOW_TO-HOLLOW_AT));L.globalCompositeOperation='destination-out';
      for(i=0;i<3;i++){L.globalAlpha=1;K[i===1?'clump':'bloom'](L,big.x,big.y,big.size*(.1+1.16*Math.pow(u,.72))*(i===2?.62:i?.8:1),{rot:show.turn*1.7+i*2.1+.25*u,flip:i%2>0,alpha:clamp(u/.1)});}
      L.globalCompositeOperation='source-over';c.globalAlpha=1;var ink=root.HapilInk;if(ink&&ink.raw)ink.raw(1);c.drawImage(layer,big.x-R,big.y-R,R*2,R*2);if(ink&&ink.raw)ink.raw(-1);}
    if(big){tatters(c,K,big,g);flecks(c,K,big);}
    c.restore();
  }
  /* 활짝 핀 불꽃은 제자리에서 옅어지지 않고 갈래로 찢겨 흩어진다(1-2 21차 심사 VFX "큰 폭발이 옅어지기만 한다"): 저마다 다른 빠르기로 밀려 나가다 처져 내리며 마른다 */
  var TATTERS=9,TORN_AT=.17;
  function tatters(c,K,b,g){
    var u=(g-TORN_AT)/(1-TORN_AT),i,a,z,d,h=show.tall;if(!(u>0&&u<1)||show.calm)return;
    for(i=0;i<TATTERS;i++){a=show.turn+TAU*(i+.4*Math.sin(i*5.3+show.turn))/TATTERS;z=out(u/(.62+.3*((i*5)%7)/7));d=b.size*(.26+(.2+.14*((i*3)%5)/4)*z);
      c.globalAlpha=1;K[i%3?'clump':'splash'](c,b.x+Math.cos(a)*d,b.y+Math.sin(a)*d*.92+h*(.1+.16*((i*2)%3))*u*u,h*(.66+.24*((i*4)%5)/4)*(1-.28*u),{rot:a+Math.PI/2+(i%2?.9:-.7)*u,flip:i%2>0,dry:clamp(.1+u*1.15),alpha:clamp(u/.1)*(1-ease((u-.45)/(.35+.2*((i*7)%4)/3)))});}
  }
  /* 보스가 다루던 물건의 그림자가 불꽃 뒤에서 튕겨 나와 돌며 떨어진다: 끝 모습의 윤곽이 보스마다 달라진다 */
  function relics(c,b){
    if(!show.relic)return;var n=show.k.relics,h=show.tall,u=b.t/b.life,i,a,z=1-Math.exp(-b.t*6.5),d,x,y;if(u>=1)return;
    for(i=0;i<n;i++){a=show.turn*.7+TAU*(i+.35*Math.sin(i*4.7+show.turn))/n;d=h*(.3+(.86+.3*((i*3)%4)/4)*z);x=b.x+Math.cos(a)*d*1.06;y=b.y+Math.sin(a)*d*.94+h*.9*b.t*b.t;
      show.relic(c,i,x,y,h*(.2+.055*(i%3)),a+Math.PI/2+b.t*(i%2?2.6:-2.2),clamp(b.t/.04)*(1-ease((u-.3)/.5))*.96);}
  }
  /* 큰 불꽃에서 떨어져 나간 먹 조각: 튀어 올랐다가 떨어진다(테 없이: 흰 테를 두르면 탄으로 읽힌다) */
  function flecks(c,K,b){
    var u=b.t/(b.life*.92),h=show.tall,i,a,v,x,y,windy=b.wind!==undefined,n=show.piece?FLECKS+4:FLECKS,spin,z,fade;if(!K.put||u>=1)return;
    for(i=0;i<n;i++){a=windy?b.wind+Math.sin(i*2.39996)*1.05:b.rot+i*2.39996;v=h*(1.1+.75*((i*5)%7)/7)*(windy?1.25:1);z=(1-Math.exp(-b.t*2.6))/2.6;x=b.x+Math.cos(a)*(h*.3+v*z*2);y=b.y+Math.sin(a)*(h*.24+v*z*1.5)+h*(windy?.45:1.25)*b.t*b.t;if(windy)x+=Math.sin(b.t*5+i)*h*.06;
      spin=a+b.t*(i%2?7:-6)*(windy?.6:1);fade=.95*(1-u*u)*clamp(b.t/.05);
      // 셋 가운데 둘은 그 보스의 것(톱니, 열쇠, 깃, 잎…), 나머지는 몸에서 떨어진 먹 조각
      if(i%3&&show.piece&&show.piece(c,x,y,h*(.13+.035*(i%4)),spin,fade))continue;
      K.put(c,'shard'+i%5,x,y,h*(.055+.02*(i%4)),{mid:true,rot:spin,alpha:fade*.95});}
  }
  /* 판 밖 여백에 이어 그리는 획과 불꽃: 종이와 몸은 빼고, 판 안과 같은 순간의 같은 그림만 */
  function beyond(c){
    var K=kit(),q=show,o;if(!K||!q)return;c.save();c.globalAlpha=1;
    if(stillOn()){o=1-ease((q.t-q.k.still)/q.k.fade);K.bloom(c,q.x,q.y,q.tall*q.k.rays*(.86+.2*out(q.t/.2)),{dry:1,alpha:.42*o,rot:q.turn+2});}
    stroke(c,K,true);if(stillOn())stroke(c,K,false);c.restore();draw(c);
  }
  /* 몸 뒤: 어두운 배경에서도 갈라진 그림자가 읽히게 한지 빛이 옅게 남고, 마르며 걷히는 획이 있다. 앱이 몸보다 먼저 부른다 */
  function under(c){
    var K=kit(),q=show,ink=root.HapilInk,a,g,r;if(!K||!q)return;
    a=q.t<q.k.still?0:.62*body();c.save();c.globalAlpha=1;
    if(a>0){if(ink&&ink.raw)ink.raw(1);r=q.tall*1.05;c.save();c.translate(q.x,q.y);c.scale(1,Math.max(.3,Math.min(1,(q.y-2)/r)));/* 판 위끝에서 잘리지 않게 눕힌다: 여백에는 이 빛이 없다 */g=c.createRadialGradient(0,0,r*.2,0,0,r);g.addColorStop(0,'rgba(242,233,214,'+a+')');g.addColorStop(.55,'rgba(242,233,214,'+a*.7+')');g.addColorStop(1,'rgba(242,233,214,0)');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();if(ink&&ink.raw)ink.raw(-1);}
    if(!stillOn())stroke(c,K,true);c.restore();
  }
  function pending(){return !!show&&show.t<show.k.end+show.k.loot;} // 큰 불꽃이 아직이다: 잭팟 하트는 불꽃이 활짝 핀 모습을 한 번 보인 뒤에 그 속에서 튀어나온다(1-1 8차 심사: 하트가 정점을 덮었다)
  function loot(){return show?ease((show.t-show.k.end-show.k.loot)/.18):1;} // 보스에게서 나온 하트가 보이는 정도
  function busy(){return !!show&&show.t<show.k.clear;}
  return {start:start,stop:stop,on:on,isMid:isMid,aim:aim,tick:tick,next:next,fall:fall,body:body,gather:gather,stain:stain,light:light,wash:wash,cut:cut,under:under,still:still,stillOn:stillOn,draw:draw,beyond:beyond,pending:pending,loot:loot,busy:busy,KIND:KIND};
});
