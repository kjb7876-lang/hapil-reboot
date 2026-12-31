/* 채색·만개 — 이 게임의 핵심 규칙(2026-12-30, 사용자 "개씹명작겜으로 개선할수있어? 너 한계를재단하지말고").
 * 먹으로만 그린 세계에서 탄을 스칠수록 색이 돌아온다. 색이 짙을수록 영웅의 공격과 점수가 커지고, 맞으면 절반이 빠진다.
 * 색이 다 차면(100) 필살 위에 '만개' 꽃 단추가 핀다: 몇 초 동안 영웅 둘레의 탄이 꽃잎으로 바뀌어 적에게 날아간다. 피하던 탄막 속으로 뛰어드는 시간이다.
 *   - 만개는 필살기를 쓰지 않고 봉인 보너스도 깨지 않는다. 만개 중에 단추를 다시 누르면 진짜 필살기가 나간다.
 *   - 탄은 맵 밖으로 나가야만 사라진다는 규칙(11-19)의 예외인 '필살기'에 만개도 든다.
 * 엔진 층: DOM·난수를 쓰지 않는다. createRun({hue:true}) 일 때만 켜진다(기존 엔진 검사와 옛 기록은 그대로). 상태는 s.hue 하나(그대로 복제·저장할 수 있는 값만 담는다). */
(function(root){
  'use strict';
  var FULL=100,STEPS=[0,25,50,75,100],NEAR=13,FAR=24;
  /* 난이도마다 화면 탄 수가 크게 다르다(분당 이지 약 50발, 노멀 150발, 헬 230발) → 한 번 차는 데 걸리는 시간이 비슷하도록 얻는 양을 나눈다 */
  var GAIN={gentle:5,normal:3.2,hell:2.1,handicap:2.1},FIRST=1.35; // 첫 만개까지는 빨리 차서 1스테이지 안에 한 번은 겪게 한다
  var HAZARD=2.4,HEART=.5,KILL=.35;
  var IDLE=170,FADE=.035;               // 위협이 있는데 이만큼(틱) 스치지 않으면 색이 천천히 마른다. 이미 오른 단계 아래로는 내려가지 않는다
  var POWER=[1,1.06,1.12,1.18,1.25],BLOOM_POWER=1.35,SCORE=[1,1.5,2,3,4],BLOOM_SCORE=5;
  var LAST={gentle:540,normal:480,hell:420,handicap:420},SHOCK_R=175,SHOCK_TICKS=22,AURA=56,AURA_GROW=1.1,AURA_MAX=88,EXTEND=7,EXTEND_MAX=.8,GUARD=54,SHIELD=66,LOCK=24,AUTO_AFTER=600,OPENING=14;
  var PETAL_CAP=240,PETAL_TURN=.16,PETAL_V0=2.4,PETAL_V=9.5,PETAL_LIFE=260,CHAIN_GAP=70;
  function on(s){return !!(s&&s.hue);}
  function create(){return {v:0,lv:0,ready:false,readyAt:0,until:0,from:0,eaten:0,aura:AURA,shield:false,fulls:0,first:true,last:0,lost:0,chain:0,chainAt:-999,bestChain:0,turned:0,petals:[],sparks:[],hits:[],wave:null,near:new Uint8Array(1120),seen:0,saves:0,clock:0};}
  function levelOf(v){return v>=100?4:v>=75?3:v>=50?2:v>=25?1:0;}
  function blooming(s){return on(s)&&s.tick<s.hue.until;}
  function power(s){return !on(s)?1:blooming(s)?BLOOM_POWER:POWER[s.hue.lv];}
  function scoreMult(s){return !on(s)?1:blooming(s)?BLOOM_SCORE:SCORE[s.hue.lv];}
  function mode(s){return s.handicap?'handicap':s.difficulty;}
  function set(s,v,note){
    var h=s.hue,old=h.lv;h.v=v<0?0:v>FULL?FULL:v;h.lv=levelOf(h.v);
    if(h.lv>old)note(s,h.lv===4?'hueReady':'hueUp');else if(h.lv<old)note(s,'hueDown');
    var ready=h.v>=FULL;if(ready&&!h.ready){h.readyAt=s.tick;h.wave={x:s.player.x,y:s.player.y,tick:s.tick,kind:'ready'};}h.ready=ready;
  }
  function gain(s,points,note){
    var h=s.hue;h.last=s.tick;
    if(blooming(s)||h.ready)return;
    set(s,h.v+points*(GAIN[mode(s)]||GAIN.normal)*(h.first?FIRST:1),note);
  }
  function threat(s){if(s.n>3||s.lasers.length||s.figures.length)return true;return !!(s.risers&&s.risers.length||s.floor&&s.floor.pieces&&s.floor.pieces.length);}
  /* 화면이 물감 자국을 그릴 자리(스친 곳). 판정 없음 */
  function spark(h,x,y,k){if(h.sparks.length<24)h.sparks.push({x:x,y:y,k:k});}
  /* 광선·문양을 스쳤을 때 엔진이 부른다 */
  function graze(s,n,note){if(!on(s)||!n)return;spark(s.hue,s.player.x,s.player.y,2);gain(s,HAZARD*Math.min(3,n),note);}
  function heart(s,n,note){if(on(s)&&n>0){var h=s.hue,at=h.last;gain(s,HEART*n,note);h.last=at;}}
  function kill(s,note){if(on(s)){var h=s.hue,at=h.last;gain(s,KILL,note);h.last=at;}}
  function petal(s,x,y,dmg,big){
    var h=s.hue,i=h.turned++;
    if(h.petals.length>=PETAL_CAP)h.petals.shift();
    var dx=x-s.player.x,dy=y-s.player.y,d=Math.sqrt(dx*dx+dy*dy)||1,side=i%2?1:-1; // 영웅에게서 바깥으로 한 번 피어올랐다가 적에게 휘어 간다
    h.petals.push({x:x,y:y,a:Math.atan2(dy/d-.5,dx/d+side*.35),v:PETAL_V0+(i%5)*.35,age:0,dmg:dmg,k:i%4,side:side,big:big?1:0});
  }
  /* 꽃잎 한 장의 세기: 탄 45장이 필살기 한 번과 같다. 탄이 많은 헬에서 보스를 건너뛰지 않게 난이도로 나눈다 */
  function petalDamage(s,bombPower){return bombPower/(s.difficulty==='hell'?70:s.difficulty==='gentle'?34:48);}
  function turnBullets(s,tools,r){
    var h=s.hue,p=s.player,r2=r*r,n=0,dmg=petalDamage(s,tools.bombPower(s));
    for(var i=s.n-1;i>=0;i--){
      if(s.bexit[i])continue;var dx=s.bx[i]-p.x,dy=s.by[i]-p.y;if(dx*dx+dy*dy>r2)continue;
      var big=s.bsize[i]===tools.prop,x=s.bx[i],y=s.by[i];tools.removeBullet(s,i);n++;
      petal(s,x-3,y,dmg*.5,big);petal(s,x+3,y,dmg*.5,false);h.turned--;if(big){petal(s,x-7,y,dmg,false);petal(s,x+7,y,dmg,false);h.turned-=2;}
    }
    if(n){ // 탄을 삼킬수록 꽃이 커지고 만개가 길어진다(처음 길이의 1.8배까지): 피하지 말고 뛰어들게 하는 힘
      h.eaten+=n;h.aura=Math.min(AURA_MAX,AURA+h.eaten*AURA_GROW);h.until=Math.min(h.until+n*EXTEND,h.from+Math.round((LAST[mode(s)]||LAST.normal)*(1+EXTEND_MAX)));
      h.chain=s.tick-h.chainAt>CHAIN_GAP?n:h.chain+n;h.chainAt=s.tick;if(h.chain>h.bestChain)h.bestChain=h.chain;s.score+=n*20;tools.note(s,'huePetal');}
    return n;
  }
  /* 만개 단추(필살이 없을 때는 필살 단추도): 색이 다 찼으면 만개. 켜졌으면 true(필살기는 쓰지 않는다). 만개가 막 켜진 잠깐은 단추를 삼켜 겹쳐 누른 손이 필살기까지 쓰지 않게 한다 */
  function press(s,tools,auto){
    if(!on(s)||s.stage==='won'||s.stage==='lost')return false;var h=s.hue,m=mode(s);
    if(blooming(s))return s.tick-h.from<(h.auto==='save'?LOCK*2:LOCK);
    if(!h.ready)return false;
    h.from=s.tick;h.until=s.tick+(LAST[m]||LAST.normal);h.shield=m!=='handicap';h.fulls++;h.first=false;h.chain=0;h.chainAt=s.tick;h.ready=false;h.eaten=0;h.aura=AURA;h.auto=auto||'';
    h.wave={x:s.player.x,y:s.player.y,tick:s.tick,kind:'bloom'};
    s.player.invulnerableUntil=Math.max(s.player.invulnerableUntil,s.tick+GUARD);for(var k=0;k<OPENING;k++){var a=Math.PI*2*k/OPENING;petal(s,s.player.x+Math.cos(a)*20,s.player.y+Math.sin(a)*20,petalDamage(s,tools.bombPower(s)),k%3===0);}h.turned-=OPENING;tools.note(s,'hueBloom');return true;
  }
  /* 닿은 순간 엔진이 묻는다. true 면 이번 피격은 없던 일이다.
     만개 중 한 번은 꽃잎이 대신 맞는다(핸디캡 제외). 이지·노멀은 색이 다 찬 채 맞으면 필살기보다 먼저 만개가 저절로 터진다. */
  function save(s,tools){
    if(!on(s))return false;var h=s.hue;
    if(blooming(s)&&h.shield){h.shield=false;h.saves++;s.player.invulnerableUntil=s.tick+SHIELD;tools.note(s,'hueShield');return true;}
    if(h.ready&&s.difficulty!=='hell'){h.saves++;s.hits++;return press(s,tools,'save');}
    return false;
  }
  function hurt(s,note){if(!on(s))return;var h=s.hue;h.lost=s.tick;h.wave={x:s.player.x,y:s.player.y,tick:s.tick,kind:'hurt'};if(blooming(s))return;set(s,h.v*.5,note);}
  function target(s,x,y){
    var best=null,bd=1e9,i,m,d;
    if(s.stage==='card'&&s.boss.present&&!s.boss.leaving&&s.boss.y>0&&s.boss.hp>0){d=(s.boss.x-x)*(s.boss.x-x)+(s.boss.y-y)*(s.boss.y-y);bd=d*.5;best=s.boss;}
    for(i=0;i<s.mobs.length;i++){m=s.mobs[i];if(m.y<0||m.hp<=0)continue;d=(m.x-x)*(m.x-x)+(m.y-y)*(m.y-y);if(d<bd){bd=d;best=m;}}
    return best;
  }
  function stepPetals(s,tools){
    var h=s.hue,list=h.petals,keep=0,i;h.hits.length=0;
    for(i=0;i<list.length;i++){
      var q=list[i];q.age++;
      var f=q.age>9?target(s,q.x,q.y):null;
      if(f){
        var want=Math.atan2(f.y-q.y,f.x-q.x),da=want-q.a;while(da>Math.PI)da-=Math.PI*2;while(da<-Math.PI)da+=Math.PI*2;
        var turn=PETAL_TURN*Math.min(2.6,.5+q.age/26);q.a+=da>turn?turn:da<-turn?-turn:da;
      }else if(q.age>9)q.a+=(-Math.PI/2-q.a)*.05;
      q.v+=(PETAL_V-q.v)*(q.age<10?.02:.075);q.x+=Math.cos(q.a)*q.v;q.y+=Math.sin(q.a)*q.v;
      if(f){var r=(f===s.boss?26:15),dx=f.x-q.x,dy=f.y-q.y;if(dx*dx+dy*dy<r*r){if(h.hits.length<24)h.hits.push({x:q.x,y:q.y,k:q.k,big:q.big});tools.hitFoe(s,f,q.dmg);continue;}}
      if(q.age>PETAL_LIFE||q.x<-30||q.x>tools.W+30||q.y<-30||q.y>tools.H+30)continue;
      list[keep++]=q;
    }
    list.length=keep;
    if(h.hits.length)tools.note(s,'huePetalHit');
  }
  /* 한 틱: 탄 스침 → 채색, 만개 중이면 둘레의 탄을 꽃잎으로. 탄·광선이 모두 움직인 다음, 피격 처리 전에 부른다 */
  function step(s,tools){
    if(!on(s))return;var h=s.hue,p=s.player,note=tools.note,i;h.sparks.length=0;
    var gap=h.clock?s.tick-h.clock-1:0;h.clock=s.tick;if(gap>0){if(h.until){h.until+=gap;h.from+=gap;}h.last+=gap;h.readyAt+=gap;} // 보스 등장·격파 연출로 전투가 멈춘 시간은 만개에서 빼지 않는다
    var live=s.tick>=p.invulnerableUntil&&!(s.party&&s.party.auto);
    if(blooming(s)){
      var age=s.tick-h.from,r=age<=SHOCK_TICKS?AURA+(SHOCK_R-AURA)*Math.sin(Math.PI*.5*age/SHOCK_TICKS):h.aura;
      turnBullets(s,tools,r);
    }else if(h.until){ // 만개가 끝났다: 색은 첫 단계로 돌아가고 다시 쌓는다
      h.until=0;h.shield=false;h.v=30;h.lv=1;h.ready=false;h.last=s.tick;note(s,'hueEnd');
    }else if(live){
      var near=0,far=0;
      for(i=s.n-1;i>=0;i--){
        if(h.near[i]===2||s.bexit[i]||s.bage[i]<12)continue;
        var dx=s.bx[i]-p.x,dy=s.by[i]-p.y,rad=tools.radius(s,i),d2=dx*dx+dy*dy,a=rad+NEAR,b=rad+FAR;
        if(d2>b*b)continue;
        if(d2<a*a){near+=h.near[i]?.6:1;h.near[i]=2;spark(h,s.bx[i],s.by[i],1);}
        else if(!h.near[i]){h.near[i]=1;far++;spark(h,s.bx[i],s.by[i],0);}
      }
      if(near||far)gain(s,near+far*.4,note);
      else if(!h.ready&&h.v>0&&s.tick-h.last>IDLE&&threat(s)){var floor=STEPS[h.lv];if(h.v>floor)h.v=Math.max(floor,h.v-FADE);}
      if(h.ready&&s.difficulty==='gentle'&&s.tick-h.readyAt>AUTO_AFTER&&threat(s)&&s.n>5)press(s,tools,'auto'); // 이지: 단추를 잊어도 만개를 겪는다
    }
    stepPetals(s,tools);
  }
  /* 점수 배수: 이번 틱에 번 점수(적중·처치·하트·스침)에만 건다. 결산처럼 한꺼번에 들어오는 큰 점수는 그대로 */
  function finish(s){if(!on(s))return;var h=s.hue,d=s.score-h.seen;if(d>0&&d<4000)s.score+=Math.round(d*(scoreMult(s)-1));h.seen=s.score;}
  /* 이어하기·광고 부활: 담아 둘 값 */
  function carry(s){return on(s)?{v:Math.round(s.hue.v),first:s.hue.first}:null;}
  function restore(s,c,note){if(!on(s)||!c)return;s.hue.first=c.first!==false;var v=Math.max(0,Math.min(FULL,Number(c.v)||0));s.hue.v=v;s.hue.lv=levelOf(v);s.hue.ready=v>=FULL;s.hue.readyAt=s.tick;}
  var api={FULL:FULL,STEPS:STEPS,GAIN:GAIN,FIRST:FIRST,POWER:POWER,BLOOM_POWER:BLOOM_POWER,SCORE:SCORE,BLOOM_SCORE:BLOOM_SCORE,LAST:LAST,AURA:AURA,AURA_MAX:AURA_MAX,EXTEND:EXTEND,EXTEND_MAX:EXTEND_MAX,SHOCK_R:SHOCK_R,SHOCK_TICKS:SHOCK_TICKS,GUARD:GUARD,LOCK:LOCK,PETAL_CAP:PETAL_CAP,AUTO_AFTER:AUTO_AFTER,NEAR:NEAR,FAR:FAR,
    on:on,create:create,levelOf:levelOf,blooming:blooming,power:power,scoreMult:scoreMult,gain:gain,graze:graze,heart:heart,kill:kill,press:press,save:save,hurt:hurt,step:step,finish:finish,carry:carry,restore:restore};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.HapilHue=api;
})(typeof window!=='undefined'?window:globalThis);
