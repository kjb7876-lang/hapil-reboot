'use strict';
/* 사용자 12-25 "해봤는데 보스패턴중에 패턴이 다 연출되기전에 사라지는 버그 있는데 이건 꼭 고쳐".
 * 예고가 뜬 보스 공격은 영웅이 맞아도, 보스 체력이 다해도, 큰 공격 차례가 와도 제 시간을 다 채운다. 도중에 걷는 것은 필살기뿐이다. */
const test=require('node:test'),assert=require('node:assert/strict');
const {A,N,prepare,atlases}=require('./helpers/early-panels.cjs');
const V44=require('../src/arcade-boss-profiles-v44.js'),Sigs=require('../src/arcade-boss-sigs-v44.js');
const SP=480;
// 지금 화면에 있는 보스 공격과, 그것이 제 시간을 다 채웠는지 보는 함수
function live(s){
  const out=[],v=s.v44,add=(name,o,done)=>{if(o)out.push({name,o,done});};
  if(v&&v.seg===s.seg){
    if(v.sig&&v.sig.phase!=='drain')add('고유 공격',v.sig,q=>q.age>=q.total);
    const span=q=>q.age>=q.warn+q.active;
    v.zones.forEach(z=>add('남는 자리',z,span));v.rings.forEach(z=>add('대피 고리',z,span));
    v.marks.forEach(z=>add('표적',z,q=>q.age>=q.track+q.lock+q.blast));
    add('명령',v.signal,span);add('격자',v.grid,span);
    if(v.gear32)add('톱니',v.gear32,q=>q.leg===1&&q.phase==='rest');
    if(v.legion21)add('군단',v.legion21,q=>q.rank===1&&q.prev-q.depth>A.HEIGHT);
    if(v.dash&&v.dash.phase!=='back')add('돌진',v.dash,q=>q.phase==='back');
    if(v.duet&&v.duet.active)add('두 팔',v.duet.lanes,()=>v.duet.age>v.duet.until);
    if(v.echo&&v.echo.age>0)add('메아리',v.echo,q=>q.phase==='shot'&&q.travel>q.speed*20);
  }
  for(const l of s.lasers)add('광선',l,q=>q.age>=q.warn+q.active-2);
  for(const f of s.figures)add('문양',f,q=>q.age>=q.warn+(q.active||0)-2);
  if(s.floor)for(const p of s.floor.pieces)add('조각',p,q=>q.hp<=1e-6||q.y>=A.HEIGHT-q.land*30-.01);
  if(s.sp&&s.sp.cur)add('특수 '+s.sp.cur,s.special,q=>s.tick-q.start>=SP-4);
  return out;
}
function fight(stage,difficulty,o={}){
  const s=A.createRun({ability:7,entranceAll:true,difficulty,seed:6+stage,stage:stage-1,stages:1,hero:'memory',compact:o.compact!==false,growth:true,pacing:true,rhythm:true,bossV44:true,distort:false});
  N.fixtureAtlas(s,t=>atlases.get(t)||null);
  const seen={},cut=[];let prev=[],t=0;
  for(;s.stage!=='won'&&t<60*60*14;t++){
    assert.notEqual(s.stage,'lost');s.player.hp=99;s.bombs=0;
    if(A.SEGMENTS[s.seg]?.kind==='wave'){s.player.invulnerableUntil=s.tick+3;for(const m of s.mobs)m.hp=Math.min(m.hp,2);}
    const p=s.player,tx=(s.boss.present?s.boss.x:180)+Math.sin(t/47)*66+Math.sin(t/19)*18,ty=536+Math.sin(t/83)*44,used=s.bombsUsed,seg=s.seg;
    A.step(s,{dx:Math.max(-3.4,Math.min(3.4,tx-p.x)),dy:Math.max(-3,Math.min(3,ty-p.y)),focus:false});
    s.events.length=s.cancelled.length=s.pops.length=s.drifted.length=0;
    const now=live(s),have=new Set(now.map(x=>x.o));
    for(const x of prev)if(!have.has(x.o)&&s.bombsUsed===used&&!x.done(x.o))cut.push(`${stage}스테이지 ${difficulty} ${x.name} 구간 ${seg} 틱 ${s.segTick} 소진 ${s.cardDown}`);
    for(const x of now)if(!prev.some(y=>y.o===x.o))seen[x.name]=(seen[x.name]||0)+1;
    prev=now;
  }
  assert.equal(s.stage,'won',`${stage}스테이지 ${difficulty}: 끝까지 간다`);
  return {seen,cut,hits:s.hits};
}
test('시작한 보스 공격은 맞아도, 체력이 다해도, 큰 공격 차례가 와도 끝까지 나온다',async()=>{
  await prepare();
  const total={},cut=[];let hits=0;
  // 1스테이지부터(사용자 "맨처음보스부터그럼"), 고유 공격·막는 기믹·특수 페이즈가 골고루 나오는 보스들
  for(const [stage,difficulty] of [[1,'normal'],[1,'hell'],[2,'normal'],[3,'normal'],[4,'normal'],[5,'hell'],[7,'normal'],[8,'hell'],[9,'gentle'],[11,'normal'],[17,'normal'],[20,'hell'],[21,'normal'],[22,'normal'],[25,'normal'],[29,'normal'],[32,'normal'],[33,'hell'],[37,'normal'],[43,'normal'],[46,'hell'],[52,'normal'],[13,'normal'],[24,'normal'],[38,'normal']]){ // 마지막 셋은 12-31: 마지막 페이즈가 고유 공격을 되풀이하지 않게 된 만큼 표본을 늘렸다
    const r=fight(stage,difficulty);hits+=r.hits;cut.push(...r.cut);
    for(const k in r.seen)total[k]=(total[k]||0)+r.seen[k];
  }
  assert.deepEqual(cut,[]);
  assert(hits>200,'맞으면서 싸운 판이어야 한다: '+hits);
  for(const k of ['고유 공격','남는 자리','대피 고리','표적','명령','톱니','군단','돌진','두 팔','메아리','광선','문양','조각'])assert(total[k]>0,k+' 이(가) 한 번도 안 나왔다');
  assert(total['고유 공격']>=25,'고유 공격 '+total['고유 공격']);
});
test('보스 체력이 다한 뒤에는 시작한 것만 마무리하고 새로 열지 않는다',()=>{
  const s=A.createRun({entranceAll:true,difficulty:'normal',seed:7,stage:0,stages:1,hero:'memory',compact:true,pacing:true,rhythm:true,bossV44:true,distort:false});
  let g=null;
  for(let t=0;t<40000&&!g;t++){s.player.hp=99;s.bombs=0;s.player.invulnerableUntil=1e12;if(s.stage==='card'&&!s.cardDown&&!Sigs.DEFS[s.stageIndex])break;
    if(s.boss.present&&s.stage==='card'&&!s.boss.mid&&!(s.v44&&s.v44.sig&&s.v44.sig.phase!=='drain'))s.boss.hp=Math.max(s.boss.hp,s.boss.maxHp*.6);
    A.step(s,{});s.events.length=0;if(s.v44&&s.v44.sig&&s.v44.sig.phase!=='drain'&&s.v44.sig.age>5)g=s.v44.sig;}
  assert(g,'1스테이지 보스가 고유 공격을 연다');
  s.boss.hp=0;A.step(s,{});assert(s.cardDown>0);assert(V44.casting(s));
  const card=s.seg;let started=0,last=g;
  while(s.seg===card&&!s.cardEnding&&s.tick-s.cardDown<1500){s.player.invulnerableUntil=1e12;A.step(s,{});const q=s.v44&&s.v44.sig;if(q&&q!==last){started++;last=q;}}
  assert.equal(started,0);assert(g.age>=g.total,'마지막 획까지: '+g.age+'/'+g.total);
  assert(s.cardEnding||s.seg!==card,'그다음 카드가 끝난다');
});
test('필살기는 지금처럼 화면의 공격을 걷고, 부활하면 빈 판에서 시작한다',()=>{
  const s=A.createRun({entranceAll:true,difficulty:'normal',seed:7,stage:0,stages:1,hero:'memory',compact:true,pacing:true,rhythm:true,bossV44:true,distort:false});
  for(let t=0;t<40000&&!(s.v44&&s.v44.sig&&s.v44.sig.phase!=='drain'&&s.v44.sig.age>5);t++){s.player.hp=99;s.player.invulnerableUntil=1e12;if(s.stage==='card'&&!s.boss.mid)s.boss.hp=s.boss.maxHp;A.step(s,{});s.events.length=0;}
  assert(s.v44.sig);const copy=structuredClone(s);
  copy.bombs=1;A.step(copy,{bomb:true});assert(!copy.v44||!copy.v44.sig,'필살기가 걷는다');
  s.player.hp=1;s.bombs=0;s.stage='lost';s.reviveFrom={stage:'card',stageTick:s.stageTick};assert(A.revive(s));assert(!s.v44);
});
test('뒤에 오는 벽은 먼저 예고된 같은 방향 광선을 지우지 않고 기다렸다가 켜진다',()=>{
  for(const vert of [true,false]){
    const s=A.createRun({entranceAll:true,difficulty:'normal',seed:7,stage:0,stages:1,hero:'memory',compact:true,distort:false});
    for(let t=0;t<40000&&s.stage!=='card';t++){s.player.invulnerableUntil=1e12;s.bombs=0;for(const m of s.mobs)m.hp=Math.min(m.hp,2);A.step(s,{});s.events.length=0;}
    assert.equal(s.stage,'card');
    const beam=(x,y,warn,active,age,composed)=>({x:vert?x:-12,y:vert?-12:y,angle:vert?Math.PI/2:0,width:16,warn,active,age,color:0,spin:0,follow:false,burst:false,grazed:false,full:true,solid:false,keep:false,sq:false,composed});
    const first=beam(120,300,90,60,10,true),wall=beam(180,400,60,40,0,false);
    s.lasers.length=0;s.lasers.push(first,wall);
    let lived=0,gone=0,lit=0;
    for(let t=1;t<400&&!lit;t++){s.player.invulnerableUntil=1e12;s.bombs=0;A.step(s,{});s.events.length=0;
      assert.equal(first.warn+first.active,150,'먼저 예고된 광선의 길이가 그대로다');
      if(first.age>=150)gone=gone||t;lived=Math.max(lived,first.age);
      if(wall.age>=wall.warn)lit=t;}
    assert(wall.solid&&wall.composed,'새 광선은 벽으로 묶인다');
    assert(lived>=150);assert(gone&&lit>=gone+30,`앞 광선이 꺼진 뒤 비킬 틈: ${gone} → ${lit}`);
  }
});
