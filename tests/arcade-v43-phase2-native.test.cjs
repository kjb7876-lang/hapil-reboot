'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const A=require('../src/arcade-v43.js'),N=require('../src/arcade-phase2-native-v43.js'),P=require('../src/arcade-phase2-signatures-v43.js');
const artSrc=fs.readFileSync('src/arcade-phase2-art-v43.js','utf8'),sandbox={};vm.runInNewContext(artSrc,sandbox);
const art=sandbox.HapilPhase2Art;
const {atlas:face,prepareAtlas,contact}=require('./helpers/phase2-source-image.cjs');
test.before(async()=>{for(const d of Object.values(art))await prepareAtlas(d);});
// 그 큰 공격이 실제 여정에서 나오는 페이즈(12-31: 한 보스전에서 한 번씩, 빠진 페이즈의 공격은 남은 페이즈로 옮긴다)
function seat(id,theme){const at=A.plannedSegments('normal').filter(i=>{const q=N.slotFor(i);return q&&q.actor===id&&q.stage===N.slots[id].stage&&q.themes.includes(theme);});assert.equal(at.length,1,theme);return at[0];}
function state(id,d,opts={}){
 const slot=N.slots[id],s=A.createRun({seed:12,entranceAll:true,difficulty:d,pacing:true,segment:opts.segment??seat(id,opts.theme??slot.themes[0]),compact:opts.compact||false,distort:false});
 for(let k=0;k<1600&&s.stage!=='card';k++){A.step(s,{});s.events.length=0;}
 assert.equal(s.stage,'card');s.segTick=48;s.player.invulnerableUntil=0;s.bombs=0;
 if(opts.atlas!==false)N.fixtureAtlas(s,t=>face(art[t]));return s;
}
function isolate(s,input={}){
 s.boss.hp=s.boss.maxHp=1e8;s.n=0;s.sn=0;s.figures.length=0;s.lasers.length=0;s.cannons.length=0;s.weapons.length=0;
 if(s.risers)s.risers.length=0;
 A.step(s,input);
}
function until(s,who,testLimit=1500){
 for(let i=0;i<testLimit;i++){isolate(s);const v=N.inspect(s);if(v&&who(v))return v;}
 throw Error(JSON.stringify({seg:s.seg,stage:s.stage,segTick:s.segTick,state:N.inspect(s)}));
}
test('all staged web assets are exact digests and every declared role/scene/card is real',()=>{
 const manifest=require('../media/phase2-v43/manifest.json');
 assert.equal(Object.keys(manifest).length,10);
 for(const [p,x] of Object.entries(manifest)){const bytes=fs.readFileSync('media/phase2-v43/'+p);assert.equal(bytes.length,x.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),x.sha256);}
 for(const [id,slot] of Object.entries(N.slots)){
  const g=A.SEGMENTS[slot.segment];assert.equal(g.actor,id);assert.equal(g.stage+1,slot.stage);assert.equal(String(A.STAGES[g.stage].scene),slot.scene);
  assert.equal(slot.role,g.mid?'midboss':A.partFinalStage(A.STAGES[g.stage].part)===g.stage?'episode':'main');
  for(const tag of slot.themes)assert(Number.isInteger(seat(id,tag)),tag);
  for(const tag of slot.themes)assert(P.atlasSpec(face(art[tag]),tag),tag);
 }
});
test('native scheduling follows real four encounter slots and emits all available uniquely authored attacks',()=>{
 const seen=new Set();
 for(const [id,slot] of Object.entries(N.slots)){
  for(const theme of slot.themes){
   const s=state(id,'normal',{theme});s.player.invulnerableUntil=100000;
   const p=until(s,v=>v.phase==='telegraph'&&v.theme===theme);
   if(theme==='spatial-slash')assert(p.coverage>.06&&p.coverage<.08);
   else assert(Math.abs(p.maxClip-.60)<1e-5,theme);
   assert.equal(p.local,0);assert.equal(p.segment,seat(id,theme));seen.add(p.theme);
   until(s,v=>v.phase==='active'&&v.theme===theme);
  }
 }
 assert.equal(seen.size,6);
});
test('actual native Wrath high origin settles physically without phantom hits, then preserves its clipping ceiling on all difficulty sizes',()=>{
 for(const [d,target] of Object.entries({gentle:.50,normal:.60,hell:.70})){
  const s=state('p2_wrath',d,{compact:true});s.boss.y=s.boss.targetY=194;
  const p=until(s,v=>v.phase==='telegraph'),origin=p.origin;
  assert(d==='hell'?s.boss.y<194:s.boss.y===194);assert(Math.abs(origin.y-s.boss.y-10)<1);assert(Math.abs(p.maxClip-target)<1e-5);
  assert.equal(s.hits,0);
  s.player.x=(p.safeLane[0]+p.safeLane[1])/2;s.player.y=560;
  until(s,v=>v.phase==='active');assert.equal(s.hits,0);assert.equal(N.hit(s),false);
 }
});
test('existing hit pipeline honors harmless warning, active damage, no repeats while invulnerable, and no missing-art fallback',()=>{
 const s=state('asmodeus','hell');const warn=until(s,v=>v.phase==='telegraph');
 assert.equal(s.hits,0);
 const point=contact((x,y)=>N.firstContactAt(s,x,y));assert(point);
 [s.player.x,s.player.y]=point;isolate(s);assert.equal(s.hits,0,'source-alpha contact is harmless during windup');
 until(s,v=>v.phase==='active');assert.equal(s.hits,1);assert(s.player.invulnerableUntil>s.tick);
 isolate(s);assert.equal(s.hits,1);
 const absent=state('asmodeus','hell',{atlas:false}),native=absent.segTick;for(let i=0;i<60;i++)isolate(absent);
 assert.equal(N.inspect(absent).phase,null);assert(absent.segTick>native);assert.equal(N.hit(absent),false);
 const guarded=state('asmodeus','normal');const marked=until(guarded,v=>v.phase==='telegraph');
 const guardPoint=contact((x,y)=>N.firstContactAt(guarded,x,y));assert(guardPoint);
 [guarded.player.x,guarded.player.y]=guardPoint;guarded.bombs=2;const hp=guarded.player.hp;
 until(guarded,v=>v.phase==='active');assert.equal(guarded.hits,1);assert.equal(guarded.autoBombs,1);assert.equal(guarded.player.hp,hp);

 const offslot=state('asmodeus','hell',{segment:N.slots.asmodeus.segment-1});for(let i=0;i<100;i++)isolate(offslot);assert.equal(N.inspect(offslot),null);
});
test('native executor impacts only the currently marked group, and genuine engine protected lane stays open',()=>{
 const s=state('executor','hell',{compact:true});const p=until(s,v=>v.phase==='telegraph');s.player.invulnerableUntil=100000;
 const plan=P.plan({theme:p.theme,difficulty:s.difficulty,boss:s.boss,side:p.safeLane[0]<180?1:-1});
 const groups=plan.landings.map(rows=>{for(let i=0;i<rows.length;i++)if(rows[i].length)return [rows[i][0]+.1,plan.area.y0+i+.1];throw Error('empty landing');});
 for(let land=0;land<groups.length;land++){
  until(s,v=>v.phase==='active'&&v.local===land*7);
  const point=contact((x,y)=>{s.player.x=x;s.player.y=y;return N.hit(s);},55,615);
  assert(point,'landed original vehicle has a visible contact area');
  [s.player.x,s.player.y]=groups[(land+1)%groups.length];assert(!N.hit(s));
  s.player.x=(p.safeLane[0]+p.safeLane[1])/2;s.player.y=530;assert(!N.hit(s));
 }
});

test('each priority cast paints its real impact at the lowest mobile player position and leaves an escape',()=>{
 const {createCanvas}=require('@napi-rs/canvas');
 const ctx=createCanvas(A.WIDTH,A.HEIGHT).getContext('2d'),floor=A.HEIGHT-14;
 assert.equal(N.hit({}),false);
 for(const [actor,slot] of Object.entries(N.slots)){
  for(const theme of slot.themes){
   const s=state(actor,'gentle',{compact:true,theme});s.player.invulnerableUntil=1e6;
   const cue=until(s,v=>v.theme===theme&&v.phase==='telegraph');
   const laneX=(cue.safeLane[0]+cue.safeLane[1])/2;
   s.player.x=laneX;s.player.y=floor;
   let lowWarning=false;
   for(let i=0;i<cue.timing[0];i++){
    assert.equal(N.hit(s),false,theme+' warning');
    if(!lowWarning&&i%8===0){
     ctx.clearRect(0,0,A.WIDTH,A.HEIGHT);assert(N.paint(ctx,s));
     const pixels=ctx.getImageData(8,floor-3,A.WIDTH-16,7).data;
     lowWarning=pixels.some((alpha,index)=>index%4===3&&alpha>=26);
    }
    isolate(s);
   }
   assert(lowWarning,theme+' must telegraph in the bottom player lane');
   let visibleContact=false;
   for(let i=0;i<cue.timing[1];i++){
    s.player.x=laneX;s.player.y=floor;assert.equal(N.hit(s),false,theme+' escape');
    for(let x=8;!visibleContact&&x<=A.WIDTH-8;x+=3){
     s.player.x=x;
     if(!N.hit(s))continue;
     ctx.clearRect(0,0,A.WIDTH,A.HEIGHT);assert(N.paint(ctx,s));
     // Antialiasing at the edge of a source pixel may cover the adjacent sample.
     const pixels=ctx.getImageData(x-1,floor-1,3,3).data;
     visibleContact=pixels.some((alpha,index)=>index%4===3&&alpha>=80);
    }
    isolate(s);
   }
   assert(visibleContact,theme+' must put visible, damaging ink on the last reachable row');
   assert.equal(N.hit(s),false,theme+' recovery');
  }
 }
});
