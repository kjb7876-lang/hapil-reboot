'use strict';
// 닷츠 CX-0191BS 보스 스킬 시트(11~52스테이지): 카드 연결·피할 길·판정 비트표·예고 중 무판정.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const A=require('../src/arcade-v43.js'),N=require('../src/arcade-phase2-native-v43.js');
const bind=require('../src/arcade-phase2-sheets-v43.js'),art=require('../src/arcade-phase2-sheets-art-v43.js');

const slots=[],own=[];for(let i=0;i<A.SEGMENTS.length;i++){const s=N.slotFor(i);if(s&&s.sheet)slots.push(s);else if(s&&s.late&&s.stage!==1&&s.stage!==26&&s.stage!==39)own.push(s);} // own: 그 보스만의 큰 조각 공격(arcade-phase2-late-v43.js 11~25스테이지 13개, arcade-phase2-far-v43.js 27~38스테이지 12개). 1·26·39스테이지(arcade-phase2-rest-v43.js)에는 시트가 없다
const ownOf=d=>own.find(s=>s.stage===d.stage&&(s.actor===d.actor||A.segArt(A.SEGMENTS[s.seg])===d.actor));

test('37 boss skill sheets each play on two spell cards of the same boss, or on one beside that boss own big attack',()=>{
  assert.equal(Object.keys(art).length,37);
  assert.equal(own.length,37);assert.equal(slots.length,74-own.length);
  const stages=new Set(slots.map(s=>s.stage));assert.equal(stages.size,37);
  const routes=['gentle','normal','hell','handicap'].map(level=>new Set(A.plannedSegments(level)));
  for(const d of Object.values(art)){
    const pair=slots.filter(s=>s.theme===d.theme),big=ownOf(d);
    if(big){ // 새 큰 공격이 한 카드를 맡으면 시트는 다른 한 카드에서만
      assert.equal(pair.length,1,d.theme);assert.equal(pair[0].encore,false);assert.notEqual(pair[0].seg,big.seg);
      for(const route of routes)assert.ok(route.has(pair[0].seg)&&route.has(big.seg),d.theme+' is reachable');
      continue;
    }
    assert.equal(pair.length,2,d.theme);
    const primary=pair.find(s=>!s.encore),repeat=pair.find(s=>s.encore);
    assert.ok(primary&&repeat,d.theme+' retains its original spell');
    assert.notEqual(primary.seg,repeat.seg,d.theme);
    assert.equal(A.segArt(A.SEGMENTS[primary.seg]),A.segArt(A.SEGMENTS[repeat.seg]),d.theme+' form');
    for(const route of routes)assert.ok(pair.every(s=>route.has(s.seg)),d.theme+' is reachable');
  }
  for(const s of slots){
    const n=A.SEGMENTS[s.seg],d=art[s.theme];
    assert.equal(n.kind,'card');assert.ok(n.spell&&!n.mid,'spell card '+s.theme);
    assert.equal(n.stage+1,d.stage);
    assert.ok(n.actor===d.actor||A.segArt(n)===d.actor,'actor '+s.theme);
    assert.ok(fs.existsSync(d.url.split('?')[0]),'file '+d.url);
    assert.ok(d.bytes<340000,'sheet size '+d.theme);
  }
  // 교만의 회장·연산핵(사용자 11-25 지적)
  assert.ok(slots.some(s=>s.actor==='pride'&&A.SEGMENTS[s.seg].name==='일곱 갈래 신호'));
  assert.ok(slots.some(s=>s.actor==='p2_core'));
});

test('the escape lane is clear in every attack frame and the walls are real',()=>{
  const b=bind(A,art);
  for(const t of Object.keys(art)){
    const a=b.audit(t);
    assert.equal(a.laneHits,0,t);
    assert.ok(a.coverage>.12&&a.coverage<.5,t+' coverage '+a.coverage);
  }
});

test('contact only in active frames, from the alpha grid; the telegraph and the lane are safe wherever the lane is',()=>{
  const b=bind(A,art);
  for(const s of slots)for(const [segTick,side] of [[40,1],[40,-1],[900,1],[900,-1]]){
    const d=art[s.theme],st={seg:s.seg,segTick,stage:'card',difficulty:'normal',tick:1000,boss:{hp:1,actor:s.actor},player:{x:180,y:560}};
    const e=b.make({...st,tick:1000},{art:{...d,image:{}},side});assert.ok(e,s.theme);
    const [w,a]=e.plan.timing,[l0,l1]=e.plan.safeLane;assert.ok(l1-l0>50);
    // 예고: 어디에 있어도 맞지 않는다.
    let hitTele=false;for(let x=10;x<350;x+=6){st.tick=1000+w-1;st.player={x,y:400};if(b.hit(e,st))hitTele=true;}
    assert.equal(hitTele,false,s.theme+' telegraph');
    // 공격: 길은 어디로 옮겨도 늘 안전하고, 벽은 길 양쪽에서 다 맞는다.
    let left=false,right=false;
    for(let k=0;k<a;k+=4){st.tick=1000+w+k;
      for(let y=60;y<620;y+=20)for(const x of [l0+1,(l0+l1)/2,l1-1]){st.player={x,y};assert.equal(b.hit(e,st),false,s.theme+' lane '+y);}
      for(let y=60;y<620&&!left;y+=10)for(let x=12;x<l0-10&&!left;x+=4){st.player={x,y};if(b.hit(e,st))left=true;}
      for(let y=60;y<620&&!right;y+=10)for(let x=l1+10;x<350&&!right;x+=4){st.player={x,y};if(b.hit(e,st))right=true;}
    }
    assert.ok(left&&right,s.theme+' has contact on both sides');
  }
});

test('the lane is never in the middle at first and moves with the cast, mirrored with the player',()=>{
  const b=bind(A,art),middle=(s,segTick,side)=>{const e=b.make({seg:s.seg,segTick,difficulty:'normal',tick:0,boss:{hp:1,actor:s.actor}},{art:{...art[s.theme],image:{}},side}),[l0,l1]=e.plan.safeLane;return Math.round((l0+l1)/2);};
  const first={},all=new Set();
  for(const s of slots){
    const [a,again,mirror]=[middle(s,40,1),middle(s,900,1),middle(s,40,-1)];
    assert.notEqual(a,again,s.theme+': the second cast asks for a different place');
    assert.equal(a+mirror,360);first[a]=(first[a]||0)+1;all.add(a).add(again);
  }
  assert.deepEqual(Object.keys(first).map(Number).sort((p,q)=>p-q),[141,219],'standing still in the middle is not enough');
  assert.deepEqual([...all].sort((p,q)=>p-q),[141,180,219]);
  for(const n of Object.values(first))assert.ok(n>=slots.length*.2,'every place is used: '+JSON.stringify(first));
});

test('telegraph is long enough to walk from either edge to the lane',()=>{
  const b=bind(A,art);
  for(const difficulty of ['gentle','normal','hell'])for(const s of slots.slice(0,3))for(const side of [1,-1]){
    const e=b.make({seg:s.seg,difficulty,tick:0,boss:{hp:1,actor:s.actor}},{art:{...art[s.theme],image:{}},side});
    const lane=e.plan.safeLane,far=Math.max(lane[0]-8,352-lane[1]);
    assert.ok(e.plan.timing[0]>=80,'telegraph ticks');
    assert.ok(far/e.plan.timing[0]<2.2,'walk '+far+'px in '+e.plan.timing[0]+' ticks');
  }
});

test('the stage 49 seal waits for a flying round, uses the elder atlas, and leaves its lit lane safe',async()=>{
  const d=art['sheet-49-p8_brainwashed_elder'],slot=slots.find(s=>s.stage===49&&!s.encore);
  assert.equal(slot.theme,d.theme);
  assert.equal(A.SEGMENTS[slot.seg].name,'복종의 각인');
  const {atlas,prepareAtlas,contact}=require('./helpers/phase2-source-image.cjs');
  const {put}=require('./helpers/arcade-v43.cjs');
  await prepareAtlas(d);
  const s=A.createRun({seed:12,entranceAll:true,difficulty:'normal',pacing:true,segment:slot.seg,compact:true,distort:false});
  for(let i=0;i<800&&s.stage!=='card';i++)A.step(s,{});
  assert.equal(s.stage,'card');assert.equal(s.boss.actor,d.actor);
  // Set up the follow-on card opening after the simulated direct entrance.
  s.n=0;s.bossVolley=null;s.bossEntrance=null;s.segTick=0;
  N.fixtureAtlas(s,theme=>theme===d.theme?atlas(d):null);
  put(s,35,A.HEIGHT-4,{ba:Math.PI/2,bs:160,bage:100});
  const y=s.by[0];
  A.step(s,{});
  assert.equal(s.n,1);assert.ok(s.by[0]>y,'the old round keeps flying');
  assert.equal(N.inspect(s).phase,null);
  for(let i=0;i<30&&!N.inspect(s).phase;i++)A.step(s,{});
  assert.equal(s.n,0);assert.equal(N.inspect(s).phase,'telegraph');
  assert.equal(N.inspect(s).theme,d.theme);
  assert.ok(contact((x,y)=>N.firstContactAt(s,x,y)), 'the warning previews a real hit area');
  for(let i=0;i<150&&N.inspect(s).phase!=='active';i++)A.step(s,{});
  assert.equal(N.inspect(s).phase,'active');assert.equal(s.hits,0);
  const [l0,l1]=N.inspect(s).safeLane;s.player.x=(l0+l1)/2;
  for(let i=0;i<48&&N.inspect(s).phase==='active';i++){assert.equal(N.hit(s),false,'the lit lane stays safe');A.step(s,{});}
  assert.equal(s.hits,0);
});
