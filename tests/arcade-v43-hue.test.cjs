'use strict';
// 채색·만개(12-30): 탄을 스칠수록 색이 차고, 다 차면 필살 단추가 만개가 되어 둘레의 탄이 꽃잎으로 바뀐다. docs/v43/hue-bloom.md
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../src/arcade-v43.js'),H=require('../src/arcade-hue-v43.js');
const ROOT=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const NONE={dx:0,dy:0,focus:false,bomb:false},BOMB={dx:0,dy:0,focus:false,bomb:true},BLOOM={dx:0,dy:0,focus:false,bomb:false,bloom:true};
const run=(difficulty,extra)=>A.createRun(Object.assign({difficulty,stage:0,seed:5,entranceAll:true,compact:true,growth:true,hue:true,distort:false},extra));
/* 구간이 시작되고 화면이 빌 때까지 돌린 뒤 몹을 치운다 → 검사가 놓은 탄만 남는다 */
function calm(s,ticks=30){for(let i=0;i<ticks;i++){s.player.invulnerableUntil=1e9;A.step(s,NONE);}s.n=0;s.mobs.length=0;s.lasers.length=0;s.player.invulnerableUntil=0;return s;}
/* 판정이 닿지 않고 스치기만 하는 자리에 멈춘 탄 하나. 엔진의 탄 배열을 그대로 쓴다 */
function bullet(s,dx,dy,age=40){const i=s.n++;for(const k of Object.keys(s))if(ArrayBuffer.isView(s[k])&&/^b/.test(k)&&s[k].length>=1120)s[k][i]=0;
  s.bx[i]=s.player.x+dx;s.by[i]=s.player.y+dy;s.bage[i]=age;s.blife[i]=9999;s.bgrace[i]=1;s.hue.near[i]=0;return i;}
const tools=log=>({W:360,H:640,prop:99,radius:()=>4,bombPower:()=>40,note:(s,k)=>log.push(k),hitFoe(s,f,d){f.hp-=d;},
  removeBullet(s,i){const j=--s.n;if(i===j)return;s.bx[i]=s.bx[j];s.by[i]=s.by[j];s.bexit[i]=s.bexit[j];s.bage[i]=s.bage[j];s.bsize[i]=s.bsize[j];s.hue.near[i]=s.hue.near[j];}});
function toy(difficulty='normal'){return {difficulty,tick:100,stage:'wave',score:0,hits:0,n:0,lasers:[],figures:[],mobs:[],boss:{present:false},player:{x:180,y:500,invulnerableUntil:0},
  bx:new Float32Array(1120),by:new Float32Array(1120),bexit:new Uint8Array(1120),bage:new Uint16Array(1120).fill(40),bsize:new Uint8Array(1120),hue:H.create()};}
const put=(s,dx,dy)=>{s.bx[s.n]=180+dx;s.by[s.n]=500+dy;s.bage[s.n]=40;s.hue.near[s.n]=0;s.n++;};

test('without hue:true a run is untouched: no state, power and score multipliers of one',()=>{
  const s=run('normal',{hue:false});assert.equal(s.hue,undefined);assert.equal(H.power(s),1);assert.equal(H.scoreMult(s),1);
  for(let i=0;i<120;i++)A.step(s,NONE);assert.equal(s.hue,undefined);
});
test('grazing fills colour once per bullet, closer is worth more, and a far bullet gives nothing',()=>{
  const near=toy(),far=toy(),off=toy(),t=tools([]);put(near,12,0);put(far,24,0);put(off,80,0);
  for(const s of [near,far,off]){H.step(s,t);s.tick++;const v=s.hue.v;for(let i=0;i<10;i++){H.step(s,t);s.tick++;}assert.equal(s.hue.v,v,'a parked bullet pays once');}
  assert(near.hue.v>far.hue.v&&far.hue.v>0);assert.equal(off.hue.v,0);
});
test('colour levels raise power and score, a hit takes half, and the score of a settled bonus is not multiplied',()=>{
  const s=toy(),t=tools([]);
  for(const [v,l] of [[0,0],[24,0],[25,1],[50,2],[75,3],[100,4]])assert.equal(H.levelOf(v),l);
  for(let i=1;i<5;i++){assert(H.POWER[i]>H.POWER[i-1]);assert(H.SCORE[i]>H.SCORE[i-1]);}assert(H.BLOOM_POWER>H.POWER[4]&&H.BLOOM_SCORE>H.SCORE[4]);
  H.restore(s,{v:80,first:false});assert.equal(H.power(s),H.POWER[3]);H.hurt(s,t.note);assert.equal(s.hue.v,40);assert.equal(s.hue.lv,1);
  H.restore(s,{v:50,first:false});s.hue.seen=s.score=1000;s.score+=100;H.finish(s);assert.equal(s.score,1200);s.score+=50000;H.finish(s);assert.equal(s.score,51200);
});
test('a full bar turns the bomb button into 만개: no bomb is spent and nearby bullets become petals that hit foes',()=>{
  const log=[],s=toy(),t=tools(log);s.mobs.push({x:180,y:200,hp:500});H.restore(s,{v:100,first:false});assert(s.hue.ready);
  for(let i=0;i<12;i++)put(s,Math.cos(i)*40,Math.sin(i)*40);put(s,0,-420);
  assert.equal(H.press(s,t),true);assert(H.blooming(s));assert(log.includes('hueBloom'));
  for(let i=0;i<30;i++){H.step(s,t);s.tick++;}
  assert.equal(s.n,1,'only the far bullet stays');assert.equal(s.hue.turned,12);assert.equal(s.hue.bestChain,12);
  for(let i=0;i<200;i++){H.step(s,t);s.tick++;}
  assert(s.mobs[0].hp<500,'petals reach the foe');
  while(H.blooming(s)){H.step(s,t);s.tick++;}H.step(s,t);assert.equal(s.hue.lv,1);assert.equal(s.hue.ready,false);assert(log.includes('hueEnd'));
});
test('pressing twice by reflex does not spend a bomb, a later press does',()=>{
  const s=toy(),t=tools([]);H.restore(s,{v:100});assert(H.press(s,t));s.tick+=5;assert(H.press(s,t),'swallowed');s.tick+=H.LOCK*2;assert.equal(H.press(s,t),false,'the engine now fires the real bomb');
});
test('in the engine: 만개 keeps the bomb stock and the seal bonus',()=>{
  const s=calm(run('normal'));H.restore(s,{v:100,first:false});const stock=s.bombs,used=s.bombsUsed;s.player.invulnerableUntil=0;A.step(s,BLOOM);
  assert(H.blooming(s));assert.equal(s.bombs,stock);assert.equal(s.bombsUsed,used);
  const w=calm(run('normal'));H.restore(w,{v:100,first:false});const had=w.bombs;w.player.invulnerableUntil=0;A.step(w,BOMB);assert.equal(w.bombs,had-1,'the bomb button is always the bomb');assert(!H.blooming(w));
  const z=calm(run('normal'));H.restore(z,{v:100,first:false});z.bombs=0;z.player.invulnerableUntil=0;A.step(z,BOMB);assert(H.blooming(z),'with no bombs left the bomb button blooms too');
  const q=calm(run('normal'));const st=q.bombs;A.step(q,BOMB);assert.equal(q.bombs,st-1,'without colour the button is the bomb');
});
test('a touch: petals take one hit in bloom, a full bar blooms by itself on easy and normal, hell and an empty bar do not',()=>{
  for(const d of ['gentle','normal']){const s=toy(d),t=tools([]);H.restore(s,{v:100});assert.equal(H.save(s,t),true);assert(H.blooming(s));assert.equal(s.hits,1,'it still counts as a hit');}
  const hell=toy('hell'),t=tools([]);H.restore(hell,{v:100});assert.equal(H.save(hell,t),false);
  H.press(hell,t);assert.equal(H.save(hell,t),true);assert.equal(H.save(hell,t),false,'only once per bloom');
  const empty=toy('normal');assert.equal(H.save(empty,t),false);
});
test('easy blooms by itself when the button is forgotten, but only under fire',()=>{
  const s=toy('gentle'),t=tools([]);H.restore(s,{v:100});for(let i=0;i<H.AUTO_AFTER+5;i++){H.step(s,t);s.tick++;}assert(!H.blooming(s));
  for(let i=0;i<8;i++)put(s,-120+i*30,-300);H.step(s,t);assert(H.blooming(s));
});
test('time that the fight stands still is not taken from the bloom',()=>{
  const s=toy(),t=tools([]);H.restore(s,{v:100});H.press(s,t);H.step(s,t);const left=s.hue.until-s.tick;s.tick+=200;H.step(s,t);assert.equal(s.hue.until-s.tick,left-1+0);
});
test('removing a bullet keeps the graze memory with the bullet that takes its place',()=>{
  const s=calm(run('normal'));s.player.invulnerableUntil=0;const a=bullet(s,150,-300),b=bullet(s,-150,-300);s.hue.near[b]=2;s.by[a]=9999;A.step(s,NONE);
  assert.equal(s.n,1);assert.equal(s.hue.near[0],2);
});
test('carrying colour: a resumed run keeps it, a retry keeps at most half, and bad values are clamped',()=>{
  assert.equal(run('normal',{grown:{hue:63}}).hue.v,63);
  assert.equal(run('normal',{grown:{hue:{v:90,first:false}}}).hue.v,50);
  for(const bad of [NaN,-5,1e9,'x'])assert(run('normal',{grown:{hue:bad}}).hue.v<=100&&run('normal',{grown:{hue:bad}}).hue.v>=0);
});
test('the state is plain data: the rule file uses no DOM and no randomness',()=>{
  const src=read('src/arcade-hue-v43.js');assert(!/Math\.random|document|localStorage|Date\.now/.test(src));
});
test('the page loads the rule before the engine and the painter before the app, and every file ships',()=>{
  const html=read('arcade.html'),at=p=>html.indexOf('src/'+p);
  assert(at('arcade-hue-v43.js')>0&&at('arcade-hue-v43.js')<at('arcade-v43.js'));
  assert(at('ink-hue-v43.js')>0&&at('ink-hue-v43.js')<at('arcade-app-v43.js'));assert(at('arcade-i18n-hue-v43.js')>0);
  for(const f of ['flowers','petals','dabs','wash','bloom'])assert(fs.statSync(path.join(ROOT,'media/arcade-v43-hue/'+f+'.webp')).size>2000);
  assert(read('tools/build-app-www.cjs').includes('media/arcade-v43-hue'));assert(read('src/arcade-save-v43.js').includes("'hapil-arcade-v43-hue'"));
});
test('every drum stroke the sound cues ask for exists in the bank (a wrong name silently kills the whole cue)',()=>{
  const B=require('../src/janggu-bank-v43.js')||globalThis.HapilJanggu,bank=B.decode?B:globalThis.HapilJanggu;
  const names=new Set([...read('src/audio-v37.js').matchAll(/janggu\(d,'([a-z]+)'/g)].map(m=>m[1]==='string'?'string64':m[1]));assert(names.size>=3);
  for(const n of names)assert(bank.decode(n).samples.length>1000,n);
  const A37=require('../src/audio-v37.js');for(const e of ['hueGraze','hueUp','hueReady','hueBloom','huePetal','hueShield','hueDown','hueEnd'])assert(A37.CUES[e],e);
});
